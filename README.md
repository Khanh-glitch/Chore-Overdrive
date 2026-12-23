# Chore Overdrive

Game hành động dọn nhà 3D: dọn căn hộ trước khi mẹ về. Bản hợp nhất giữ Chủ Nhật Vô Tận, Classic và Daily, bổ sung Việc Mẹ giao, cuộc gọi tương tác và hai tuyệt chiêu đặc biệt.

## Chơi ngay

Tải [play/index.html](play/index.html), rồi mở bằng Chrome hoặc Edge có WebGL 2. Chơi offline, không cần máy chủ hay tài khoản.

- **WASD** di chuyển, **J** quét, **K** lau, **Space** hoặc **Shift** lướt né.
- **1** Hút Bụi, **2** Đại Hồng Thủy, **3** Rửa Bát: dùng nộ thường.
- **4** Tổng Vệ Sinh Vũ Trụ hoặc **5** Vạn Dép: hạ trùm để nhận một lượt đặc biệt dùng chung.
- **N/M** trả lời SMS; khi Mẹ gọi, chọn **1/2/3** hoặc bấm đáp án.
- **E** tương tác, **Esc** tạm dừng và **Enter** bỏ qua đoạn phim khi có thể.

## Sửa và build

Dùng Node.js 22.12+ (hoặc 24) và npm.

```sh
npm ci
npm run dev
npm run build
```

Vite tạo bản tự chứa tại `dist/index.html`. `play/index.html` là bản offline đã kiểm, phát hành cùng mã nguồn.
