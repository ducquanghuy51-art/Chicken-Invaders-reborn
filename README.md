# Cluck Armada: Cyber Salvage (`Chicken-Invaders-reborn`)

Game bắn súng không gian lấy cảm hứng từ *Chicken Invaders* với cơ chế thu thập linh kiện mô-đun rơi ra để lắp ráp, nâng cấp chiến cơ và kích hoạt **6 Siêu Hợp Nhất Vũ Khí** (Plasma, Volt, Cryo, Laser).

Dự án được xây dựng bằng **React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + HTML5 Canvas 2D + Web Audio API**, và đã được đóng gói thành ứng dụng **Android** chạy offline 100% bằng **Capacitor 8**.

---

## Tính năng chính
- **3 thân tàu vũ trụ:** Vanguard, Valkyrie, Titan.
- **4 khe mô-đun thực & 17 bản thiết kế:** Pháo Chính, Cánh Trái, Cánh Phải, Lõi Lò Phản Ứng.
- **6 quy tắc hợp nhất nguyên tố (Synergy):** *Bão Điện Nhiệt*, *Sốc Nhiệt Lượng Tử*, *Pháo Mặt Trời*, *Trường Tĩnh Điện Băng*, *Lưới Phóng Điện Từ*, *Lăng Kính Băng Giá*.
- **7 loại kẻ địch & 2 Boss** (*Pháo Đài H.E.N.-9000*, *Hoàng Đế Cluck-Tron Prime*).
- **Âm thanh tổng hợp Web Audio API** & **lưu tiến trình offline** (`localStorage`): kỷ lục, wave, điểm, scrap, tàu, linh kiện, nâng cấp thân vỏ và trạng thái tắt/bật âm thanh.
- **Tối ưu cho Android (mobile UX):**
  - Xoay ngang tự động (`sensorLandscape`) tối ưu cho chiến trường `1080×660`.
  - Hỗ trợ `touchstart` / `touchmove` / `touchend` / `touchcancel` mượt với độ lệch ngón tay hợp lý để không che tàu.
  - Nút cảm ứng gọn trên màn hình nhỏ: **Hút (Tia Nam Châm)**, **Tự Bắn**, **Overdrive Nova**.
  - Phản hồi rung (**Haptics**) khi nhận sát thương, kích hoạt Overdrive, hạ Boss, nhặt linh kiện và qua wave.
  - Xử lý **safe area / tai thỏ**, **nút Back Android** và **tự động tạm dừng** khi chuyển sang ứng dụng khác.
  - Không phụ thuộc mạng hay CDN ngoài khi chạy offline.

---

## Chạy bản Web gốc
```bash
npm install
npm run dev      # Chạy dev server tại http://localhost:3000
npm run lint     # Kiểm tra TypeScript (tsc --noEmit)
npm run build    # Build production vào thư mục dist/
npm run preview  # Xem trước bản build
```

---

## Build ứng dụng Android (APK / AAB)

### Yêu cầu môi trường
- **Node.js** `>= 22`
- **JDK** `21` (Android Studio đi kèm sẵn OpenJDK 21)
- **Android Studio** (khuyến nghị) hoặc **Android SDK** (`compileSdk 36`, `build-tools 36.0.0`)

### Cách 1: Build APK bằng dòng lệnh
1. Cài dependencies và đồng bộ web build sang project Android:
   ```bash
   npm install
   npm run android:sync
   ```
2. Đảm bảo đã cấu hình đường dẫn Android SDK (biến môi trường `ANDROID_HOME` hoặc tạo file `android/local.properties`):
   ```properties
   # Ví dụ trên Windows:
   sdk.dir=C\:\\Users\\<TEN_USER>\\AppData\\Local\\Android\\Sdk
   # Ví dụ trên macOS/Linux:
   sdk.dir=/Users/<TEN_USER>/Library/Android/sdk
   ```
3. Build **Debug APK**:
   ```bash
   cd android
   # Windows:
   .\gradlew.bat assembleDebug
   # macOS / Linux:
   ./gradlew assembleDebug
   ```
   File APK xuất ra tại: `android/app/build/outputs/apk/debug/app-debug.apk`.

### Cách 2: Mở & build APK/AAB bằng Android Studio
1. Chạy `npm run android:sync && npm run android:open`.
2. Đợi Android Studio hoàn tất Gradle Sync.
3. Chọn **Build → Build Bundle(s) / APK(s) → Build APK(s)** (hoặc **Generate Signed Bundle / APK...** để tạo file `.aab` phát hành lên Google Play).

### Cách 3: Tự động build bằng GitHub Actions
Repository đã có sẵn workflow [`.github/workflows/android-build.yml`](.github/workflows/android-build.yml). Khi push lên nhánh `main` hoặc `feat/android-app` (hoặc chạy thủ công qua **Actions → Build Android APK → Run workflow**), GitHub sẽ tự build và tải lên artifact **`cluck-armada-debug-apk`**.

---

## Cấu trúc Android / Capacitor chính
- `capacitor.config.ts` — Cấu hình Capacitor (`appId: com.ducquanghuy.cluckarmada`, `appName: Cluck Armada`, SplashScreen, StatusBar)
- `android/` — Dự án Android native chuẩn (Gradle, `AndroidManifest.xml`, icon thích ứng, splash screen nền `#0A192F`)
- `src/utils/haptics.ts` — Helper gọi `@capacitor/haptics` an toàn trên cả Android và trình duyệt web
- `.github/workflows/android-build.yml` — Pipeline CI tự động build debug APK
