import type {InternalOnlineRoom} from './roomEngine.ts';
import type {RoomSlot, UnoColor} from './src/types/hub.ts';
import {isLegalChessMove, isLegalXiangqiMove} from './roomEngine.ts';

const BOT_NAMES = [
  'Mochi Bot',
  'Bơ Bot',
  'Sữa Bot',
  'Taro Bot',
  'Matcha Bot',
  'Boba Bot',
  'Dâu Bot',
  'Chanh Bot',
  'Mật Ong Bot',
];

export function getBotName(index: number): string {
  return BOT_NAMES[index % BOT_NAMES.length];
}

// Comprehensive curated Vietnamese 2-syllable word bank (normalized NFC at index time)
const WORD_CHAIN_PHRASES: string[] = [
  // Động vật & thiên nhiên
  'mèo con', 'mèo mướp', 'mèo đen', 'mèo trắng', 'mèo mun', 'mèo lười', 'mèo rừng',
  'con mèo', 'con chó', 'con cá', 'con chim', 'con gà', 'con vịt', 'con heo', 'con bò',
  'con ngựa', 'con voi', 'con hổ', 'con gấu', 'con thỏ', 'con khỉ', 'con rắn', 'con rùa',
  'con kiến', 'con ong', 'con bướm', 'con đường', 'con sông', 'con suối', 'con tàu', 'con người',
  'chó con', 'chó mực', 'chó vàng', 'chó săn', 'gà con', 'gà trống', 'gà mái', 'gà rán', 'gà luộc',
  'vịt con', 'vịt trời', 'vịt quay', 'heo rừng', 'heo đất', 'bò sữa', 'bò kho', 'ngựa vằn', 'ngựa đua',
  'voi con', 'hổ trắng', 'gấu bông', 'gấu trúc', 'gấu bắc', 'thỏ trắng', 'thỏ nâu', 'khỉ con', 'rắn nước',
  'rùa biển', 'kiến lửa', 'kiến đen', 'ong mật', 'ong vàng', 'bướm xinh', 'bướm vàng',
  'cá vàng', 'cá chép', 'cá heo', 'cá mập', 'cá voi', 'cá lóc', 'cá hồi', 'cá thu', 'cá nướng', 'cá kho',
  'chim sẻ', 'chim én', 'chim non', 'chim bồ', 'chim sâu', 'chim công', 'chim ưng', 'chim cú',
  'hoa đào', 'hoa mai', 'hoa sen', 'hoa hồng', 'hoa cúc', 'hoa lan', 'hoa giấy', 'hoa sữa', 'hoa hướng', 'hoa tươi', 'hoa quả', 'hoa lá',
  'đào phai', 'đào tươi', 'đào tiên', 'đào đất', 'mai vàng', 'mai này', 'mai sau', 'mai mối',
  'sen hồng', 'sen trắng', 'sen đá', 'hồng hào', 'hồng nhạt', 'hồng phấn', 'hồng xiêm',
  'cúc vàng', 'cúc trắng', 'cúc họa', 'lan rừng', 'giấy trắng', 'giấy màu', 'giấy nháp', 'giấy gói', 'giấy ăn',
  'quả ngọt', 'quả chín', 'quả cam', 'quả táo', 'quả lê', 'quả dâu', 'quả xoài', 'quả nho', 'quả chuối', 'quả dừa', 'quả bưởi', 'quả mít', 'quả đào',
  'cây xanh', 'cây cao', 'cây thông', 'cây tre', 'cây cau', 'cây dừa', 'cây lúa', 'cây bàng', 'cây phượng', 'cây cảnh', 'cây ăn',
  'lá cây', 'lá xanh', 'lá rơi', 'lá vàng', 'lá non', 'lá thư', 'lá cờ', 'lá bài', 'lá chuối', 'lá lốt',
  'rừng xanh', 'rừng rậm', 'rừng thông', 'rừng núi', 'rừng già', 'núi cao', 'núi rừng', 'núi đá', 'núi lửa',
  'đồi thông', 'đồi cỏ', 'đồi chè', 'cỏ xanh', 'cỏ mềm', 'cỏ lau', 'đá quý', 'đá lạnh', 'đá viên', 'đá xanh',
  'đất nước', 'đất liền', 'đất đỏ', 'đất màu', 'đất sét', 'đất trời', 'cát trắng', 'cát vàng', 'bãi biển', 'bãi cát',

  // Thời tiết, màu sắc, bầu trời & thời gian
  'bầu trời', 'trời xanh', 'trời mây', 'trời thu', 'trời nắng', 'trời mưa', 'trời tối', 'trời sáng', 'trời đất', 'trời cao',
  'mây trắng', 'mây hồng', 'mây bay', 'mây đen', 'mây mù', 'bay lượn', 'bay cao', 'bay xa', 'bay lên',
  'nắng sớm', 'nắng vàng', 'nắng ấm', 'nắng gắt', 'nắng chiều', 'nắng nhẹ', 'nắng mới',
  'mưa rơi', 'mưa rào', 'mưa phùn', 'mưa lớn', 'mưa đêm', 'mưa gió', 'mưa đá', 'mưa xuân',
  'gió mát', 'gió thu', 'gió nhẹ', 'gió lớn', 'gió mùa', 'gió biển', 'gió đêm', 'gió xuân',
  'sấm sét', 'sấm rền', 'cầu vồng', 'ánh nắng', 'ánh sáng', 'ánh trăng', 'ánh đèn', 'ánh mắt', 'ánh sao',
  'mặt trời', 'mặt trăng', 'mặt nước', 'mặt đất', 'mặt biển', 'mặt bàn', 'mặt tiền', 'mặt kính',
  'ngôi sao', 'ngôi nhà', 'ngôi trường', 'sao sáng', 'sao đêm', 'sao băng', 'sao biển', 'trăng sáng', 'trăng tròn', 'trăng khuyết',
  'nước ngọt', 'nước mát', 'nước biển', 'nước mắt', 'nước đá', 'nước hoa', 'nước lọc', 'nước trà', 'nước cam', 'nước suối', 'nước nóng', 'nước lạnh', 'nước mắm', 'nước tương',
  'biển xanh', 'biển rộng', 'biển cả', 'biển đêm', 'sông dài', 'sông quê', 'sông lớn', 'suối mát', 'hồ nước', 'hồ bơi', 'ao cá', 'ao sen',
  'mùa xuân', 'mùa hạ', 'mùa thu', 'mùa đông', 'mùa mưa', 'mùa nắng', 'mùa hoa', 'mùa thi',
  'xuân sang', 'xuân về', 'xuân mới', 'hạ về', 'thu vàng', 'thu sang', 'thu về', 'đông lạnh', 'đông sang',
  'ban ngày', 'ban đêm', 'ban mai', 'sớm mai', 'sớm tinh', 'chiều tà', 'chiều nay', 'chiều mưa', 'tối nay', 'tối qua',
  'hôm nay', 'hôm qua', 'ngày mai', 'ngày mới', 'ngày vui', 'ngày đêm', 'năm mới', 'năm ngoái', 'thời gian', 'thời tiết', 'thời trang',
  'xanh lá', 'xanh biếc', 'xanh ngọc', 'xanh tươi', 'xanh dương', 'xanh đậm', 'xanh nhạt',
  'vàng óng', 'vàng tươi', 'vàng nhạt', 'vàng rực', 'đỏ tươi', 'đỏ rực', 'đỏ thắm', 'đỏ đậm',
  'trắng tinh', 'trắng ngần', 'trắng xóa', 'trắng bóc', 'đen tuyền', 'đen láy', 'đen đậm', 'tím biếc', 'tím nhạt', 'cam tươi', 'nâu đất',

  // Ẩm thực & đồ uống
  'trà sữa', 'trà xanh', 'trà đào', 'trà chanh', 'trà đá', 'trà nóng', 'trà hoa', 'trà vải',
  'sữa tươi', 'sữa chua', 'sữa đặc', 'sữa đậu', 'sữa nóng', 'sữa lạnh', 'sữa bột',
  'cà phê', 'phê pha', 'bạc xỉu', 'nước mía', 'sinh tố', 'tố chất', 'ép cam', 'chanh muối', 'chanh dây',
  'bánh mì', 'bánh bao', 'bánh chưng', 'bánh tét', 'bánh kem', 'bánh ngọt', 'bánh tráng', 'bánh xèo', 'bánh cuốn', 'bánh flan', 'bánh quy', 'bánh pía', 'bánh bèo',
  'mì tôm', 'mì gói', 'mì xào', 'mì quảng', 'mì ý', 'tôm hùm', 'tôm nướng', 'tôm rim', 'tôm tươi',
  'phở bò', 'phở gà', 'bún chả', 'bún bò', 'bún riêu', 'bún đậu', 'chả cá', 'chả lụa', 'chả giò', 'chả quế',
  'cơm tấm', 'cơm chiên', 'cơm nhà', 'cơm trắng', 'cơm gà', 'cơm trưa', 'cơm tối', 'cơm nắm',
  'xôi gấc', 'xôi mặn', 'xôi ngọt', 'xôi đậu', 'cháo gà', 'cháo lòng', 'cháo trắng', 'cháo thịt',
  'thịt kho', 'thịt nướng', 'thịt gà', 'thịt bò', 'thịt heo', 'thịt luộc', 'trứng ốp', 'trứng luộc', 'trứng chiên', 'trứng muối',
  'rau xanh', 'rau muống', 'rau cải', 'rau sạch', 'rau thơm', 'rau sống', 'cà chua', 'cà rốt', 'khoai tây', 'khoai lang', 'bắp cải', 'hành tây',
  'cam tươi', 'cam sành', 'táo đỏ', 'táo xanh', 'dâu tây', 'dâu tằm', 'xoài chín', 'xoài xanh', 'nho xanh', 'nho đen',
  'chuối chín', 'dừa tươi', 'dừa khô', 'bưởi năm', 'dưa hấu', 'dưa leo', 'dưa gang', 'chôm chôm', 'vải thiều', 'măng cụt',
  'kẹo ngọt', 'kẹo mút', 'kẹo dẻo', 'kẹo dừa', 'kem tươi', 'kem dâu', 'kem lạnh', 'kem đánh', 'mật ong', 'đường phèn', 'đường cát', 'muối tiêu', 'tiêu đen',
  'món ngon', 'món ăn', 'món quà', 'món chính', 'ăn sáng', 'ăn trưa', 'ăn tối', 'ăn vặt', 'ăn ngon', 'ăn mừng', 'uống nước', 'uống trà', 'uống sữa',
  'nấu ăn', 'nấu cơm', 'nấu canh', 'canh chua', 'canh rau', 'canh bí', 'bữa ăn', 'bữa sáng', 'bữa trưa', 'bữa tối', 'bữa cơm',
  'ngon miệng', 'ngọt ngào', 'ngọt lịm', 'chua cay', 'cay nồng', 'mặn mà', 'đắng cay', 'thơm ngon', 'thơm lừng', 'thơm mát', 'tươi ngon', 'béo ngậy',

  // Gia đình, con người, cảm xúc & tính cách
  'gia đình', 'đình đám', 'người yêu', 'người thân', 'người nhà', 'người lớn', 'người bạn', 'người tốt', 'người mới', 'người quen', 'người đẹp',
  'bạn thân', 'bạn bè', 'bạn học', 'bạn cũ', 'bạn mới', 'thân thiết', 'thân thiện', 'thân quen', 'thân hình',
  'cha mẹ', 'mẹ hiền', 'ba mẹ', 'bố mẹ', 'anh em', 'chị em', 'ông bà', 'em bé', 'bé con', 'bé nhỏ', 'trẻ em', 'trẻ nhỏ', 'con cái', 'cháu ngoại',
  'tình yêu', 'tình bạn', 'tình cảm', 'tình thương', 'tình quê', 'yêu thương', 'yêu đời', 'yêu mến', 'yêu thích', 'thương yêu', 'thương nhớ', 'nhớ nhà', 'nhớ bạn',
  'vui vẻ', 'vui chơi', 'vui mừng', 'vui lòng', 'vui tính', 'buồn bã', 'buồn ngủ', 'buồn cười', 'buồn phiền',
  'hạnh phúc', 'phúc đức', 'bình yên', 'yên tĩnh', 'yên bình', 'yên tâm', 'yên lặng', 'tâm trạng', 'tâm hồn', 'tâm lý', 'tâm sự',
  'ấm áp', 'ấm lòng', 'ấm cúng', 'lòng tốt', 'lòng người', 'lòng tin', 'tốt bụng', 'tốt đẹp', 'tốt nghiệp',
  'mát rượi', 'mát lành', 'mát mẻ', 'mát tay', 'nhẹ nhàng', 'nhẹ tay', 'nhẹ nhõm',
  'tươi cười', 'tươi vui', 'tươi tắn', 'tươi sáng', 'tươi đẹp', 'cười tươi', 'cười đùa', 'cười lớn', 'nụ cười', 'nụ hoa',
  'dễ thương', 'dễ chịu', 'dễ dàng', 'dễ tính', 'dễ gần', 'khó khăn', 'khó chịu', 'khó tính', 'hiền lành', 'hiền hậu', 'thông minh', 'chăm chỉ', 'ngoan ngoãn',
  'nhiệt tình', 'nhiệt huyết', 'tự tin', 'tự do', 'tự nhiên', 'tự hào', 'mạnh mẽ', 'mạnh khỏe', 'khỏe mạnh', 'khỏe khoắn',
  'sức khỏe', 'sức sống', 'sức mạnh', 'giấc mơ', 'giấc ngủ', 'mơ mộng', 'mơ ước', 'ước mơ', 'ước muốn', 'hy vọng', 'vọng cổ', 'niềm vui', 'niềm tin',
  'cảm giác', 'cảm xúc', 'cảm ơn', 'cảm động', 'cảm thông', 'hồi hộp', 'lo lắng', 'bối rối', 'bất ngờ', 'thích thú', 'hào hứng', 'thư giãn', 'giãn cách', 'thoải mái', 'bình tĩnh', 'kiên nhẫn',

  // Trường học, công việc, công nghệ & đời sống
  'trường học', 'học sinh', 'sinh viên', 'viên phấn', 'viên kẹo', 'viên đá', 'học tập', 'học bài', 'học giỏi', 'học hỏi', 'học phí', 'học kỳ', 'học bổng',
  'lớp học', 'giáo viên', 'thầy giáo', 'cô giáo', 'giáo án', 'giáo dục', 'dục vọng', 'bài tập', 'bài học', 'bài hát', 'bài thơ', 'bài thi', 'bài viết', 'bài toán',
  'sách vở', 'sách giáo', 'sách hay', 'vở viết', 'vở sạch', 'bút chì', 'bút bi', 'bút mực', 'bút màu', 'thước kẻ', 'cặp sách', 'bàn học', 'bàn ghế', 'bàn làm', 'bàn ăn',
  'ghế gỗ', 'ghế đá', 'ghế nhựa', 'ghế sofa', 'bảng đen', 'bảng trắng', 'bảng điểm', 'phấn trắng', 'mực tím', 'tập viết', 'tập đọc', 'tập thể', 'thi cử', 'thi đấu',
  'điểm số', 'điểm cao', 'điểm danh', 'điểm tựa', 'điểm tâm', 'điểm nhấn', 'đồng phục', 'đồng hồ', 'đồng cỏ', 'đồng quê', 'đồng đội', 'đồng hành', 'đồng tiền',
  'điện thoại', 'thoại kịch', 'máy tính', 'tính toán', 'tính cách', 'tính năng', 'máy ảnh', 'máy bay', 'máy lạnh', 'máy giặt', 'máy in', 'máy quay',
  'màn hình', 'hình ảnh', 'hình tròn', 'hình vuông', 'hình dáng', 'bàn phím', 'chuột máy', 'dây sạc', 'tai nghe', 'nghe nhạc', 'nghe gọi',
  'tin tức', 'tin nhắn', 'nhắn gửi', 'mạng xã', 'ứng dụng', 'dụng cụ', 'phần mềm', 'phần thưởng', 'phần quà', 'trò chơi', 'chơi đùa', 'chơi vui', 'chơi cờ', 'chơi bóng', 'chơi đàn', 'chơi game',
  'công việc', 'công ty', 'công viên', 'công nghệ', 'công bằng', 'công sức', 'việc làm', 'việc nhà', 'làm việc', 'làm bài', 'làm đẹp', 'làm quen', 'làm bánh', 'làm vườn',
  'tiền bạc', 'tiền lương', 'tiền lẻ', 'lương tâm', 'tài liệu', 'tài năng', 'tài khoản', 'năng lượng', 'năng động', 'động lực', 'động vật', 'động đất',
  'kỹ năng', 'kỹ thuật', 'kết quả', 'kết bạn', 'kết nối', 'kết thúc', 'bắt đầu', 'đầu tiên', 'đầu bếp', 'đầu óc', 'đầu tóc', 'đầu tư',
  'thành công', 'thành phố', 'phố cổ', 'phố nhỏ', 'phố lớn', 'phố đi', 'phố hoa', 'chợ đêm', 'chợ nổi', 'chợ hoa', 'cửa hàng', 'cửa sổ', 'cửa chính', 'nhà cửa', 'nhà mới', 'nhà hàng', 'nhà sách', 'nhà hát', 'nhà bếp', 'nhà tắm', 'nhà xe',

  // Du lịch, giao thông, đồ vật & địa điểm
  'đường phố', 'đường dài', 'đường hoa', 'đường mòn', 'đường ray', 'đường về', 'đường bay', 'đường biển',
  'xe đạp', 'xe máy', 'xe hơi', 'xe buýt', 'xe lửa', 'xe điện', 'xe tải', 'xe khách', 'tàu hỏa', 'tàu thủy', 'tàu ngầm', 'thuyền buồm', 'thuyền giấy',
  'sân bay', 'sân chơi', 'sân bóng', 'sân trường', 'sân khấu', 'sân nhà', 'bến xe', 'bến tàu', 'bến cảng', 'nhà ga', 'khách sạn', 'quán ăn', 'quán nước', 'quán cà', 'quán trà',
  'du lịch', 'lịch sự', 'lịch trình', 'lịch sử', 'chuyến đi', 'đi chơi', 'đi học', 'đi làm', 'đi dạo', 'đi ngủ', 'đi chợ', 'đi xa', 'đi bộ', 'đi biển', 'đi ăn',
  'quê hương', 'quê nhà', 'quê ngoại', 'quê nội', 'hương vị', 'hương hoa', 'hương sen', 'hương thơm', 'hương đồng',
  'phòng ngủ', 'phòng khách', 'phòng học', 'phòng tắm', 'phòng bếp', 'phòng họp', 'phòng tranh', 'phòng trà',
  'giường ngủ', 'gối ôm', 'gối mềm', 'chăn ấm', 'tủ lạnh', 'tủ sách', 'tủ áo', 'đèn ngủ', 'đèn bàn', 'đèn pin', 'đèn vàng', 'đèn xanh', 'đèn đỏ', 'đèn trời', 'đèn lồng',
  'gương mặt', 'gương sáng', 'kính mắt', 'kính râm', 'kính lúp', 'quần áo', 'áo dài', 'áo mưa', 'áo khoác', 'áo thun', 'áo ấm', 'áo len', 'áo mới', 'váy hoa', 'váy trắng',
  'giày dép', 'giày trắng', 'giày mới', 'dép lê', 'mũ bảo', 'mũ len', 'nón lá', 'túi xách', 'túi vải', 'túi tiền', 'ví da', 'nhẫn vàng', 'nhẫn bạc', 'vòng tay', 'vòng cổ', 'chìa khóa', 'khóa học', 'khóa cửa',
  'cốc nước', 'cốc trà', 'ly nước', 'ly trà', 'bát cơm', 'bát phở', 'đũa tre', 'thìa gỗ', 'nồi cơm', 'chảo nóng', 'bình hoa', 'bình nước', 'bình giữ', 'bình minh', 'minh họa', 'minh bạch',

  // Nghệ thuật, thể thao, âm nhạc & giải trí
  'âm nhạc', 'âm thanh', 'âm vang', 'nhạc sĩ', 'nhạc trẻ', 'nhạc vui', 'nhạc nhẹ', 'nhạc cụ', 'nhạc phim',
  'thanh âm', 'thanh bình', 'thanh lịch', 'thanh niên', 'ca sĩ', 'ca hát', 'hát hay', 'hát vui', 'hát ru', 'bản nhạc', 'bản đồ', 'bản tin', 'bản sao', 'bản sắc',
  'cây đàn', 'đàn piano', 'đàn bầu', 'đàn tranh', 'đàn guitar', 'đàn nhị', 'giọng hát', 'giọng nói', 'giọng cười',
  'bóng đá', 'bóng rổ', 'bóng chuyền', 'bóng bàn', 'bóng bay', 'bóng tối', 'bóng nắng', 'bóng mát', 'đá bóng', 'đá cầu', 'cầu lông', 'cầu vồng', 'cầu thang', 'cầu nguyện',
  'bơi lội', 'chạy bộ', 'đạp xe', 'leo núi', 'cắm trại', 'trại hè', 'nhảy dây', 'nhảy múa', 'múa rối', 'múa quạt', 'múa lân', 'tập gym', 'thể thao', 'thể dục', 'thể lực',
  'vẽ tranh', 'tranh sơn', 'tranh vẽ', 'tranh ảnh', 'màu sắc', 'màu xanh', 'màu đỏ', 'màu vàng', 'màu trắng', 'màu hồng', 'màu tím', 'màu nước', 'ảnh đẹp', 'ảnh cũ', 'ảnh cưới',
  'phim hay', 'phim ảnh', 'phim hài', 'phim kinh', 'truyện tranh', 'truyện ngắn', 'truyện cười', 'truyện cổ', 'cổ tích', 'cổ điển', 'đọc sách', 'đọc truyện', 'viết văn', 'viết thư', 'viết bài', 'thơ văn', 'thơ hay',

  // Cơ thể, hành động thông dụng & tính từ nối dễ
  'đôi mắt', 'đôi tay', 'đôi chân', 'đôi bạn', 'đôi giày', 'mắt kính', 'mắt sáng', 'mắt tròn', 'mắt biếc',
  'bàn tay', 'tay trái', 'tay phải', 'tay nghề', 'bàn chân', 'chân trời', 'chân thành', 'mái tóc', 'tóc dài', 'tóc ngắn', 'tóc đen', 'nét đẹp', 'nét vẽ', 'nét chữ',
  'giọng ấm', 'lời nói', 'lời chúc', 'lời chào', 'lời hứa', 'lời hát', 'lời khuyên', 'nói chuyện', 'nói cười', 'nói dối', 'chuyện vui', 'chuyện cũ', 'chuyện nhỏ', 'chuyện lớn',
  'chào buổi', 'chào mừng', 'chúc mừng', 'mừng tuổi', 'tuổi trẻ', 'tuổi thơ', 'tuổi mới', 'cảm tình', 'ngủ ngon', 'ngủ sớm', 'ngủ trưa', 'thức dậy', 'dậy sớm',
  'cao nguyên', 'cao tầng', 'cao lớn', 'cao quý', 'thấp bé', 'dài lâu', 'dài hạn', 'ngắn gọn', 'nhỏ bé', 'nhỏ xinh', 'nhỏ nhắn', 'lớn lên', 'lớn lao',
  'sạch sẽ', 'gọn gàng', 'ngăn nắp', 'xinh đẹp', 'xinh xắn', 'đẹp trai', 'đẹp gái', 'đẹp mắt', 'đẹp trời', 'đẹp đẽ', 'sáng tạo', 'sáng sớm', 'sáng bóng', 'sáng suốt', 'sáng đèn',
  'nhanh nhẹn', 'nhanh chóng', 'chậm rãi', 'cẩn thận', 'tỉ mỉ', 'dũng cảm', 'tài giỏi', 'giỏi giang', 'thật thà', 'thật lòng', 'chăm sóc', 'giúp đỡ', 'chia sẻ', 'lắng nghe',
  'tìm kiếm', 'kiếm tìm', 'khám phá', 'trải nghiệm', 'nghiên cứu', 'sưu tầm', 'chuẩn bị', 'hoàn thành', 'bảo vệ', 'giữ gìn', 'phát triển', 'xây dựng', 'tạo ra', 'thực hiện', 'lựa chọn',
  'an toàn', 'toàn vẹn', 'toàn bộ', 'tự động', 'chính xác', 'đặc biệt', 'biệt danh', 'bình thường', 'thường ngày', 'hằng ngày', 'lâu dài', 'vĩnh viễn',
  'rộng lớn', 'rộng rãi', 'sâu sắc', 'sâu lắng', 'mềm mại', 'mềm dẻo', 'cứng rắn', 'cứng cáp', 'ấm êm', 'êm ái', 'êm đềm', 'dịu dàng', 'dịu mắt', 'dịu nhẹ',
  'hòa bình', 'hòa đồng', 'hòa hợp', 'đoàn kết', 'kết hợp', 'hợp tác', 'cộng đồng', 'xã hội', 'hội nghị', 'hội chợ', 'lễ hội', 'tết đến', 'tết vui', 'xuân về', 'an khang', 'thịnh vượng',
];

