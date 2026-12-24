# Mom’s Coming Home — Chore Overdrive

Game hành động 3D phong cách anime/comic: dọn nhà trước khi mẹ về. Bản Massive Overhaul giữ căn hộ, nhân vật, mèo và ba tuyệt chiêu gốc, mở rộng vòng chơi thành roguelite.

## Chế độ chơi

- **Tuần Lễ Sinh Tồn:** lịch 7 ngày theo nhánh; dọn nhà, Tổng Vệ Sinh, Chợ Bà Tám, Chuyện Xóm, Ngủ Trưa; boss giữa tuần và Mẹ về vào Chủ Nhật. Thắng tuần để mở độ khó mới; chơi tiếp với đồ nghề đã tích lũy.
- **3 Phút Huyền Thoại:** chế độ Classic, giữ mục tiêu dọn nhà gốc.
- **Thử Thách Hôm Nay:** seed theo ngày, không áp dụng perk vĩnh viễn.
- 4 nhân vật dùng chung rig/thân với biến thể màu sắc và tỷ lệ; 6 dụng cụ; 36 Bản Năng, 6 combo Bản Năng, 17 Gia Bảo, 14 Chuyện Xóm, 11 biến thể ngày, 22 thành tựu và 9 mức độ khó.
- Boss Mẹ ba giai đoạn: dọn dẹp, hạ quái và phản dép để làm Mẹ nguôi giận. Vạn Dép và Tổng Vệ Sinh Vũ Trụ dùng lượt tuyệt kỹ từ boss giữa tuần.

## Chạy

Mở `play/index.html` trực tiếp trong Chrome/Edge hỗ trợ WebGL 2 (bản HTML tự chứa đã build từ source).

```sh
npm ci
npm run dev
npm run build
```

Bản build xuất ra `dist/index.html`. WASD di chuyển, J quét, Space lướt, 1/2/3 chọn Ultimate, R tung, 4/5 tuyệt kỹ đặc biệt, Enter bỏ qua cinematic, Esc tạm dừng. Xem mục Cách chơi trong game để biết các phím và điều kiện bổ sung.

## Ghi chú kiểm tra

Bản source Massive Overhaul đã qua build Vite và TypeScript. Kiểm logic 500 lịch tuần có đường đi hợp lệ; chưa chứng nhận đầy đủ combat/FPS trên máy thật. Save cũ được nhập xu, perk tương thích, chảo và ngày chơi tốt nhất; lịch sử Daily cũ không được nhập.
