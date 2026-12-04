# Google 和 Apple 登入：設定步驟

程式已經寫好，但要在三個平台各設定一次才會啟用。全部做完之前，App 仍然是測試用的假登入。

做完後 App 的行為：

- 登入頁只剩「Apple」和「Google」兩個登入方式，加上「先不登入，直接開始」。
- 登入後，資料存到後端，換手機登入就帶得回來。
- 「計畫」分頁的帳號區塊多一個「刪除帳號和所有資料」。

目前只有 iOS App 會走真的登入。網頁版仍然是假登入。

## 開始前要先決定

**Bundle ID 和 Apple 開發者帳號。** 現在填的是 `com.assetflow.diguacard`，掛在公司帳號 Assetflow Co., Ltd. 底下。Bundle ID 上架後不能改，Google 和 Apple 的設定也都綁這個值。如果要換，先告訴我，要一起改這幾個地方：`capacitor.config.json`、Xcode 專案、`server/wrangler.toml` 的 `APPLE_CLIENT_IDS`。

## 一、Cloudflare：把後端放上去

在終端機進到 `server/` 資料夾後依序執行。

1. 登入 Cloudflare（會開瀏覽器）：

   ```bash
   npx wrangler login
   ```

2. 建資料庫：

   ```bash
   npx wrangler d1 create digua-card
   ```

   它會印出一個 `database_id`。把 `server/wrangler.toml` 裡的 `00000000-0000-0000-0000-000000000000` 換成這個值。

3. 建資料表：

   ```bash
   npm run db:remote
   ```

4. 設定登入用的密鑰。先產生一組亂數：

   ```bash
   openssl rand -hex 32
   ```

   再執行下面這行，把剛剛的亂數貼上：

   ```bash
   npx wrangler secret put SESSION_SECRET
   ```

5. 部署：

   ```bash
   npm run deploy
   ```

   它會印出後端網址，像 `https://digua-card-api.<你的帳號>.workers.dev`。記下來，第四步要用。

## 二、Google：建立 iOS 用戶端

