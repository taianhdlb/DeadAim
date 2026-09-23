# DeadAim

Trang luyện aim FPS bằng React + Vite + Three.js, dành cho Valorant và CS2. Giao diện tiếng Việt, chạy hoàn toàn trong trình duyệt, không cần database.

## Chạy trên máy

Yêu cầu Node.js 22 trở lên.

```sh
npm install
npm run dev
```

## Tính năng

- Precision: 3 mục tiêu tĩnh, bắn trúng để thay mục tiêu.
- Flick shot: 1 mục tiêu xuất hiện ở vị trí ngẫu nhiên sau mỗi lần trúng.
- Tracking: giữ tâm trên mục tiêu chuyển động, không cần bấm chuột.
- Khóa chuột để ngắm; Esc tạm dừng, nhấn Tiếp tục để chơi tiếp.
- Thời lượng 15/30/60/90 giây, chỉnh độ nhạy và kích thước mục tiêu, bật/tắt âm thanh.
- Lưu tối đa 100 kết quả và cài đặt bằng localStorage trên trình duyệt hiện tại.
- Mỗi phát trúng được 100 điểm; Tracking được 100 điểm cho mỗi giây bám mục tiêu. Điểm giữa các chế độ/thời lượng không dùng để so sánh trực tiếp.

## Sân tập 3D và vũ khí

Three.js dựng phòng tập, ánh sáng, mục tiêu hình cầu, model súng góc nhìn thứ nhất và kiểm tra phát bắn bằng Raycaster. Có bốn slot vũ khí, tự đổi tên và model theo game:

| Slot             | CS2          | Valorant | Cách bắn       |
| ---------------- | ------------ | -------- | -------------- |
| Sidearm          | Glock        | Classic  | Bấm từng phát  |
| Heavy pistol     | Desert Eagle | Sheriff  | Bấm từng phát  |
| Suppressed rifle | M4A1-S       | Phantom  | Giữ chuột trái |
| Assault rifle    | AK47         | Vandal   | Giữ chuột trái |

Tất cả tám model là mesh tự dựng bằng code, không tải hoặc trích xuất tài sản gốc. Có thể kéo xoay model trong phần chọn súng. Mỗi slot có băng đạn, nhịp bắn, âm thanh tổng hợp và hoạt ảnh giật/nạp đạn. Trong **Cài đặt → Chế độ đạn**, chọn **Tự động nạp đạn** (hết băng sẽ tự nạp, giữ chuột để súng tự động bắn tiếp) hoặc **Vô hạn đạn** (không hết đạn, không chờ nạp). Không có thao tác nạp bằng phím R. Lựa chọn được lưu trên thiết bị.

Độ giật tác động vào hướng ngắm; đạn có độ tản riêng theo thông số đứng bắn. Phantom dùng chuỗi giật M4A1-S, Vandal dùng chuỗi AK47 với biên độ giảm 50%; giữ nguyên thời gian hồi tâm của súng tương ứng. Hai súng CS2 giữ nguyên cấu hình. Chuột phải bắn cụm tam giác 3 viên với Classic. Glock chỉ bắn từng viên bằng chuột trái. Có thể tắt **Độ giật & tản đạn** trong Cài đặt để luyện aim cơ bản; lựa chọn được lưu tự động. Không có tư thế ngồi, chạy hoặc nhảy. Chi tiết nguồn và giả định: [WEAPON-SPECS.md](./WEAPON-SPECS.md).

## Mouse lab, Pointer Lock và FOV

