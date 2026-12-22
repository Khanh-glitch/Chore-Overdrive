# Chore Overdrive

Prototype dọn nhà 3D trong ba phút. Đây là bản đã sửa Sóng Thần: sóng quét qua bàn ăn và bếp đến tường bên kia, cuốn vết bẩn rồi rút sạch trước khi trả điều khiển.

## Chơi ngay
Tải [play/index.html](play/index.html) về và mở bằng Chrome hoặc Edge. File chứa toàn bộ tài nguyên cần để chạy offline.

- **WASD** di chuyển, **J** hoặc chuột trái để dọn, **Space** để lướt.
- Dọn để tích Nộ. Chọn Sóng Thần bằng **2**, rồi bấm **F** khi đầy Nộ.
- **Q** đổi tuyệt chiêu.

## Sửa và build
Dùng Node.js 22.12+ (hoặc Node.js 24) và npm.

```sh
npm ci
npm run dev
npm run build
```

Vite xuất bản một file độc lập tại `dist/index.html`. Bản đã kiểm tại `play/index.html` có thể chạy trực tiếp; không cần server hay tài khoản.
