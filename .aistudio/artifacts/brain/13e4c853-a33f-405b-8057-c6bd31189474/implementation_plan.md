# Cluck Armada: Cyber Salvage

Một tựa game bắn súng không gian góc nhìn từ trên xuống lấy cảm hứng từ *Chicken Invaders*, mang đến sự phá cách với hệ thống **Tàu Vũ Trụ Mô-đun (Modular Ship)**, **Hợp Nhất Vũ Khí (Weapon Synergy)** và khả năng thu thập linh kiện cơ khí rơi trực tiếp từ đội quân gà đột biến để nâng cấp tàu ngay trong trận đấu cũng như tùy biến chuyên sâu tại Xưởng Chế Tạo.

### User Review & Critical Decisions

> [!IMPORTANT]
> Dưới đây là các định hướng thiết kế cốt lõi được đề xuất để mang lại trải nghiệm vừa quen thuộc như *Chicken Invaders* vừa có chiều sâu chiến thuật mới lạ. Bạn có thể nhấn **Proceed** để bắt đầu xây dựng ngay hoặc phản hồi nếu muốn điều chỉnh.

- **Cơ chế nâng cấp Kết Hợp (Hybrid Salvage & Hangar)**: Nhặt linh kiện rơi ra trong trận sẽ **gắn trực tiếp lên khung tàu** để tăng sức mạnh tức thì (tiến hóa vũ khí, gắn pháo phụ, tạo khiên), đồng thời tích lũy **Mảnh Linh Kiện (Scrap & Cores)** để mở khóa và lắp ráp cấu hình tàu chuyên sâu tại Xưởng (Hangar) giữa các đợt (Wave).
- **3 Yếu Tố Phá Cách Đột Phá**:
  1. **Tàu Mô-đun 4 Khe Cắm (Modular Slots)**: Cánh Trái, Cánh Phải, Lõi Năng Lượng, và Pháo Chính — mỗi linh kiện nhặt được sẽ hiển thị trực quan trên thân tàu.
  2. **Hợp Nhất Vũ Khí (Synergy Matrix)**: Kết hợp 2 hệ linh kiện khác nhau (ví dụ: *Plasma + Điện Từ = Bão Sấm Sét Liên Hoàn*, hoặc *Laser + Hạt Nhân = Tia Xuyên Thấu Nổ Lan*) để tạo ra siêu vũ khí.
  3. **Kẻ Địch Cơ Khí & Trùm Rơi Vũ Khí Độc Bản**: Gà vũ trụ mặc giáp cơ khí, gà cảm tử phản lực, và Trùm (Boss) khổng lồ đánh rơi chính bộ phận vũ khí đặc trưng của chúng khi bị phá hủy.
- **Phong cách Đồ họa & Âm thanh**: Phong cách **Modern Cyber-Arcade** trên nền không gian sâu thẳm (`#0A192F`), hiệu ứng hạt (particle effects) mượt mà ở 60fps trên HTML5 Canvas kết hợp âm thanh Web Audio API tổng hợp sống động.

---

### 1. Overview & Core Concept

- **Trải nghiệm cốt lõi**: Người chơi điều khiển phi thuyền chiến đấu chống lại các binh đoàn Gà Vũ Trụ Cơ Khí (Cyber-Chickens) tấn công theo đội hình lượn sóng. Thay vì chỉ ăn hộp quà đổi màu đạn như truyền thống, mỗi kẻ địch bị tiêu diệt có xác suất rơi ra **Linh Kiện Cơ Khí** (Cánh Pháo Phụ, Lõi Phản Ứng, Giáp Phản Lực, Drone Hộ Vệ) và **Đùi Gà Năng Lượng**.
- **Đối tượng người chơi**: Người yêu thích dòng game arcade bắn máy bay cổ điển (*Chicken Invaders*, *Galaga*, *Sky Force*) nhưng muốn trải nghiệm cảm giác tự tay "độ" chiến cơ và khám phá các tổ hợp vũ khí (build crafting) kiểu roguelite.
- **Giá trị nổi bật**: Mỗi lượt chơi là một cấu hình tàu độc nhất nhờ hệ thống ghép nối mô-đun trực quan, nhịp độ nhanh, điều khiển mượt bằng cả chuột lẫn bàn phím, cùng chế độ **Quá Nhiệt (Overdrive)** xoay chuyển cục diện thay vì giới hạn làm kẹt súng đơn thuần.

---

### 2. User Experience & Visual Design

