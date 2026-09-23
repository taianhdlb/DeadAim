# DeadAim — kiểm tra hiệu năng và bản phát hành

Ngày kiểm tra: 2026-09-17. Môi trường: Windows, Node 24, Three.js 0.186, trình duyệt nhúng Codex. Đây là kết quả trên máy thử, không phải bảo đảm FPS/RAM/VRAM cho mọi phần cứng.

## Mô hình và ngân sách tài nguyên

Mesh tự dựng; không có file GLB/FBX lớn hoặc texture súng. Chỉ giữ model đang được chọn. Số mesh bao gồm muzzle flash (ẩn khi không bắn).

| Model | Mesh trước | Mesh sau | Tam giác | Buffer geometry sau |
| --- | ---: | ---: | ---: | ---: |
| Glock | 23 | 6 | 330 | 30 KiB |
| Desert Eagle | 22 | 6 | 318 | 29 KiB |
| M4A1-S | 48 | 6 | 838 | 78 KiB |
| AK47 | 38 | 7 | 910 | 84 KiB |
| Classic | 25 | 6 | 354 | 32 KiB |
| Sheriff | 25 | 6 | 606 | 56 KiB |
| Phantom | 47 | 6 | 826 | 77 KiB |
| Vandal | 46 | 6 | 762 | 71 KiB |

Buffer là tổng byte của typed arrays geometry, **không phải toàn bộ bộ nhớ JS hay VRAM**. Gộp mesh dùng vertex không đánh chỉ số nên tăng buffer một chút, đổi lại giảm mạnh số lệnh vẽ. Kiểm thử tự động chặn model vượt 8 mesh, 1.000 tam giác hoặc 128 KiB thuộc tính vertex.

## So sánh cảnh trước/sau tối ưu

Phép đo đầu: phòng tập Precision, 3 mục tiêu, súng góc nhìn thứ nhất, cùng cửa sổ trình duyệt nhỏ. Sau tối ưu ghi nhận backbuffer 461 × 372 pixel. Mỗi mẫu ban đầu có 15 khung làm nóng + 75 khung đo; số sau bên dưới dùng vòng đầu sau tối ưu.

| Súng | Draw calls trước → sau | Geometry trước → sau | CPU render p95 trước → sau | FPS trước → sau |
| --- | --- | --- | --- | --- |
| Glock | 50 → 13 | 48 → 11 | 7.60 → 4.00 ms | 139.6 → 141.2 |
| Desert Eagle | 48 → 13 | 46 → 11 | 1.80 → 1.00 ms | 142.6 → 142.4 |
| M4A1-S | 76 → 13 | 74 → 11 | 3.40 → 0.80 ms | 142.5 → 142.6 |
| AK47 | 66 → 14 | 64 → 12 | 3.00 → 0.90 ms | 142.1 → 142.4 |

FPS gần giới hạn nhịp của trình duyệt nên lợi ích chính là giảm chi phí gửi lệnh và tăng khoảng trống xử lý, không phải tăng FPS vô hạn. Các phép đo ngắn có nhiễu: vòng sau từng ghi nhận một mẫu Desert Eagle 54.9 FPS và Phantom 130.2 FPS. Không giấu hoặc coi những mẫu này là bằng chứng máy nào cũng ổn định. Bản công cụ cuối kéo dài mỗi mẫu lên 45 khung làm nóng + 240 khung đo.

## Va chạm, vòng lặp và vòng đời

### Xác minh dài hơn trên bản phát hành Workers

Chạy bản production qua Wrangler local runtime tại cổng 8787, backbuffer 461 × 372, **16 lượt × (45 khung làm nóng + 240 khung đo)**:

- FPS trung bình từng lượt: **141.3–142.5**.
- Frame p95: **7.4–8.5 ms**; CPU gửi lệnh render p95: **0.70–2.30 ms**.
- Draw calls: **13**, hoặc **14** với AK47; tài nguyên đang dùng: **11–12 geometry / 2 texture**.
- Sau hủy: **0 geometry / 1 texture nội bộ** ở cả 16 lượt, không tăng dần.
- Quan sát thêm 12 nhịp RAF khi nghỉ mỗi lượt: **0 frame dựng thêm**, xác nhận vòng dựng hình đã dừng.
- Không gặp crash tab trong lượt này và không lặp lại mẫu 54.9 FPS của phép đo ngắn. Chưa xác định chắc chắn nguyên nhân mẫu tụt ngắn trước đó; không suy rộng kết quả này thành bảo đảm cho mọi phần cứng.

