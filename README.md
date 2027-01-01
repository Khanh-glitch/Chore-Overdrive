# MOM’S COMING HOME — Full V8 test release

`play/index.html` is the verified Full V8 release payload extracted byte-for-byte from the signed Android release APK. SHA-256: `9c107b46d77ffe05d90d6916187f53d916c11798b2e6ab709bce737a0c80c7fd`. The Vercel build checks this hash and serves it at `/`. This preserves the full gameplay, English/Vietnamese voices, music/SFX, and release UI without rebuilding from the older RC13 source. The existing editable RC13 source and its test/build commands are retained below; they are not the source of the V8 deployment.

**Access note:** Full V8 is a paid game release. The Vercel project must use deployment protection for private testing; the `noindex` header is not access control. Protect the repository before sharing the Full test link.

# Mẹ Sắp Về • Chore Overdrive Fusion

Chơi ngay: mở **play/index.html** trong Chrome hoặc Edge có WebGL 2. File tự chứa toàn bộ game, không cần tải asset từ mạng và không cần mở terminal. Có thể mở file HTML lẻ đi cùng gói nếu không muốn giải nén source.

## Chọn đường chơi

- **Tuần Lễ Sinh Tồn:** bản chính, bảy ngày có nhánh rẽ. Ghé chợ, gặp hàng xóm, nghỉ, đánh trùm giữa tuần và đối mặt Mẹ vào Chủ Nhật. Chọn phòng trên lịch: không chỉ đổi màu, từng phòng có nội thất, đường đi và điểm sinh đồ riêng. Ngày đầu và sân cuối giữ phòng khách.
- **3 Phút Huyền Thoại:** mở một ván Classic nhanh.
- **Thử Thách Hôm Nay:** mọi người cùng seed, trang bị khởi đầu và pool Bản Năng. Không cộng perk, nón hoặc tiến hóa Fusion vào chỉ số Daily.
- **Tháp Chung Cư:** một chế độ leo tầng riêng từ ZIP3, không thay lịch Tuần. Chọn cửa theo phòng × biến thể × phần thưởng; có trùm tháp, giấy quảng cáo và thử thách riêng. Ở menu, kết quả hoặc tạm dừng, chọn **← Menu Fusion** để về. Tuần và Tháp chung ví vĩnh viễn và nón; xu nhặt trong một lượt và đồ đã chọn của lượt đó không phải ví vĩnh viễn.

## Sau khi vào nhà

WASD/mũi tên để đi, J quét hoặc rửa chén cạnh bồn, Space/K/Shift lướt. Thử **C** sát robot hút bụi để cưỡi hoặc cạnh sofa phòng khách để bật cao. Nhảy về dưới quạt để bám và tạo sóng dọn phía dưới; C để buông. Ở phòng ngủ, tiệm net hoặc nhà kho, để ý mạng nhện trên cao: nhảy và quét trúng để nhận thưởng phụ. Trên tay cầm, LB nhảy. Xem **Cách chơi** để xem toàn bộ điều khiển.

**Độ Cháy** thưởng đổi loại thao tác; spam cùng đòn lên hạng chậm. **Fever** thưởng thao tác trúng phách phối hợp nhiều động tác: khi nhạc gameplay đang chạy, trúng ít nhất ba phách bằng ít nhất hai cách; năm giây Fever tăng 20% XP. Lệnh của Mẹ có dấu sàn/vị trí radar: đứng ở đó một lúc mới được tính. Việc phụ và trò trên cao không khóa đường đi khi bỏ lỡ.

1/2/3 chọn Ultimate, R sử dụng khi đủ Nộ. M chuyển giữa nhóm chat gia đình và radar (điện thoại có nút chuyển). 4/5 dùng Tuyệt Kỹ đặc biệt khi còn vé. Enter bỏ qua phần giới thiệu, Esc tạm dừng. Âm lượng và giảm hiệu ứng giữ trong Cài đặt. Game nhắm tới phong cách Việt; bản này không phải gói ngôn ngữ en-US đã địa phương hóa.

## Cho người phát triển

Node 22.12+ (đã kiểm trên Node 24). Từ thư mục có package.json:

    npm ci
    npm run typecheck
    npm test
    npm run build
    npm run dev

Build sinh dist/index.html. Bộ test bao gồm 500 lịch tuần, dữ liệu Daily lấy từ b0a1e7f, pool, ngưỡng tiến hóa, ví/nón và checkpoint qua hai trạng thái lưu cũ/mới. Không cần WebGL để chạy logic test. Cần WebGL 2 để chơi/kiểm hình thực.

- src/game, src/ui: game chính và màn chơi theo nhánh; src/fusion: các bộ nối, mục tiêu theo tọa độ, robot, mạng nhện, nhịp, tiến hóa
- src/tower: chế độ Tháp; src/main.tsx chỉ nạp **một** ứng dụng theo chế độ, có chuyển cảnh qua reload. Không có hai game loop/canvas cùng chạy.
- docs/RC12.md: lựa chọn giao diện theo đối chứng trực tiếp, dữ liệu giữ nguyên; docs/RC11.md lưu lịch sử bản trước.
- docs/FUSION.md: đối chiếu nguồn, chức năng, phạm vi và lưu ý save
- scripts: test tái lập, không đọc/ghi dữ liệu người chơi

Đây là bản build độc lập để đánh giá, không phải một lần phát hành lên main, Vercel hay itch.