const WORD_CHAIN_BANK: Record<string, string[]> = {};
for (const raw of WORD_CHAIN_PHRASES) {
  const norm = raw.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  const parts = norm.split(' ');
  if (parts.length !== 2) continue;
  const first = parts[0];
  if (!WORD_CHAIN_BANK[first]) WORD_CHAIN_BANK[first] = [];
  if (!WORD_CHAIN_BANK[first].includes(norm)) {
    WORD_CHAIN_BANK[first].push(norm);
  }
}

const FALLBACK_WORDS = [
  'trà sữa',
  'hoa đào',
  'mèo con',
  'nắng sớm',
  'biển xanh',
  'gió mát',
  'cây xanh',
  'bạn thân',
  'vui vẻ',
  'bầu trời',
  'gia đình',
  'bánh mì',
  'trường học',
  'cà phê',
  'âm nhạc',
  'bóng đá',
];

export function pickWordChainBotWord(room: InternalOnlineRoom): string | null {
  if (!room.wordChain) return null;
  const used = new Set(room.wordChain.history.map((h) => h.word.normalize('NFC').trim().toLowerCase()));
  const rawPrefix = room.wordChain.requiredPrefix;
  const prefix = rawPrefix ? rawPrefix.normalize('NFC').trim().toLowerCase() : '';

  if (prefix) {
    const candidates = (WORD_CHAIN_BANK[prefix] || []).filter((w) => !used.has(w));
    if (candidates.length === 0) return null;

    // Score smartly: prefer words whose ending syllable is trickier (fewer unused replies)
    // while keeping some natural randomness among the best choices so the bot feels human.
    const scored = candidates.map((word) => {
      const endSyllable = word.split(' ')[1];
      const nextCount = (WORD_CHAIN_BANK[endSyllable] || []).filter((nw) => !used.has(nw) && nw !== word).length;
      // Sweet spot: tricky words with 0-2 replies score highest (strong competitive bot!),
      // slight penalty for looping back to the exact same starting syllable
      const selfLoopPenalty = endSyllable === prefix ? 4 : 0;
      const trickScore = nextCount === 0 ? 12 : Math.max(0, 10 - nextCount);
      return {word, score: trickScore - selfLoopPenalty + Math.random() * 3.5};
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(3, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].word;
  }

  const fresh = FALLBACK_WORDS.filter((w) => !used.has(w));
  if (fresh.length > 0) return fresh[Math.floor(Math.random() * fresh.length)];
  const anyWord = WORD_CHAIN_PHRASES.find((w) => !used.has(w.normalize('NFC').trim().toLowerCase()));
  return anyWord ?? null;
}

export function pickCaroBotMove(room: InternalOnlineRoom, slot: 0 | 1): {r: number; c: number} | null {
  if (!room.caro) return null;
  const b = room.caro.board;
  const myMark: 1 | -1 = slot === 0 ? 1 : -1;
  const oppMark: 1 | -1 = slot === 0 ? -1 : 1;

  const evalCell = (r: number, c: number, mark: 1 | -1): number => {
    const dirs = [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ];
    let best = 0;
    for (const [dr, dc] of dirs) {
      let count = 1;
      for (const sign of [1, -1]) {
        let nr = r + dr * sign;
        let nc = c + dc * sign;
        while (nr >= 0 && nr < 15 && nc >= 0 && nc < 15 && b[nr][nc] === mark) {
          count++;
          nr += dr * sign;
          nc += dc * sign;
        }
      }
      if (count > best) best = count;
    }
    return best;
  };

  let bestMove: {r: number; c: number} | null = null;
  let bestScore = -1;

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      if (b[r][c] !== 0) continue;
      // Score immediate win, immediate block, center proximity, and adjacency
      const myRun = evalCell(r, c, myMark);
      const oppRun = evalCell(r, c, oppMark);
      let score = myRun * 14 + oppRun * 12;
      if (myRun >= 5) score += 5000;
      else if (oppRun >= 5) score += 4000;
      else if (myRun === 4) score += 400;
      else if (oppRun === 4) score += 300;
      const distCenter = Math.abs(r - 7) + Math.abs(c - 7);
      score += Math.max(0, 14 - distCenter);
      if (score > bestScore) {
        bestScore = score;
        bestMove = {r, c};
      }
    }
  }
  return bestMove;
}