- `requestPointerLock({ unadjustedMovement: true })` được ưu tiên để yêu cầu raw input. Nếu promise trả `NotSupportedError`, thử Pointer Lock thường; giao diện hiển thị chế độ đang dùng. Với API cũ không trả promise, raw input được ghi là chưa xác nhận. Khi bị từ chối, có thông báo và nút thử chế độ thường, không tự bắt đầu đếm giờ.
- Esc, mất focus hoặc chuyển tab sẽ dừng buổi tập; cần bấm tiếp tục để khóa lại chuột. Bộ đếm, bắn tự động và nạp đạn chỉ tiến khi đã khóa chuột.
- Hệ số profile: Valorant `0.07` độ/count/sensitivity; CS2 `0.022`. Đây là preset phục vụ chuyển đổi, không cam kết cảm giác trùng khít engine gốc.
- Công thức: `góc (radian) = movement × sensitivity × yaw × calibration × π / 180`. Không nhân theo delta time, DPI hoặc FOV, không thêm acceleration/smoothing trong ứng dụng.
- `eDPI = DPI × sensitivity`; `cm/360 = 360 × 2.54 / (DPI × sensitivity × yaw)` (lý thuyết, trước hiệu chỉnh). Không so sánh eDPI trực tiếp giữa hai game.
- Đổi game/DPI giữ cùng cm/360: `sens_mới = sens_cũ × yaw_cũ × DPI_cũ / (yaw_mới × DPI_mới)`.
- Website không đọc hoặc thay đổi DPI phần cứng. Nhập DPI thực đang đặt trong phần mềm chuột; DPI đã được phản ánh trong movement counts nên không nhân thêm vào góc xoay.
- Hệ số hiệu chỉnh mặc định 1: nếu đo vật lý khác lý thuyết, `hệ số mới = hệ số cũ × cm đo được / cm lý thuyết`.
- FOV nhập là góc ngang tại màn hình 16:9, mặc định Valorant 103°, CS2 106.26°. Camera Three.js dùng FOV dọc: `vFOV = 2 × atan(tan(hFOV / 2) / (16 / 9))`. Khi resize, giữ FOV dọc; hFOV thực thay đổi theo tỉ lệ màn hình. Đổi FOV không đổi sensitivity.

