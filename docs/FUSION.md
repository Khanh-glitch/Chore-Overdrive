# Nhật ký tích hợp • Fusion

Nền chính là tree b0a1e7f của Mom’s Coming Home. Ba nguồn hiến tặng lần lượt là A: expand-gameplay-and-uiux.zip, B: expand-gameplay-and-uiux (1).zip, C: expand-gameplay-and-uiux (2).zip. Đây là một build độc lập. Không cộng dồn ba bản HTML, không thay bằng ba menu trỏ ra mạng.

| Phạm vi | Phần giữ và phần kết hợp | Cách nhận ra |
|---|---|---|
| Trang đầu | Cấu trúc chế độ của Main, chữ tựa comic ba dòng A, cửa vào Tháp từ C | Tuần là hướng chính; có Classic, Daily và Tháp. Quay lại được |
| Lên đồ | Bốn nhân vật + sáu dụng cụ theo hệ thống mua/mở của Main, ba thanh chỉ số, năm nón 3D của C ngoài tóc mặc định | Chỉ số được tính từ chính dụng cụ. Đổi nón ở sổ rồi vào trận thấy nón thật |
| Heo đất | Tranh heo và giấy ô li của B, tab tu luyện/kệ đồ theo C, giá/perk của từng hệ | Ví vĩnh viễn, nón cùng dùng ở Tháp/Main. Không trừ tiền lần hai khi chọn lại nón đã sở hữu |
| Thành tựu | 22 chứng nhận Main + 3 việc mới trong game chính; nhiệm vụ xoay vòng của C chỉ ở Tháp | Đu quạt, làm hai lời nhờ, lên hạng S bằng nhiều động tác; nhận được thưởng |
| Sổ | 36 Bản Năng, 6 combo và 17 Gia Bảo Main giữ ID; thêm sơ đồ 8 tiến hóa lấy ý tưởng từ A, dùng cặp nguyên liệu vốn có | Kích hoạt bằng cách nâng cả hai tới cấp 2 (nếu trần 1 thì cấp 1), không nhồi thêm lựa chọn vào pool. Daily tắt lớp này |
| Lịch/đường rẽ | Giữ nguyên các nhánh, seed và phần thưởng Main; huy hiệu màu, loại phòng và mô tả lấy theo C | Phòng ngủ, tiệm net, tiệc nhậu, kho và Tết có layout thật khi vào trận; T2 và Mẹ về dùng phòng khách |
| Trong phòng | Nền, bếp, collider, radar và điểm đặt chén theo layout C; sáu bảng ánh sáng B trộn vào môi trường | Khu trống, vật cản, họa tiết sàn và loại rác thay theo phòng. Ánh sáng không thay hình học |
| Trò môi trường | Robot có thể lái, nhảy bật bên sofa, quạt có sóng dọn và hồi 14 giây; shader nhện trên cao của B | C để bật/cưỡi/buông, J lúc nhảy dọn mạng nhện; phần phụ không làm kẹt điều kiện xong ngày |
| Nhịp trận | Hạng Độ Cháy A thưởng phối hợp, Fever B bắt từ clock của nhạc gốc; lệnh mẹ A, việc phụ B và lời thoại gia đình C | Lời nhờ có tọa độ và thời gian giữ, việc phụ có tiến độ và trả thưởng; Fever tăng XP chứ không mở track âm thanh mới |
| Nhịp UI | Giữ HP/XP/level/đồng hồ của Main; biểu tượng nồi, radar có ngữ cảnh trên cao, một khe ưu tiên tin nhắn/mục tiêu/hạng | Không để cả ba bảng đồng thời. Thông báo của Main và cuộc gọi/boss được ưu tiên hơn |
| Vé thưởng/Chợ | Vé số từ B bọc pool thật Main (độ hiếm, cấp, nguyên tố, combo và reroll). Quầy, chân dung Cô Sáu và thao tác mặc cả/nhập hàng của B | Bớt 15% một lần; nhập lại lần lượt 8 và 14 xu, tối đa 2 lần mỗi phiên chợ. Tờ rơi C chỉ dành cho Tháp |
| Tạm dừng/nhật ký/kết quả | Bảng toilet B dùng Resume của Main; lịch đóng dấu A kèm số liệu Main, bảng Mẹ so các lần chơi cùng chế độ & Heat | Ngày chợ/nghỉ/sự kiện không nói dối là đã dọn 100%. Lần chơi đầu không bịa điểm kỷ lục |
| Boss và Tháp | Giữ 4 boss giữa tuần và Mẹ cuối Tuần của Main. Trùm robot, gián chúa, đống đồ giặt theo tầng, ba cửa, biến thể, sạp và tờ rơi từ C | Vào Tháp bằng nút riêng. Không thay boss cuối Tuần hay biến toàn bộ bản đồ Tuần thành cầu thang |