const PIECE_VAL: Record<string, number> = {P: 1, N: 3, B: 3, H: 3, E: 2, A: 2, C: 5, R: 6, Q: 9, K: 100};

export function pickChessBotMove(
  room: InternalOnlineRoom,
  slot: 0 | 1,
): {fromR: number; fromC: number; toR: number; toC: number} | null {
  if (!room.chess) return null;
  const board = room.chess.board;
  const variant = room.chess.variant ?? room.chessVariant ?? 'standard';
  const moves: Array<{fromR: number; fromC: number; toR: number; toC: number; score: number}> = [];
  for (let fr = 0; fr < 8; fr++) {
    for (let fc = 0; fc < 8; fc++) {
      const p = board[fr][fc];
      if (!p || p.side !== slot) continue;
      for (let tr = 0; tr < 8; tr++) {
        for (let tc = 0; tc < 8; tc++) {
          if (isLegalChessMove(board, fr, fc, tr, tc, variant)) {
            const target = board[tr][tc];
            let score = Math.random() * 2;
            if (variant === 'antichess') {
              // Prefer capturing with high-value piece so we lose it faster
              score += target ? (PIECE_VAL[p.type] || 1) * 4 : (PIECE_VAL[p.type] || 1);
            } else {
              score += target ? (PIECE_VAL[target.type] || 1) * 10 : 0;
              if (variant === 'king-of-the-hill' && p.type === 'K') {
                if (tr >= 3 && tr <= 4 && tc >= 3 && tc <= 4) score += 1000;
                else score += (7 - (Math.abs(tr - 3.5) + Math.abs(tc - 3.5))) * 3;
              }
              if (variant === 'atomic' && target) {
                score += 18;
              }
              if (variant === 'horde' && slot === 0 && p.type === 'P') {
                score += (7 - tr) * 1.4;
              }
            }
            moves.push({fromR: fr, fromC: fc, toR: tr, toC: tc, score});
          }
        }
      }
    }
  }
  if (moves.length === 0) return null;
  moves.sort((a, b) => b.score - a.score);
  return moves[0];
}