Tham khảo API: [MDN Pointer Lock](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API), [Three.js Raycaster](https://threejs.org/docs/pages/Raycaster.html).

## Lưu cài đặt và tâm ngắm

`localStorage['deadaim-settings']` lưu DPI, sensitivity, FOV, hiệu chỉnh, raw input, profile game, vũ khí, âm thanh, thời lượng, kích thước mục tiêu và cấu hình tâm ngắm. Tâm ngắm có Classic/Compact/Dot, màu, độ dài, khoảng hở, độ dày, chấm giữa và viền đen; cùng một component được dùng cho xem trước và sân tập.

Cài đặt tự khôi phục khi F5 hoặc mở lại cùng địa chỉ web trên cùng trình duyệt. Số hợp lệ được lưu ngay khi nhập; số không hợp lệ được giới hạn hoặc khôi phục khi rời ô. Dữ liệu cũ được bổ sung trường mặc định, dữ liệu JSON hỏng không làm ứng dụng lỗi. Nếu trình duyệt chặn lưu hoặc hết dung lượng, giao diện báo rõ chỉ dùng được trong phiên hiện tại. Xóa dữ liệu trang web sẽ xóa cấu hình/lịch sử; dữ liệu không đồng bộ giữa thiết bị, trình duyệt hoặc localhost/Workers.

Cần máy tính, WebGL 2 và Pointer Lock. Trình duyệt nhúng có thể chặn khóa chuột; mở URL trực tiếp trong Chrome/Edge để luyện tập. Giao diện hỗ trợ màn hình nhỏ, bài tập tối ưu cho chuột.

## Kiểm thử

```sh
npm test
npm run build
```

Kiểm thử tự động bao phủ chuyển đổi sensitivity/DPI/FOV, khôi phục cài đặt, lỗi localStorage, tám model và logic nhịp bắn/băng đạn/nạp đạn. Kiểm thử UI: đổi sensitivity và preset tâm ngắm rồi F5; xác nhận được khôi phục. Pointer Lock, raw input thực và độ chính xác cm/360 cần thử trực tiếp bằng chuột trong trình duyệt hỗ trợ.

## Cloudflare Workers

Ứng dụng dùng **Workers Static Assets**, phục vụ bản Vite trong `dist/`. Không dùng Cloudflare Pages hoặc GitHub Pages, không cần database hay Worker API. `wrangler.jsonc` cấu hình tên `deadaim`, SPA fallback và tên miền `workers.dev`. Các file có hash được cache lâu dài; HTML được kiểm tra lại để cập nhật phiên bản mới.

### Triển khai từ máy tính

```sh
npx wrangler login
npm run deploy
```

Đăng nhập tài khoản Cloudflare của bạn ở trình duyệt chính thức. Lệnh deploy tự chạy toàn bộ test và build trước khi xuất bản. Wrangler in URL thật sau khi deploy thành công. Nếu tài khoản có nhiều account, chọn account đúng hoặc đặt `CLOUDFLARE_ACCOUNT_ID` trong môi trường. Chỉ đổi `name` trong `wrangler.jsonc` nếu muốn tên Worker khác.

```sh
npm run deploy:check  # Test + build + kiểm tra gói deploy, chưa xuất bản
npm run worker:dev    # Chạy thử bằng runtime Cloudflare cục bộ
```

### Tự động từ repository

Workflow `.github/workflows/deploy.yml` kiểm thử/build và triển khai **Cloudflare Workers** khi push lên `main`, hoặc chạy thủ công. Thiết lập secrets của environment `production` (hoặc repository):

- `CLOUDFLARE_API_TOKEN`: token Cloudflare có quyền triển khai Workers vào account mục tiêu.
- `CLOUDFLARE_ACCOUNT_ID`: account ID cần triển khai.

Không đặt token trong `VITE_*`, mã nguồn, `wrangler.jsonc` hay commit `.env`. Nếu dùng Cloudflare Workers Builds thay GitHub Actions: build command `npm run check`, deploy command `npx wrangler deploy`.

Tài liệu: [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/get-started/), [SPA routing](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/).

## Hiệu năng

- Model procedural dưới 1.000 tam giác và 128 KiB vertex buffers/model; chỉ tải một model đang chọn. Gộp mesh tĩnh theo vật liệu còn 6–7 mesh/model (kể cả muzzle flash).
- Cả phòng tập và súng thường khoảng 13–14 draw calls; khi bắn có thêm hiệu ứng. Không dùng texture súng lớn, shadow map hoặc post-processing.
- Raycaster tạo tia ở tâm camera; phép va chạm dùng giao tia–hình cầu chính xác, chỉ xét 1–3 mục tiêu và tái sử dụng bộ nhớ.
- Backbuffer giới hạn 2.073.600 pixel, DPR tối đa 1.5. HUD và tâm ngắm vẫn sắc nét bằng CSS ở độ phân giải màn hình.
- Sân tập ngừng vòng RAF khi chưa khóa chuột/tạm dừng. Model xem trước chỉ render khi đổi model, resize hoặc kéo; tái sử dụng WebGL context khi đổi súng.
- Hủy geometry, material, texture, renderer, WebGL context, audio, RAF, ResizeObserver và các listener khi rời bài tập; giới hạn lịch sử 100 phiên.

Xem [PERFORMANCE.md](./PERFORMANCE.md) để biết kết quả, điều kiện và giới hạn phép đo. Không thể khẳng định mọi GPU đều không tụt FPS hoặc không crash chỉ từ một máy thử; trình duyệt không cung cấp phép đo VRAM tổng đáng tin cậy.

## Cấu trúc

- `src/main.jsx`: khởi động React; `src/App.jsx`: điều hướng và trạng thái ứng dụng.
- `src/pages/`: các trang Sân tập, Thành tích và Cài đặt.
- `src/style.css`, `src/training.css`: giao diện chung và các thành phần luyện tập; dùng class như `btn-primary`, `nav-link`, `hero-title`.
- `src/game/`: cấu hình, công thức chuột/FOV, model procedural, engine Three.js, tối ưu tài nguyên và lưu dữ liệu.
- `src/components/`: sân tập, chọn súng, mouse lab, chỉnh tâm ngắm và xử lý lỗi.
- `tests/`: kiểm thử logic và ngân sách model/render.
- `public/_headers`, `wrangler.jsonc`: cấu hình phát hành Workers.

Phông chữ tải từ Google Fonts, có phông hệ thống dự phòng. Không liên kết với Riot Games hoặc Valve.
