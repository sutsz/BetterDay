# App Store 上架資料

在 [App Store Connect](https://appstoreconnect.apple.com/) 建立 App 和填寫頁面時，照這份貼上。文案是草稿，可以改。

## 建立 App（我的 App → 新增 App）

| 欄位 | 填什麼 |
|---|---|
| 平台 | iOS |
| 名稱 | 地瓜卡 – Habit Stamp Card |
| 主要語言 | 繁體中文 |
| 套件識別碼 | com.assetflow.diguacard |
| SKU | diguacard-ios（自己看的代號，使用者看不到） |
| 使用者存取權限 | 完整存取權限 |

名稱在整個 App Store 不能和別人重複。如果被佔用，改成「地瓜卡 – 習慣集點卡」。

## App 資訊

| 欄位 | 填什麼 |
|---|---|
| 副標題（30 字內） | 嚴選台農57號黃金地瓜集點卡 |
| 主要類別 | 健康與健身 |
| 次要類別 | 生活風格 |
| 內容版權 | 不含第三方內容 |
| 隱私權政策網址 | https://sutsz.github.io/BetterDay/privacy.html |

## 價格與供應狀況

- 價格：免費
- 供應地區：建議先只選台灣（介面只有繁體中文）

## 版本資訊（1.0）

**宣傳文字（170 字內，之後可以不送審就改）**

每完成一次習慣，就蓋一顆地瓜章。在健康的路上有你有瓜。

**描述**

```
地瓜卡把養成習慣變成集點卡：每做到一次，就蓋一顆地瓜章。

不用每天記錄熱量，也不用一次改掉所有習慣。先告訴地瓜卡你的目標，它會幫你排出一週三張習慣卡，做到就蓋章，一週一週慢慢累積。

【從你的目標開始】
增重、減重減脂、增肌、維持健康，選一個主要目標。填入身高、體重和目標體重，地瓜卡會檢查目標是否在健康範圍，並算出兩種健康的速度讓你選。

【一次三個小習慣】
依目標安排飲食、重訓、有氧三張習慣卡，每張卡都有做法說明，次數可以自己調整。減重時還可以加選「不吃零食和含糖飲料」和「準時睡覺和起床」。

【看得見的進步】
每週填一次平均晨重，和目標線對照，看體重走勢和每週達成的習慣。

【買對了就吃對】
依目標和想改善的飲食習慣，給你一份採買清單，家裡有的打勾就好。

【溫柔的提醒】
當天還沒蓋章，晚上 8 點提醒你一次。蓋過就不吵你。

【資料跟著你】
用 Apple 或 Google 登入，換手機資料也帶得走。不想登入也可以直接用，資料只存在手機裡。

地瓜卡提供的數字和建議是一般的營養衛教原則，不是醫療診斷或治療。有慢性病、服藥中、懷孕或哺乳時，請先詢問醫師或營養師。
```

**關鍵字（100 字元內，用半形逗號分隔）**

```
習慣,打卡,集點,減重,增重,增肌,體重,健康,飲食,運動,習慣養成,減脂,目標,紀錄
```

**支援網址**：https://sutsz.github.io/BetterDay/privacy.html（沒有其他網站時先用這頁，頁面最下面有聯絡信箱）

**行銷網址**：可以不填

**版權**：2026 Assetflow Co., Ltd.

## 截圖

上傳 `appstore-screenshots/` 裡的 `01-home.png` 到 `06-shop.png`（1290 × 2796），放在「iPhone 6.9 吋顯示器」那一欄，其他尺寸會自動沿用。

App 只支援 iPhone，不用準備 iPad 截圖。

## App 隱私權（資料收集問卷）

「你或第三方合作夥伴是否從這個 App 收集資料？」選**是**，然後勾選下面四類。每一類後續的問題都一樣回答：

- 用途：**App 功能**
- 是否連結到使用者身分：**是**
- 是否用於追蹤：**否**

| 類別 | 勾選的項目 | 對應 App 裡的資料 |
|---|---|---|
| 聯絡資訊 | 姓名、電子郵件地址 | 登入時 Apple / Google 提供的名稱和 Email |
| 健康與健身 | 健康、健身 | 身高、體重、體脂、習慣紀錄、食物與症狀紀錄 |
| 識別碼 | 使用者 ID | Apple / Google 的使用者代碼 |
| 使用者內容 | 其他使用者內容 | 採買清單、自己輸入的文字 |

## 年齡分級問卷

所有暴力、成人內容、賭博等項目都選「無」。有兩題要注意：

- 「醫療／治療資訊」：選**偶爾／輕微**（App 有減重和飲食建議）。
- 「健康或保健主題」如果有這題：選**是**。

結果應該會是 4+ 或 9+。

## App 審查資訊

| 欄位 | 填什麼 |
|---|---|
| 需要登入 | 不勾選（可以不登入使用全部功能） |
| 聯絡資訊 | 你的姓名、電話、Email |

**備註（貼給審查人員）**

```
The app can be used fully without an account: tap "先不登入，直接開始" (Continue without signing in) on the first screen.

Sign in with Apple and Google sign-in are optional and only sync the user's data across devices. Account deletion is available in the app: 計畫 (Plan) tab → scroll to the bottom → 刪除帳號和所有資料 (Delete account and all data).

Beyond the web content, the app uses native features: Sign in with Apple, Google sign-in, and local notifications (a daily 8pm reminder when no habit was stamped that day).

The app does not read from or write to HealthKit. Weight and nutrition guidance is general wellness information, shown with a notice to consult a doctor or dietitian.
```

## 出口合規

專案已設定為「不使用非豁免加密」，上傳後不會再問。

## 送審前的檢查

- [ ] `privacy.html` 最下面的聯絡信箱已換成真的信箱，並已推上 GitHub（網址打得開）
- [ ] Google Cloud 的 OAuth 同意畫面已按「發布應用程式」（否則只有測試名單的帳號能用 Google 登入）
- [ ] Apple Developer 的 App ID `com.assetflow.diguacard` 已勾選 Sign In with Apple
- [ ] 用實機測過 Apple 登入、Google 登入、刪除帳號
- [ ] 晚上 8 點的提醒實際收到過一次