- Raycaster tạo tia; kiểm tra giao tia với 1–3 hình cầu bằng toán học, không duyệt tam giác súng/phòng. Tái sử dụng Sphere, Vector3 và kết quả hit. Microbenchmark Node sau làm nóng: 100.000 lượt xét 3 mục tiêu trong khoảng 17.91 ms (không đại diện trực tiếp cho thời gian GPU/trình duyệt).
- Phòng và các chi tiết súng tĩnh được gộp theo vật liệu. Muzzle flash vẫn tách riêng để bật/tắt khi bắn.
- Không shadow map, không post-processing. Backbuffer tối đa 2.073.600 pixel, DPR tối đa 1.5; tâm ngắm/HUD bằng CSS không giảm độ nét.
- Sân tập chỉ chạy RAF liên tục khi Pointer Lock đang hoạt động. Paused/hidden không tiếp tục tính điểm, bắn hoặc nạp đạn. Resize được phép dựng lại một khung hình.
- Model preview dùng một renderer/context xuyên suốt việc đổi súng/profile, render theo nhu cầu. Khi vào sân tập, preview được tháo để không giữ thêm context.
- Cleanup gỡ listener, ResizeObserver, RAF, audio và giải phóng geometry/material/texture/renderer/context. Model preview cũ được dispose khi thay model.
- 16 lượt tạo/hủy đầu tiên: trước hủy 11–12 geometry, 2 texture; sau hủy luôn 0 geometry, 1 texture trên bộ đếm renderer. Không có tăng dần qua các lượt. Texture còn lại là loại tài nguyên nội bộ có thể được Three.js giữ trong bộ đếm; context được yêu cầu giải phóng. Điều này không đo được lượng RAM/VRAM tổng hoặc thời điểm driver thu hồi vật lý.

Tham khảo: [Three.js cleanup](https://threejs.org/manual/en/cleanup.html), [tài nguyên nội bộ sau dispose](https://threejs.org/manual/en/how-to-dispose-of-objects.html), [gộp geometry](https://threejs.org/manual/en/optimize-lots-of-objects.html).

## Kiểm tra phát hành

- 8 nhóm kiểm thử Node đạt: công thức chuột/FOV, khôi phục cấu hình, mesh budget, pixel budget, hit/miss/nearest target, dispose, băng đạn/nhịp bắn/nạp đạn và lỗi lưu dữ liệu.
- Sensitivity và preset Dot đã được kiểm tra giữ nguyên sau F5 trên giao diện.
- Đổi game chuyển đúng tên/model vũ khí và giữ cm/360°.
- `npm run deploy:check` đạt (test + build + Wrangler dry-run).
- Runtime Cloudflare cục bộ: trang chính 200, JavaScript 200, đường dẫn SPA 200; HTML `no-cache`, asset có hash `immutable`.
- Tài khoản Cloudflare trên máy chưa đăng nhập tại thời điểm kiểm tra. Chưa có deployment công khai.

## Giới hạn phép đo

Các số liệu trên được ghi nhận bằng công cụ chẩn đoán trước khi gỡ công cụ khỏi giao diện sản phẩm. Phép đo gồm 16 lượt (8 model × 2 vòng), mỗi lượt 45 khung làm nóng + 240 khung đo, sau đó kiểm tra 12 nhịp RAF lúc nghỉ trước khi dispose.

Đo dựng hình ở canvas chẩn đoán, không phải benchmark gameplay toàn màn hình. CPU render là thời gian gửi lệnh từ JS, không phải GPU timing. Chưa đo trực tiếp tổng RAM/VRAM, chưa chạy soak test nhiều giờ hoặc trên các GPU khác nhau. Trình duyệt nhúng chặn Pointer Lock nên cần xác minh raw input, bắn thật bằng chuột, độ nhạy vật lý và chơi toàn màn hình trong Chrome/Edge độc lập.