- **Hành trình người chơi (Key User Flows)**:
  1. **Màn hình Chính (Title Menu)**: Hiển thị chiến cơ đang lắp ráp, bảng hướng dẫn ngắn gọn, lựa chọn độ khó / khung tàu khởi đầu và nút `"Bắt đầu Chiến dịch"` hoặc `"Xưởng Độ Tàu (Hangar)"`.
  2. **Trong trận đấu (Active Play View)**: Điều khiển tàu mượt mà bằng chuột hoặc phím `WASD / Mũi tên`. Tiêu diệt đội hình gà để nhặt linh kiện rơi xuống. Khi nhặt linh kiện, người chơi có thể gắn ngay để thăng cấp mô-đun hiện tại hoặc kích hoạt hợp nhất (Synergy). Thanh nhiệt độ vũ khí khi đầy có thể xả thành kỹ năng **Siêu Quá Nhiệt (Overdrive Nova)** bằng phím `Space` / Chuột phải.
  3. **Xưởng Chế Tạo Giữa Màn (Tactical Hangar)**: Sau mỗi đợt tấn công hoặc màn đấu Trùm, người chơi dùng Linh Kiện thu thập được để nâng cấp cấp độ khung tàu, ghép 2 linh kiện thành mô-đun cấp cao, hoặc hoán đổi vị trí pháo phụ.
  4. **Tổng kết & Chơi lại (Victory / Game Over Modal)**: Thống kê số gà tiêu diệt, số linh kiện thu thập, tổ hợp Synergy đạt được và nút `"Chơi lại ngay"` khởi tạo lại tức thì.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: **Tactical Cyber-Arcade** — sắc nét, độ tương phản cao, ưu tiên khả năng quan sát đường đạn (bullet visibility) trong các pha giao tranh dày đặc.
  - *Color Palette & Mood (Quy tắc 60-30-10)*:
    - **60% Nền Không Gian Sâu (`--background`: `#0A192F` đến `#090D16`)**: Nền vũ trụ tối đa hóa độ nổi bật của đạn, vật phẩm rơi và hiệu ứng nổ.
    - **30% Bề Mặt Cấu Trúc & HUD (`--surface`: `#1E293B` / `#334155`)**: Khung bảng điều khiển phi thuyền, thanh trạng thái mô-đun và giao diện Xưởng chế tạo với đường viền mảnh tinh tế.
    - **10% Điểm Nhấn Hành Động & Cảnh Báo (`--accent`)**: Vàng Hổ Phách (`#F59E0B`) cho linh kiện quý hiếm và năng lượng Overdrive, Đỏ Nhiệt Đới (`#DC2626`) cho cảnh báo Boss/Nhiệt độ, và Xanh Ngọc Lục Bảo (`#10B981`) cho trạng thái Khiên/Hợp nhất vũ khí.
  - *Typography & Hierarchy*:
    - **Display / Tiêu đề & Thông báo Wave**: `Outfit` (Đậm, khỏe khoắn, hiện đại).
    - **Body / Mô tả linh kiện & Hướng dẫn**: `Plus Jakarta Sans` (Rõ ràng, dễ đọc nhanh).
    - **Chỉ số HUD & Điểm số**: `JetBrains Mono` với `tabular-nums` giúp điểm số, bộ đếm combo và thông số sát thương không bị nhảy chữ khi tăng liên tục.
  - *HUD & Overlay Discipline*: Thanh HUD gọn gàng phía trên cùng hiển thị Máu + Khiên (`HP: 100/100 · KHIÊN: 50`), Thanh Nhiệt/Overdrive, Điểm số, và 4 ô Mô-đun hiện tại của tàu, tuyệt đối không che khuất vùng bay của người chơi.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Cơ chế Nhiệt độ Vũ khí biến thành Kỹ năng "Overdrive" thay vì chỉ khóa súng**
  - *Chosen Approach*: Trong *Chicken Invaders* gốc, bắn quá nhiều sẽ làm súng quá nhiệt và ngừng bắn. Ở bản phá cách này, khi thanh nhiệt đạt 80–99% (Vùng Hoàng Kim), đạn được cường hóa sát thương; ngoài ra người chơi có thể chủ động xả toàn bộ nhiệt năng tích tụ từ linh kiện để tung đòn **Overdrive** (Tia hủy diệt hoặc Làm chậm thời gian). Nếu để chạm 100% mà không xả, tàu mới bị quá tải ngắn.
  - *Why*: Biến một cơ chế phạt thụ động thành cơ chế thưởng kỹ năng chủ động, tạo cảm giác phấn khích cao độ.