在 [Google Cloud Console](https://console.cloud.google.com/)：

1. 建一個專案（或用現有的）。
2. 「API 和服務」→「OAuth 同意畫面」：類型選「外部」，填 App 名稱「地瓜卡」和聯絡信箱。範圍只需要 `email` 和 `profile`。
3. 「憑證」→「建立憑證」→「OAuth 用戶端 ID」→ 應用程式類型選 **iOS**，Bundle ID 填 `com.assetflow.diguacard`。
4. 建好後會有兩個值：
   - **用戶端 ID**：`1234-abcd.apps.googleusercontent.com`
   - **iOS URL 配置**（反過來寫的那個）：`com.googleusercontent.apps.1234-abcd`

同意畫面在「測試中」狀態時，只有你加進測試名單的 Google 帳號能登入。要開放給所有人，需要按「發布應用程式」。

## 三、Apple：打開「使用 Apple 登入」

在 [Apple Developer](https://developer.apple.com/account/resources/identifiers/list)：

1. 「Identifiers」→ 找到（或新增）`com.assetflow.diguacard` 這個 App ID。
2. 在 Capabilities 勾選 **Sign In with Apple**，儲存。

Xcode 專案這邊我已經加好對應的設定（`ios/App/App/App.entitlements`）。你只需要在 Xcode 的「Signing & Capabilities」選好 Team。

## 四、把值填回專案

1. `index.html` 最上面的 `CONFIG`：

   ```js
   var CONFIG = {
     api: 'https://digua-card-api.<你的帳號>.workers.dev',
     googleIosClientId: '1234-abcd.apps.googleusercontent.com'
   };
   ```

2. `server/wrangler.toml`：

   ```toml
   GOOGLE_CLIENT_IDS = "1234-abcd.apps.googleusercontent.com"
   ```

   改完要再 `npm run deploy` 一次。

3. `ios/App/App/Info.plist`：加上 Google 的 URL 配置，Google 登入完才回得來 App。在最後一個 `</dict>` 前面加：

   ```xml
   <key>CFBundleURLTypes</key>
   <array>
     <dict>
       <key>CFBundleURLSchemes</key>
       <array>
         <string>com.googleusercontent.apps.1234-abcd</string>
       </array>
     </dict>
   </array>
   ```

4. 重新打包：

   ```bash
   npm run sync
   ```

這四個值都不是密碼，可以放進程式碼。唯一的密碼是 `SESSION_SECRET`，它只存在 Cloudflare，不要寫進任何檔案。

把值給我，第四步我可以代勞。

## 測試

- **Google**：模擬器就能測。
- **Apple**：模擬器要先在「設定」登入一個 Apple 帳號，而且常常不穩。建議用實機測。

## 五、刪除帳號時撤銷 Apple 登入

Apple 要求：刪除帳號時，要同時向 Apple 撤銷這個 App 的登入授權。程式已經寫好（`server/src/apple.js`），要一把 Apple 的金鑰才會啟用。沒設定金鑰時，刪除帳號只會刪掉後端的資料。

1. 在 [Apple Developer → Keys](https://developer.apple.com/account/resources/authkeys/list) 按 **+**，名稱隨意（例如 `DiguaCard Sign in with Apple`），勾選 **Sign in with Apple**，按 **Configure**，Primary App ID 選 `com.assetflow.diguacard`，儲存後按 **Register**。
2. 下載 `.p8` 檔（只能下載一次），並記下頁面上的 **Key ID**（10 個字元）。
3. 把 Key ID 填進 `server/wrangler.toml` 的 `APPLE_KEY_ID`。
4. 在終端機進到 `server/`，依序執行：

   ```bash
   npx wrangler d1 execute digua-card --remote --command "alter table auth_identities add column refresh_token text"
   ```

   ```bash
   npx wrangler secret put APPLE_PRIVATE_KEY < ~/Downloads/AuthKey_XXXXXXXXXX.p8
   ```

   ```bash
   npm run deploy
   ```

   第一行只要執行一次（幫資料表加一個欄位）。第二行的檔名換成你下載的那個。

`.p8` 是密碼等級的檔案，不要放進這個資料夾，也不要傳給別人。

運作方式：用 Apple 登入時，App 把 Apple 給的授權碼傳給後端，後端向 Apple 換成 refresh token 存起來。刪除帳號時，後端先拿它向 Apple 撤銷，再刪資料。設定金鑰之前就登入過的 Apple 帳號沒有存到 refresh token，要登出再登入一次，之後刪除才會撤銷。

確認有沒有成功：用 Apple 登入後刪除帳號，到 iPhone 的「設定 → 你的名字 → 使用 Apple 登入」，地瓜卡應該不在清單裡。

## 上架前還要補的

- **隱私權政策。** 有帳號就需要一頁隱私權政策的網址，App Store 送審時要填。
- **多裝置同時用。** 現在是整份資料覆蓋：兩支手機同時用同一個帳號，後存的會蓋掉先存的。

## 後端做了什麼

程式在 `server/`，資料表在 `server/schema.sql`。

| 路徑 | 做什麼 |
|---|---|
| `POST /auth/google`、`POST /auth/apple` | 收 App 拿到的登入憑證，向 Google / Apple 的公鑰驗證簽章、發行者、對象和期限。通過就建立或找到使用者，回傳登入狀態和這個帳號的資料 |
| `GET /me/data` | 讀這個帳號的資料 |
| `PUT /me/data` | 存這個帳號的資料（上限 512 KB，只收 `bd:` 開頭的欄位） |
| `DELETE /me` | 刪除帳號和所有資料，並向 Apple 撤銷登入授權 |

登入狀態有效 90 天。後端只接受來自 App 和 `https://sutsz.github.io` 的呼叫。

本機測試：

```bash
npm test
```
