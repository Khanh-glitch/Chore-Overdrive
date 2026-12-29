/** The family group chat: a live commentary track nobody asked for. */
export type Who = 'me' | 'ba' | 'ngoai' | 'sau' | 'ut' | 'meo' | 'gian';
/** sheet cell: column, row in assets/fam.jpg (mum has her own sheet) */
export const WHO: Record<Who, { name: string; at: [number, number] | null; col: string }> = {
  me: { name: 'Mẹ', at: null, col: '#8a3a86' }, ba: { name: 'Ba', at: [0, 0], col: '#1f7f7c' }, ngoai: { name: 'Bà Ngoại', at: [1, 0], col: '#b8506a' },
  sau: { name: 'Cô Sáu Hàng Xóm', at: [2, 0], col: '#c2651a' }, ut: { name: 'Út', at: [0, 1], col: '#7a55b8' }, meo: { name: 'Mèo Mập', at: [1, 1], col: '#b0762c' }, gian: { name: 'Số Lạ', at: [2, 1], col: '#2f7d55' },
};
export interface Msg { id: number; who: Who; text: string }

export const LINES: Record<string, [Who, string][]> = {
  start: [['me', 'Nhà cửa sao rồi con?'], ['ba', 'Ba không biết gì hết nha'], ['ut', 'anh hai tiêu rồi 😂'], ['ngoai', 'Con ăn cơm chưa con'], ['sau', 'Chị ơi nhà chị nó quăng đồ dữ lắm'], ['me', 'Mẹ về tới đầu ngõ rồi nghen']],
  floor: [['me', 'Lầu trên chắc cũng y vậy đúng không?'], ['ut', 'ủa nhà mình mấy lầu vậy'], ['ba', 'Lầu này ba chưa vô bao giờ luôn á'], ['ngoai', 'Leo từ từ kẻo té con'], ['sau', 'Nghe tiếng chân chạy rầm rầm luôn']],
  st1: [['me', 'Mẹ đang gửi xe'], ['me', 'Chú giữ xe hỏi thăm con kìa']], st2: [['me', 'Gặp cô Sáu, đứng nói chuyện chút'], ['sau', 'Chị đứng đây em kể cho nghe']],
  st3: [['me', 'Mẹ lên cầu thang rồi nghen'], ['ut', 'mẹ lên rồi á anh hai']], st4: [['me', 'Tới cửa rồi. Mở cho mẹ'], ['ut', 'mẹ cởi dép ra cầm trên tay rồi'], ['sau', 'Lên lẹ coi chị ơi']],
  idle: [['me', 'Sao im ru vậy? Đang nằm hả?'], ['me', 'Mẹ không nghe tiếng chổi'], ['sau', 'Nó đang bấm điện thoại đó chị'], ['ut', 'anh hai đứng chụp hình hả'], ['ngoai', 'Mệt thì nghỉ, đừng nghe mẹ mày']],
  combo: [['ba', 'Con ba đó!'], ['ngoai', 'Giỏi quá, y chang ông ngoại bây'], ['ut', 'ủa anh hai bị nhập hả'], ['sau', 'Chị cho em thuê nó một buổi được hông'], ['meo', 'Lao công có năng khiếu']],
  rank: [['me', 'Mẹ hơi hơi vui rồi đó'], ['ngoai', 'Bữa nay mặt trời mọc hướng nào vậy'], ['ba', 'Để ba chụp lại làm bằng chứng'], ['sau', 'Chắc sắp xin tiền đó chị']],
  top: [['sau', 'CON NHÀ NGƯỜI TA KÌA TRỜI ƠI'], ['me', 'Con của ai đây??? 😭'], ['ut', 'ảnh ghép đó mẹ'], ['ngoai', 'Nhà mình có phước quá']],
  smash: [['me', 'MẸ NGHE TIẾNG XOẢNG'], ['ngoai', 'Cái chén đó lớn tuổi hơn con nghen'], ['ba', 'Ba ra ngoài chút, ba không có nhà'], ['sau', 'Nghe tận bên đây luôn á chị']],
  hurt: [['ut', 'haha té kìa'], ['ngoai', 'Từ từ thôi con ơi'], ['meo', 'Đáng đời'], ['ba', 'Đứng dậy đi con, ba tin con. Ba bận']],
  roach: [['ut', 'GIÁN BAYYYYYYY'], ['me', 'Con gián nhỏ xíu mà la gì dữ vậy'], ['gian', 'Cho hỏi nhà mình còn phòng trống không ạ'], ['ba', 'Ba sợ gián lắm, đừng kêu ba']],
  splat: [['gian', 'Tao có 400 anh em'], ['ut', 'ghê quá anh hai rửa dép đi'], ['gian', 'Mày nhớ mặt tao'], ['ngoai', 'Tội nghiệp nó. Đập mạnh lên con']],
  ult: [['sau', 'Nhà chị nổ bình ga hả???'], ['ba', 'Ủa cái gì sáng dữ vậy'], ['ngoai', 'Nhỏ nhỏ thôi con, hàng xóm ngủ'], ['ut', 'chiêu này mất bao nhiêu tiền điện']],
  zone: [['me', 'Góc đó được. Còn mấy góc kia?'], ['ngoai', 'Sạch mát con mắt'], ['sau', 'Góc đó khuất chị ơi, coi lại góc kia kìa']],
  exit: [['me', 'Được rồi đó. Dọn nữa cũng được'], ['ut', 'lên lầu lẹ đi anh hai'], ['ba', 'Tham thì thâm nha con']],
  perfect: [['me', 'Sạch tới mức mẹ nghi ngờ'], ['sau', 'Chắc nó thuê người'], ['ngoai', 'Bà soi gương được luôn nè']],
  cat: [['meo', 'Tao đi ngang thôi'], ['ngoai', 'Ai thả con mèo ra vậy'], ['meo', 'Nhà tao, tao chạy']],
  gust: [['me', 'Đóng cửa ban công lại con'], ['ba', 'Giấy tờ của ba bay hết rồi']], dust: [['ngoai', 'Gầm ghế quét chưa con'], ['meo', 'Tao giấu đó']],
  dark: [['ba', 'Ba quên đóng tiền điện'], ['ut', 'MA KÌA'], ['sau', 'Nhà chị cúp có một nhà à']], kara: [['sau', 'Alo alo, một hai ba bốn'], ['me', 'Nhà ai hát dở vậy'], ['ngoai', 'Bài này hồi đó ông ngoại hát']],
  ship: [['ut', 'em đặt đó, anh hai trả tiền nha'], ['ba', 'Đồ của ba, đừng nói mẹ'], ['sau', 'Ship tới lần thứ bảy trong tuần á chị']],
  callok: [['me', 'Ừ, ngoan. Mẹ cúp máy nha'], ['me', 'Sao con đứng như tượng vậy? Thôi kệ'], ['sau', 'Nó diễn đó chị ơi']], callbad: [['me', 'CON LÀM GÌ SAU LƯNG VẬY???'], ['me', 'MẸ THẤY HẾT'], ['ut', 'lộ rồi 😂']],
  dep: [['me', 'Đỡ nè con'], ['sau', 'Chị ném xa dữ, hồi trẻ chị phóng lao hả'], ['ut', 'NÉ ĐI ANH HAI'], ['ba', 'Dép đó tầm nhiệt đó con']],
  parry: [['ba', 'Nó đỡ được dép của bà kìa...'], ['me', 'Con dám đỡ???'], ['ngoai', 'Thằng này có tương lai'], ['sau', 'Trời ơi quay lại chưa chị']],
  leak: [['ngoai', 'Trần dột nữa hả'], ['ba', 'Mai ba sửa (câu này từ 2016)']], money: [['ba', 'Ai thấy cái ví của ba đâu không'], ['ba', 'Tiền đó ba để dành mua quà cho mẹ 🥲']],
  robo: [['ut', 'con robot nó gắn dao á anh hai'], ['ba', 'Ba chỉ dán băng keo thôi, dao là nó tự kiếm']], queen: [['gian', 'Má tao tới rồi'], ['ut', 'NÓ ĐỘI VƯƠNG MIỆN KÌA']], pile: [['me', 'Đồ mẹ kêu giặt từ Tết đâu rồi?'], ['ngoai', 'Ủa cái áo đó mất ba năm nay']],
  down: [['ngoai', 'Được người được nết'], ['ba', 'Đỉnh!'], ['ut', 'anh hai cho em xin chữ ký'], ['gian', 'Má ơiiii']],
  evo: [['ut', 'anh hai tiến hoá luôn rồi'], ['meo', 'Tao bắt đầu sợ thằng này'], ['sau', 'Nhà chị nuôi cái gì vậy chị']],
  level: [['ngoai', 'Lớn rồi có khác'], ['ba', 'Lên lương chưa con']],
};