Điều cố ý không gộp: không thêm vòng đời game thứ hai vào Main, không cộng ba bộ đồng hồ chuẩn bị hết giờ, không dùng cả ba HUD cùng lúc, không nhập lại đồ đã có bằng ID khác, không đổi nhạc nền. Một số tính năng cũ chỉ có ở chế độ nơi chúng có luật thích hợp, không xuất hiện ở mọi trận. Đây không phải port 1:1 từng file của ba ZIP. Không có tuyên bố FPS phần cứng hoặc duyệt thẩm mỹ chỉ vì TypeScript/build xanh.

**Ví, tiến độ và quyền riêng tư.** Save mới là mch-fusion-v1. Chỉ khi chưa có save Fusion tại **cùng origin**, đọc dữ liệu tương thích từ mch-overdrive-v3. Không ghi ngược hoặc xóa khóa gốc; file HTML ở đường dẫn/origin khác có thể không đọc được save cũ do chính sách trình duyệt. Tower lưu phần riêng trong trường tower, ví và nón ở root. Lần ghi chỉ cập nhật các thay đổi so với baseline: bảo toàn cập nhật của tab khác khi các lượt ghi diễn ra lần lượt. Dữ liệu vẫn là localStorage, không phải dịch vụ đồng bộ nhiều thiết bị hay giao dịch nguyên tử cho hai thao tác thật sự đồng thời. Khi cần chọn giữa hai tiến độ khác nhánh của cùng một lượt Tuần, nên giữ một tab chơi chính.

**So với Daily Main.** Bốn snapshot ngày cố định kiểm lại roster/weapon, toàn bộ map, vật phẩm khởi đầu, HP, một lượt draft và shop stock. Đây là tương thích lịch và pool, không phải tuyên bố rằng cả replay vật lý/điểm trên Fusion sẽ giống bản Main: Fusion có phòng và tương tác mới. Nguồn hình, tiếng nhân vật, nhạc gameplay đều lấy từ dự án gốc/ba ZIP của bạn; không tải bản nhạc hay asset ngoài để ghép.

**Chi tiết không nên hiểu nhầm.**
- Mục RC8 ở cuối tài liệu ghi các cơ chế đã bổ sung sau khi đánh giá lại bản RC7, cùng các điều chỉnh để dùng chung luật Main.
- A có chu kỳ ngày, bảng giá, tính điểm và tiết tấu nhạc riêng. Fusion giữ clock, ví và Tuần có nhánh của Main thay vì chạy cả hai hệ đồng thời. Hạng phong cách trong Fusion mang lại Nộ/vinh danh; không nhân toàn bộ thành tích Main lên theo thang điểm A.
- Ảnh chụp ở các trạng thái hiếm có thể được QA đặt trạng thái qua điểm vào #qa để so đúng cùng một màn. Điều đó khác chơi tay tự nhiên từ đầu tới cuối cả nội dung.

## RC8 — lần sửa sau phản hồi trực tiếp về độ tụt chất lượng của RC7

