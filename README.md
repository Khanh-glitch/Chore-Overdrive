# Mom’s Coming Home — Funny Original Fusion

Nền: anime-action-game-design (1).zip, demo gốc. Không thay map, nhân vật, mẹ, mèo, cơ chế rác bay vào thùng, UI comic hay ba tuyệt chiêu 1–3. Các file hình học phòng, mẹ, mèo, rác, story, ult gốc và CSS được giữ nguyên. Hai shader gốc được sửa lỗi biên dịch vertex. Các phần mới sử dụng cùng renderer và ngôn ngữ đồ họa demo.

- Chế độ Classic giữ thời gian và mục tiêu demo gốc; có thêm Mẹ gọi và các sự kiện bổ sung.
- Endless và Daily: tiến trình ngày, ba lần Mẹ đếm, kiểm tra nhà, shop, xu, nâng cấp, boss/quái bổ sung. Daily không dùng perk vĩnh viễn.
- Chảo chống dính, Sầu Riêng Phi Thiên, bánh mì, thẻ đổi bài, bó hoa.
- Mẹ gọi: 3 lựa chọn, giới hạn 7 giây; Việc Mẹ Giao ngoài Classic.
- 7 sự kiện phụ: có giao hàng, blackout, karaoke.
- 4/5: Vạn Dép và Tổng Vệ Sinh Vũ Trụ; chung một lượt đặc biệt nhận khi hạ boss bụi. Các phím gốc vẫn giữ nguyên, chọn 1/2/3 rồi R để tung; Enter bỏ qua cinematic.
- Giữ nguyên cảnh mẹ về của demo, không thay bằng những đoạn kết của phiên bản anime. Một số hệ thống donor không tương thích được điều chỉnh cho phù hợp demo (không có thanh HP người chơi).

## Chạy
Mở `dist/index.html` bằng trình duyệt Chrome/Edge hỗ trợ WebGL 2; file độc lập.
Hoặc `npm ci`, `npm run dev`; `npm run build` tạo bản HTML tự chứa.
Không cần node_modules trong ZIP. Lưu riêng, chưa push hay deploy.

## Hotfix 24/12
- Đầy Nộ: giữ HUD, âm thanh và hiệu ứng báo đầy; bỏ lớp aura xanh đen bất thường.
- Vũ Trụ: hai tay giữ chổi gốc; cú quét đi xuyên căn hộ, đẩy rác bay vào thùng; phục hồi vật phẩm đang trang bị.
- Hồng Thủy: camera lướt rõ người chơi, giảm che khuất bởi bọt và mở mái tạm trong cinematic, phục hồi ngay khi kết thúc/bỏ qua.
