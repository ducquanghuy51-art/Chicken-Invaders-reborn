# Chicken Invaders Reborn · Cluck Armada

Game bắn súng không gian bằng React, TypeScript, Vite, Canvas 2D và Web Audio. Bản Android dùng Capacitor, giữ nguyên hệ thống chiến đấu, linh kiện và âm thanh của game web. Tên Cluck Armada vẫn xuất hiện trong giao diện và mã định danh ứng dụng được giữ để nâng cấp bản cũ.

## Tính năng

Trang chủ dùng cảnh vũ trụ và minh họa riêng cho ba chiến cơ. Tiêu đề dùng
**Exo 2** với nét hình học đậm, nội dung dùng **Be Vietnam Pro** để hiển thị
dấu tiếng Việt rõ ràng. Phông và hình được đóng gói sẵn để dùng ngoại tuyến.
Tiêu đề co giãn khoảng 56–131 px trên màn hình lớn và 41–70 px khi
điện thoại nằm ngang. Nội dung chính khoảng 14–19 px, nhãn phụ khoảng 11–13 px.
Giấy phép phông SIL OFL nằm trong `public/fonts/`.
Tham khảo [Exo 2](https://github.com/google/fonts/tree/main/ofl/exo2) và
[Be Vietnam Pro](https://github.com/google/fonts/tree/main/ofl/bevietnampro).

- Ba thân tàu, bốn khe linh kiện, 17 bản thiết kế và sáu tổ hợp vũ khí.
- Bảy loại địch, hai boss, nhặt và nâng cấp linh kiện giữa các đợt.
- Lưu tiến trình, điểm cao, trang bị và âm thanh trên thiết bị. Game tự tạm dừng khi chuyển ứng dụng và hỗ trợ nút Back.
- Chạm và kéo để di chuyển và bắn. Giữ **Hút** để thu linh kiện, bật **Tự bắn** khi cần và dùng **Overdrive** khi đủ năng lượng.
- Điều khiển cảm ứng hiện cả trên máy tính bảng. Chiến trường giữ tỷ lệ 1080:660, vừa vùng hiển thị. Tab và các máy tính bảng ưu tiên xoay ngang, điện thoại hỗ trợ cả hai chiều. Android có thể áp dụng quy tắc xoay riêng theo phiên bản và chế độ cửa sổ.
- Tài nguyên được đóng gói trong APK, không cần mạng khi chơi. Rung nhẹ dùng Capacitor trên thiết bị hỗ trợ.

## Chạy bản web

Cài Node.js 22 và chạy từ thư mục dự án.

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal, thường là http://localhost:3000. Kiểm tra và tạo bản web production bằng các lệnh sau.

```sh
npm run lint
npm test
npm run build
npm run preview
```

## Build Android

Cài JDK 21 và Android Studio với Android SDK Platform 36, Build Tools 36.0.0 và Platform Tools. Đặt `ANDROID_HOME` trỏ đến SDK hoặc cấu hình `sdk.dir` trong `android/local.properties`. Không commit file này.

### APK debug

Đồng bộ bản web và mở Android Studio.

```sh
npm ci
npm run android:sync
npm run android:open
```

Chờ Gradle Sync, sau đó chọn **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Hoặc build từ dòng lệnh.

```sh
cd android
# macOS / Linux
./gradlew assembleDebug
# Windows PowerShell
.\gradlew.bat assembleDebug
```

APK nằm tại `android/app/build/outputs/apk/debug/app-debug.apk`.

### AAB phát hành

Trong Android Studio chọn **Build → Generate Signed Bundle / APK**, chọn **Android App Bundle** và dùng khóa ký của bạn. Hoặc chạy `./gradlew bundleRelease` trong thư mục `android` (Windows dùng `.\gradlew.bat bundleRelease`). Bản dòng lệnh mặc định chưa ký, cần cấu hình khóa ký riêng trước khi phát hành. AAB nằm trong `android/app/build/outputs/bundle/release/`. Không đưa khóa ký hoặc mật khẩu lên GitHub.

## Build trên GitHub

Workflow [Build Android](.github/workflows/android-build.yml) chạy khi push lên `main` hoặc nhánh `feat/**`, khi mở PR vào `main`, hoặc khi chạy thủ công trong **Actions**. Workflow kiểm tra TypeScript, chạy test, build web và Android. Tải APK từ artifact **chicken-invaders-debug-apk**. Artifact **chicken-invaders-unsigned-aab** chứa AAB chưa ký để kiểm tra.

Bản debug dùng ID `com.ducquanghuy.cluckarmada.debug` và tên **Chicken Invaders Reborn (Test)** để cài song song với bản phát hành. Bản release giữ ID `com.ducquanghuy.cluckarmada`.

## Cấu hình

- `capacitor.config.ts` giữ app ID `com.ducquanghuy.cluckarmada`.
- `android/app/` chứa cấu hình Android, biểu tượng và màn hình khởi động.
- `src/components/GameCanvas.tsx` quản lý vòng lặp game và điều khiển.
- `src/game/touchControls.ts` ánh xạ tọa độ cảm ứng, có kiểm thử trong `tests/`.