- RC7 vẫn được lưu riêng, không ghi đè. RC8 thay cách trình bày dựa trên hình thực A/B/C: wordmark cỡ lớn, 4 CTA ngang, đầu ngày có biển tên theo thời gian mô phỏng; HUD dùng hình vẽ gốc A của đường mẹ về, nồi áp suất, mẹ chấm điểm và hạng Độ Cháy, giấy ghi nhớ và radar rõ. Không đặt black bar thường trực. Thay giao diện chợ bằng tranh nguyên cảnh và chân dung Cô Sáu ở đúng tỷ lệ B; giữ nguyên toàn bộ ô hàng thực. Sổ cá nhân có hình heo lớn, kỹ năng/trang bị giữ giá/điều kiện gốc. Phiếu ngày dạng lịch xé; kết quả dạng hai bảng, mốc nhân vật hàng xóm hư cấu có ghi nhãn và lịch sử thực. Tạm dừng chuyển thành câu đùa toilet và hiển thị việc đang làm, không thay nút lưu/thoát.
- Robot thực sự bị đánh và lướt va chạm, nổi chữ BENG/BOONG/BA BĂNG từ va chạm; robot thu dọn khi lăn. B tư thế nhảy/đu/cưỡi được lấy từ source và chuyển vào chính rig Main mà không đổi pha đánh thường. Có chổi khi bay, nện lúc rơi và đáp dọn bụi thật; va chân lúc tiếp đất có thể đạp một cục bụi nhỏ. Fan giữ tay ở cao độ model và có quán tính khi buông. 
- Rank cộng điểm từ món thực sự dọn theo hạng và thưởng xu lần đầu lên cấp; tăng Nộ theo hạng ngoài Daily. Fever vẫn dùng clock nhạc nền Main; giữ thưởng XP, thêm fanfare/nhịp vòng/aura. Không thêm nhạc hay runtime thứ hai. 
- Các lời Mẹ dặn có cột sáng, nhãn đích và tiến độ đứng giữ; phải ở mặt sàn, không đang vung chổi/lướt. Mưa ngoài ban công trong lời dặn rút đồ; thùng hàng thật ở điểm nhận; hết giờ trừ hạng và một chiếc dép có dấu cảnh báo, có thể né. Một con gián đang bay có thể chắn màn hình một lần/ngày trong chế độ thường, cần bấm 5 lần hoặc quá 4,6 giây rồi chính nó quay lại sân, không thêm quái giả. 
- Tổng pool giấy nhớ 22 biến thể, gồm đa số nhóm B và các nhóm Main/A thích hợp. Mạng nhện chỉ chọn khi phòng thật có nhện; sofa chỉ chọn phòng khách; đón sớm chỉ khi có Tuần. Số lượng/nhịp thưởng có điều chỉnh để hợp lịch Main, không phải replay y chang bản B; không giữ nguyên từng tình huống/hazard hay mọi hệ kinh tế riêng của 3 bản. Daily giữ roster/pool/seed/bản năng và 5 việc phụ ban đầu, không cộng thưởng rank/hậu quả dép/gián chắn màn hình.
- Không kết luận vượt trội chỉ vì file build qua hoặc có nhiều tính năng hơn. Cần xem QA đối chiếu đúng góc, trải nghiệm thật; FPS máy người dùng chưa được đo.

### Mở rộng sau kiểm thử RC8
- Sổ Tay mở ngay trang minh họa 6 Tuyệt Phối và 8 Đột Phá, nêu công thức/cấp yêu cầu/tác dụng thật. Các mục đã/chưa khám phá, Gia Bảo, quái và lịch sử giữ nguyên sau tab.
- Tuần/Cổ điển có hai mục tiêu phụ độc lập trong pool 22, dùng hai điều kiện khác nhau; cả hai có tiến độ và trả thưởng riêng một lần. Giấy nhớ thể hiện hai mục, không đè nội dung Mẹ đang gọi. Trang tạm dừng cũng đọc được cả hai.
- Hệ lời dặn có tối đa một đích hoạt động và một lời dặn tiếp theo. Lời tiếp theo được thông báo, không đè dấu đích đang làm, khi đích hiện thời kết thúc thì lời kế bắt đầu ngay và có đầy 15 giây; đây là queue chủ đích thay vì 2 hitbox nhiệm vụ đồng thời kiểu A. Daily giữ cách cũ.
- Hàng xóm xem live lấy hội thoại và logic người xem hư cấu của B, dùng cùng một hệ thống game. Tự bật/tắt trong Cài đặt (mặc định tắt), không trộn với nhóm chat gia đình, không phải dữ liệu người thật/stream thực, không thưởng tiền ngoài luật Main. Daily không bật stream.
- Nhảy thường vẫn dùng được ở sân boss kể cả khi robot ẩn, nhưng không cưỡi robot/đu quạt/nhún sofa hay gây thêm sát thương khi nện vào Mom. Fever cho bụi thường nhún tại chỗ bằng instancing sẵn và tăng tốc đi 14% ngoài Daily. Các âm thanh phản hồi từ game gốc, không đổi nhạc nền.
