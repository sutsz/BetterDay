# App Store 上架資料

欄位名稱照 [App Store Connect](https://appstoreconnect.apple.com/) 英文介面寫，照順序貼上就好。文案是草稿，可以改。

build 1.0 (4) 已上傳，送審請選這一版。

## 1. 版本頁：Distribution → iOS App → 1.0 Prepare for Submission

### App Previews and Screenshots

上傳 `appstore-screenshots/` 裡的 `01-home.png` 到 `06-shop.png`（在 `1179x2556/` 資料夾，1179 × 2556），放在 **iPhone 6.9" Display**。其他尺寸會自動沿用，不用 iPad 截圖。

**Header and Search Results** 那個分頁是選填的，可以跳過。

### Promotional Text

```
每完成一次習慣，就蓋一顆地瓜章。在健康的路上有你有瓜。
```

### Description

```
地瓜卡把養成習慣變成集點卡：每做到一次，就蓋一顆地瓜章。

不用每天記錄熱量，也不用一次改掉所有習慣。先告訴地瓜卡你的目標，它會幫你排出一週三張習慣卡，做到就蓋章，一週一週慢慢累積。

【從你的目標開始】
增重、減重、維持，選一個主要目標。填入身高、體重和目標體重，地瓜卡會檢查目標是不是往健康的方向走，並算出兩種健康的速度讓你選。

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

### Keywords

```
習慣,打卡,集點,減重,增重,體重,健康,飲食,運動,習慣養成,減脂,目標,紀錄
```

### Support URL

```
https://sutsz.github.io/BetterDay/privacy.html
```

### Marketing URL

留空。

### Version

`1.0`

### Copyright

```
2026 Assetflow Co., Ltd.
```

### Build

按 **Add Build**，選 `1.0 (4)`。上傳後要等 Apple 處理完才會出現，通常 10 到 30 分鐘。

### App Review Information

| 欄位 | 填什麼 |
|---|---|
| Sign-in required | 不要勾 |
| Contact Information → First name / Last name / Phone number / Email | 你的聯絡資料 |
| Attachment | 不用 |

**Notes**

```
1. SCREEN RECORDING
A screen recording captured on a physical iPhone is attached to our reply in App Store Connect. It starts with launching the app and shows onboarding, the main features, Sign in with Apple, and account deletion. The app has no paid content, and no user-generated content is shared: anything a user types is visible only to that user.

2. PURPOSE AND AUDIENCE
地瓜卡 (Habit Stamp Card) is a weekly habit tracker designed like a stamp card. It is for Traditional Chinese-speaking adults who want to gain, lose, or maintain weight by building small, steady habits. Many people give up on calorie counting because it takes too much effort. Our app instead suggests a few weekly habits (diet, strength, cardio) based on the user's goal. The user stamps the card each time they complete one, and can follow weekly progress and weight trend over time.

3. SETUP AND ACCESS
No login, demo account, or sample file is needed.
- On the first screen, tap "先不登入，直接開始" (Start without signing in).
- Choose a goal, enter height and weight (for example 163.5 cm, 49 kg, target 53 kg), then follow the steps to finish setup.
- 本週 (This week): tap "蓋章" (Stamp) to record a habit.
- 計畫 (Plan): enter weekly average weight, see the trend chart, turn the daily reminder on or off, and view health sources.
- 過去 (History), 採買 (Shopping list), 記錄 (Food and symptom notes): the other tabs.
- Optional sign-in: Apple or Google, on the first screen or at the bottom of 計畫. It only syncs the user's own data across devices.
- Account deletion: sign in, then 計畫 > scroll to the bottom > "刪除帳號和所有資料" (Delete account and all data).

4. EXTERNAL SERVICES
- Sign in with Apple and Google Sign-In: optional authentication.
- Cloudflare Workers and D1: our backend and database, used only for signed-in users.
- GitHub Pages: hosts our privacy policy.
- Google Fonts: loads the app's fonts.
The app uses no AI services, payment processors, analytics, or advertising. Daily reminders are local notifications. The app does not use HealthKit.

5. REGIONAL DIFFERENCES
None. The app functions the same in all regions. The interface is in Traditional Chinese.

6. REGULATED INDUSTRY / THIRD-PARTY MATERIAL
The app is a general wellness habit tracker. It is not a medical device and does not diagnose or treat any condition. General guidance cites public sources (such as Taiwan's Health Promotion Administration, WHO, CDC, and NHS) in 計畫 > 資料來源 (Sources), and users are advised to consult a doctor or dietitian. The app includes no protected third-party material that requires authorization; its fonts are used under open licenses.

7. IN-APP PURCHASE
None. The app is free, with no in-app purchases or subscriptions.
```

### App Store Version Release

選 **Manually release this version**：審核通過後由你自己按上架。

## 2. General → App Information

| 欄位 | 填什麼 |
|---|---|
| Name | `地瓜卡 – Habit Stamp Card`（已填） |
| Subtitle | `嚴選台農57號黃金地瓜集點卡` |
| Primary Language | Chinese (Traditional) |
| Category → Primary | Health & Fitness |
| Category → Secondary | Lifestyle |
| Content Rights | 選 "No, it does not contain, show, or access third-party content" |
| Age Rating | 按 **Set Up** 或 **Edit**，見下面 |

### Age Rating 問卷

所有項目選 **None**，只有這兩題不同：

| 題目 | 選什麼 |
|---|---|
| Medical/Treatment Information | Infrequent/Mild |
| Health or Wellness Topics（有這題的話） | Yes |

結果應該是 4+ 或 9+。

## 3. App Store → App Privacy

### Privacy Policy URL

```
https://sutsz.github.io/BetterDay/privacy.html
```

**User Privacy Choices URL** 留空。

### Data Collection（按 Get Started）

"Do you or your third-party partners collect data from this app?" 選 **Yes, we collect data from this app**，然後勾這些：

| 大類 | 勾選的項目 | 對應 App 裡的資料 |
|---|---|---|
| Contact Info | Name、Email Address | 登入時 Apple / Google 提供的名稱和 Email |
| Health & Fitness | Health、Fitness | 身高、體重、習慣紀錄、食物與症狀紀錄 |
| Identifiers | User ID | Apple / Google 的使用者代碼 |
| User Content | Other User Content | 採買清單、自己輸入的文字 |

每一項接下來的三個問題都一樣回答：

| 題目 | 選什麼 |
|---|---|
| 用途（How is this data used?） | 只勾 **App Functionality** |
| Is this data linked to the user's identity? | **Yes** |
| Do you or your third-party partners use this data for tracking purposes? | **No** |

全部答完後按 **Publish**。

## 4. Monetization → Pricing and Availability

| 欄位 | 填什麼 |
|---|---|
| Price Schedule → Base Country or Region | Taiwan |
| Price | $0.00 (Free) |
| App Availability | 建議只勾 **Taiwan**（介面只有繁體中文） |

不選 China mainland，版本頁上方那兩個藍色提示（Security Assessment、AIGC Services Declaration）就不用處理。

## 5. 送審

回到版本頁，右上角按 **Add for Review**，再按 **Submit for Review**。

Export Compliance 不會再問，專案已設定為不使用非豁免加密。

## 送審前的檢查

- [x] 隱私權政策網址打得開，聯絡信箱已填
- [x] build 1.0 (4) 已上傳
- [ ] Google Cloud 的 OAuth consent screen 已按 **Publish app**（否則只有測試名單的帳號能用 Google 登入）
- [ ] Apple Developer 的 App ID `com.assetflow.diguacard` 已勾選 Sign In with Apple
- [ ] 用實機測過 Apple 登入、Google 登入、刪除帳號
- [ ] 晚上 8 點的提醒實際收到過一次
- [ ] 刪除帳號時撤銷 Apple 登入：程式已寫好，還要照 `docs/sign-in-setup.md` 第五節設定金鑰並部署後端
- [x] 健康建議附上資料來源（計畫頁最下方「資料來源」）