- **Decision 2: Hệ thống Linh kiện rơi có Phân loại Trực quan & Nam châm Hút (Tractor Beam)**
  - *Chosen Approach*: Linh kiện rơi từ kẻ địch có hình dáng và màu sắc đặc trưng theo 4 nhóm: **Pháo Vũ Khí (Đỏ/Cam)**, **Cánh Drone Phụ Trợ (Xanh Dương)**, **Lõi Phản Ứng (Vàng)**, và **Giáp/Khiên (Xanh Lá)**. Khi tàu ngừng bắn trong 0.5 giây, tia **Tractor Beam** tự động bật để hút các linh kiện ở gần về phía tàu.
  - *Why*: Giúp người chơi không phải liều mình lao vào giữa đám đạn trứng chỉ để nhặt một linh kiện quý, tạo chiều sâu nhịp điệu giữa "Bắn tấn công" và "Ngừng bắn để thu hoạch linh kiện".

- **Decision 3: Lưu trữ tiến trình và Bản thiết kế Tàu bằng `localStorage`**
  - *Chosen Approach*: Lưu điểm kỷ lục, các loại linh kiện đã giải mã (Blueprint Codex), và cấu hình tàu mở khóa trực tiếp trên trình duyệt.
  - *Why*: Phản hồi tức thì (0ms latency), không cần đăng nhập phức tạp, sẵn sàng chơi ngay khi mở ứng dụng.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       Application State Machine                         │
│     TITLE_MENU ──► PLAYING ◄──► HANGAR_UPGRADE ──► WAVE_SUMMARY         │
│                       │                                 │               │
│                       └──────────► GAME_OVER ◄──────────┘               │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │                                         │
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│   60FPS Canvas Game Engine    │         │   Interactive UI & Overlays   │
│ ┌───────────────────────────┐ │         │ ┌───────────────────────────┐ │
│ │ Ship & Modular Renderer   │ │         │ │ Top HUD Telemetry Bar     │ │
│ │ (Hull, Wings, Core, Guns) │ │         │ │ (HP, Heat, Scrap, Synergy)│ │
│ └─────────────┬─────────────┘ │         │ └─────────────┬─────────────┘ │
│ ┌─────────────▼─────────────┐ │         │ ┌─────────────▼─────────────┐ │
│ │ Wave & Boss AI Director   │ │         │ │ Modular Hangar Workshop   │ │
│ │ (Formations, Attack Pat.) │ │         │ │ (Equip, Craft, Upgrade)   │ │
│ └─────────────┬─────────────┘ │         │ └─────────────┬─────────────┘ │
│ ┌─────────────▼─────────────┐ │         │ ┌─────────────▼─────────────┐ │
│ │ Salvage & Synergy Physics │ │         │ │ Web Audio Synthesizer     │ │
│ │ (Drops, Tractor Beam, FX) │ │         │ │ (Laser, Cluck, Explosion) │ │
│ └───────────────────────────┘ │         │ └───────────────────────────┘ │
└───────────────────────────────┘         └───────────────────────────────┘
```

- **Data Model & State**:
  - `PlayerShip`: Tọa độ, vận tốc, máu, giáp năng lượng, nhiệt độ, cấp độ khung tàu, và 4 khe mô-đun (`primaryWeapon`, `leftWingModule`, `rightWingModule`, `reactorCore`).
  - `SalvagePart`: Vật phẩm linh kiện rơi ra trong không gian với thuộc tính (`id`, `slotType`, `elementType`: Plasma | Laser | Cryo | Volt, `rarity`, `tier`, `statModifiers`).
  - `SynergyRule`: Bảng ánh xạ khi kết hợp 2 nguyên tố/mô-đun trên tàu để kích hoạt hiệu ứng đạn đặc biệt (ví dụ: `Plasma + Volt = Chain Plasma Arc`, `Laser + Cryo = Shatter Beam`).
  - `EnemyEntity`: Các chủng loại Gà Vũ Trụ (Chicklet Trinh Sát, Gà Giáp Sắt, Gà Phản Lực Cảm Tử, Pháo Đài Trứng Vũ Trụ, và Boss Gà Máy Khổng Lồ) với bảng tỉ lệ rơi linh kiện riêng.

- **Interactive Component & State Mapping**:
  - **Điều khiển trong trận (`PLAYING`)**: Di chuyển chuột hoặc phím mũi tên để lái tàu; giữ chuột trái / `J` để khai hỏa; nhả nút bắn để bật nam châm hút linh kiện ở gần; nhấn chuột phải / `Space` để kích hoạt kỹ năng **Overdrive**; nhấn phím `1-4` hoặc nút nhanh để đổi/ghép linh kiện nhặt được; nhấn `P` / `Esc` để tạm dừng.
  - **Xưởng độ tàu (`HANGAR_UPGRADE`)**: Kéo/chọn linh kiện trong kho vào 4 khe của tàu, nhấn `"Hợp nhất Linh kiện (Fuse)"` để gộp các mảnh cấp thấp thành mô-đun cấp cao, xem trực tiếp tia đạn thử nghiệm trên màn hình mô phỏng nhỏ trước khi bước vào Wave tiếp theo.
