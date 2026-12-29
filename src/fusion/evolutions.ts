/** Eight A evolutions expressed with Main's existing item IDs. They never occupy a draft slot.
 * A pair must reach level 2 of both ingredients (or an ingredient's actual lower cap). */
import {UP} from '../game/data/upgrades';
export const EVOS=[
 {id:'rong',name:'Chổi Rồng Đình Làng',ic:'🐉',pair:['choi','khan'],desc:'Đòn ba tỏa bốn lưỡi gió chữ thập thay vì chỉ phóng về trước.'},
 {id:'bao',name:'Bão Cấp 12',ic:'🌪️',pair:['quat','gap'],desc:'Mỗi 7 giây gom một đợt rác trong 5m về thùng.'},
 {id:'thuy',name:'Thủy Thần Lau Nhà',ic:'🌊',pair:['luot','nobot'],desc:'Lướt để lại sóng rộng 1,3m, chà cả hai bên đường đi.'},
 {id:'hoa',name:'Xe Cứu Hỏa Mini',ic:'🚒',pair:['robot','mua'],desc:'Robot phun ba tia nước theo hướng lái, lau từng vùng trúng.'},
 {id:'ynghi',name:'Rửa Chén Bằng Ý Nghĩ',ic:'🧠',pair:['chen','gang'],desc:'Mỗi cú quét trúng tự rửa một cái chén tại bồn.'},
 {id:'vocuc',name:'Trà Đá Vô Cực',ic:'🧋',pair:['trada','rau'],desc:'Chỉ cần 65 Nộ để tung Ultimate.'},
 {id:'ho',name:'Hổ Trong Nhà',ic:'🐯',pair:['meo','ot'],desc:'Mèo lớn lên; cứ 4 giây đánh bật và làm choáng quái trong tầm chân.'},
 {id:'loi',name:'Lôi Công Áo Len',ic:'⚡',pair:['chap','sac'],desc:'Sét nhảy qua tối đa ba con quái gần bạn mỗi 4 giây.'},
] as const;
export const ownedEvos=(ups:Record<string,number>,daily=false)=>new Set<string>(daily?[]:EVOS.filter(x=>x.pair.every(id=>(ups[id]??0)>=Math.min(2,UP[id].max))).map(x=>x.id));
