# Thông số vũ khí trong DeadAim

Nguồn cấu hình: hai file do người dùng cung cấp, `thong_so_sung_valorant_cs2.txt` và `thong_so_sung_valorant_cs2_detail.txt`. Chưa xác minh tuyên bố nguồn engine trong file. Đây là preset luyện tập theo tài liệu cung cấp, không cam kết trùng cơ chế game gốc.

Chỉ dùng tư thế đứng. Bảng tọa độ của file chi tiết được ưu tiên hơn phần mô tả định tính hoặc chiều kéo chuột mâu thuẫn trong file. Tọa độ là độ lệch tích lũy so với hướng ngắm người chơi, không cộng toàn bộ tọa độ mỗi viên vào viên trước.

**Thay đổi theo yêu cầu mới nhất:** Phantom dùng chuỗi giật của M4A1-S với biên độ dọc/ngang giảm 50%; Vandal dùng chuỗi của AK47 với biên độ giảm 50%, bao gồm phản hồi camera. Thời gian hồi tâm giữ ở 0,32 s và 0,42 s tương ứng. Không thay đổi cấu hình hai súng CS2. Độ tản đạn, băng đạn, nhịp bắn và model vẫn theo từng súng. Các mô tả RNG của Phantom/Vandal bên dưới chỉ ghi lại tài liệu ban đầu, không còn áp dụng trong bản hiện tại.

| Súng | Tản đạn đứng | Hồi tâm hoàn toàn |
| --- | --- | --- |
| Classic | 0,40° | 0,24 s |
| Sheriff | 0,25° | 0,375 s |
| Phantom | 0,20° | 0,35 s |
| Vandal | 0,25° | 0,375 s |
| Glock | 7,60 đơn vị nội bộ | 0,22 s |
| Desert Eagle | 6,20 đơn vị nội bộ | 0,81 s |
| M4A1-S | 5,40 đơn vị nội bộ | 0,32 s |
| AK47 | 7,01 đơn vị nội bộ | 0,42 s |

## Quy ước và phần phải mô phỏng

- Valorant: tọa độ sử dụng độ. CS2: tạm quy đổi 1 đơn vị Punch Angle thành 1 độ, và 1 đơn vị spread thành 0,001 radian; file không cung cấp công thức chuyển đổi. Hai đại lượng này không được dùng chung đơn vị.
- Giữ nguyên tọa độ được liệt kê; sau khi hết bảng, CS2 giữ điểm cuối. Classic/Sheriff giữ độ cao cuối và lấy X ngẫu nhiên trong biên độ cuối. Đây là cách bổ sung cho những viên không được mô tả.
- Phantom: từ viên 10 chọn X trong ±[0,25; 0,45]°, Y trong [1,30; 1,40]°, đổi bên sau 4–6 viên. Vandal: từ viên 7, X trong ±[0,40; 0,48]°, Y trong [1,38; 1,52]°; chu kỳ đổi bên 4–6 viên là giả định vì file chưa cho thời gian. Những đoạn trước dùng bảng tọa độ được cung cấp.
- Hồi tâm tuyến tính theo thời gian buổi tập. Súng tự động giữ độ giật trong lúc giữ cò và còn khả năng bắn; chỉ hồi khi nhả cò hoặc đang nạp, tránh tự triệt tiêu giật giữa các viên. Đủ thời gian hồi sẽ đặt lại chuỗi từ viên đầu; tạm dừng đóng băng cả hồi tâm. Hướng ngắm do chuột điều khiển độc lập, không bị kéo về một vị trí cố định trong thế giới khi hồi tâm.
- Tọa độ được áp dụng trước khi tính đường đạn; phản hồi camera sau phát bắn dùng điểm kế tiếp của bảng. Hoạt ảnh súng tách khỏi độ tản đạn.
- Tản đạn lấy mẫu đều trong đĩa góc quanh hướng bắn. Deagle bắn nối tiếp dùng inaccuracy 48,2 từ file bổ sung. Chưa có đường cong tăng spread cho súng khác nên chỉ dùng spread gốc. Chuỗi giật CS2 cố định vẫn có tản đạn ngẫu nhiên.
- Classic: ba tia đồng thời tại (0; +0,15), (−0,18; −0,10), (+0,18; −0,10) độ cộng spread; tiêu thụ tối đa số đạn còn lại. Glock chỉ bắn đơn theo yêu cầu người dùng; không triển khai burst.
- Thời gian chờ sau Classic burst 0,45 s là preset của trainer; tài liệu không nêu. Nhịp bắn đơn/tự động, dung lượng băng và thời gian nạp vẫn dùng preset hiện có.
- Tắt độ giật/tản đạn không tắt chế độ bắn phụ; Classic vẫn bắn cụm tam giác. Tracking không bắn và không bị tác động bởi độ giật.
- Hai chế độ đạn: `auto` tự bắt đầu nạp khi hết băng, `infinite` không giảm đạn và không nạp. Cả hai vẫn áp dụng nhịp bắn và độ giật; Glock vẫn chỉ bắn đơn. Phím R không có chức năng.

Các tham số và bảng tọa độ nằm trong `src/game/ballistics.js`. Không thêm mesh hay texture cho cơ chế này; tối đa ba tia cho một lần Classic burst, chỉ xét các mục tiêu hiện có.