export function pickXiangqiBotMove(
  room: InternalOnlineRoom,
  slot: 0 | 1,
): {fromR: number; fromC: number; toR: number; toC: number} | null {
  if (!room.xiangqi) return null;
  const board = room.xiangqi.board;
  const moves: Array<{fromR: number; fromC: number; toR: number; toC: number; score: number}> = [];
  for (let fr = 0; fr < 10; fr++) {
    for (let fc = 0; fc < 9; fc++) {
      const p = board[fr][fc];
      if (!p || p.side !== slot) continue;
      for (let tr = 0; tr < 10; tr++) {
        for (let tc = 0; tc < 9; tc++) {
          if (isLegalXiangqiMove(board, fr, fc, tr, tc)) {
            const target = board[tr][tc];
            const score = (target ? (PIECE_VAL[target.type] || 1) * 10 : 0) + Math.random() * 2;
            moves.push({fromR: fr, fromC: fc, toR: tr, toC: tc, score});
          }
        }
      }
    }
  }
  if (moves.length === 0) return null;
  moves.sort((a, b) => b.score - a.score);
  return moves[0];
}

export function pickUnoBotAction(
  room: InternalOnlineRoom,
  slot: RoomSlot,
): {action: 'play'; cardId: string; color?: UnoColor} | {action: 'draw'} | {action: 'pass'} {
  const uno = room.uno;
  if (!uno) return {action: 'pass'};
  const hand = uno.hands[slot] || [];
  const top = uno.discardPile[uno.discardPile.length - 1] ?? null;
  const playable = hand.filter(
    (c) =>
      c.color === 'wild' ||
      c.color === uno.currentColor ||
      (top && c.kind === top.kind),
  );
  if (uno.pendingDrawnCardId) {
    const pCard = playable.find((c) => c.id === uno.pendingDrawnCardId);
    if (pCard) {
      return {
        action: 'play',
        cardId: pCard.id,
        color: pCard.color === 'wild' ? (['red', 'yellow', 'green', 'blue'][Math.floor(Math.random() * 4)] as UnoColor) : undefined,
      };
    }
    return {action: 'pass'};
  }
  if (playable.length > 0) {
    const card = playable[0];
    return {
      action: 'play',
      cardId: card.id,
      color: card.color === 'wild' ? (['red', 'yellow', 'green', 'blue'][Math.floor(Math.random() * 4)] as UnoColor) : undefined,
    };
  }
  return {action: 'draw'};
}
