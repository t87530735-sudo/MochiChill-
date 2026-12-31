import type {LabSubjectId} from './labLevels';

export interface LabEquipmentItem {
  id: string;
  name: string;
  short: string;
  category: string;
  icon: string;
  specs: string;
  purpose: string;
}

export interface LabFacilitySpec {
  subject: LabSubjectId;
  roomTitle: string;
  environmentTag: string;
  safetyNote: string;
  items: LabEquipmentItem[];
}

export const LAB_FACILITIES: Record<LabSubjectId, LabFacilitySpec> = {
  physics: {
    subject: 'physics',
    roomTitle: 'Phòng Lab Vật lý Thực hành',
    environmentTag: 'Đo lường chuẩn xác · Chống rung · Nền dẫn tĩnh điện',
    safetyNote: 'Kiểm tra nguồn điện trước khi đóng mạch quang – điện từ và giữ khoảng cách an toàn khi phóng cơ học.',
    items: [
      {
        id: 'mechanics',
        name: 'Bộ thí nghiệm Cơ học',
        short: 'Cơ học',
        category: 'Động lực học',
        icon: '⚙️',
        specs: 'Giá treo con lắc, ròng rọc kép, máng nghiêng, bộ quả cân 10g–500g, cảm biến quang đo thời gian',
        purpose: 'Khảo sát chuyển động thẳng biến đổi đều, ném xiên, định luật Newton, bảo toàn cơ năng và dao động con lắc.',
      },
      {
        id: 'em',
        name: 'Bộ thí nghiệm Điện – Từ',
        short: 'Điện – Từ',
        category: 'Điện từ học',
        icon: '🧲',
        specs: 'Nam châm chữ U, cuộn dây cảm ứng, la bàn từ phổ, nguồn AC/DC hạ áp, ampe kế – vôn kế kim',
        purpose: 'Quan sát đường sức từ, kiểm chứng định luật Ohm, cảm ứng điện từ Faraday và lực Lorentz.',
      },
      {
        id: 'optics',
        name: 'Bộ thí nghiệm Quang học',
        short: 'Quang học',
        category: 'Quang học',
        icon: '🔦',
        specs: 'Băng quang học chuẩn mét, đèn laser an toàn, lăng kính tam giác, thấu kính hội tụ/phân kỳ, màn hứng ảnh',
        purpose: 'Đo tiêu cự thấu kính, kiểm chứng phản xạ/khúc xạ ánh sáng, tán sắc qua lăng kính và giao thoa.',
      },
      {
        id: 'thermo',
        name: 'Bộ thí nghiệm Nhiệt học',
        short: 'Nhiệt học',
        category: 'Nhiệt động học',
        icon: '🌡️',
        specs: 'Nhiệt lượng kế hai lớp, nhiệt kế điện tử (-50°C đến 300°C), bộ đun cảm biến, bình giãn nở nhiệt',
        purpose: 'Đo nhiệt dung riêng, nhiệt nóng chảy, định luật Boyle – Charles và hiệu suất truyền nhiệt.',
      },
      {
        id: 'acoustics',
        name: 'Bộ thí nghiệm Âm học',
        short: 'Âm học',
        category: 'Sóng & Âm',
        icon: '🔊',
        specs: 'Bộ âm thoa chuẩn (256–512 Hz), máy phát tần số số, ống cộng hưởng sóng dừng, micro đo cường độ âm (dB)',
        purpose: 'Đo tốc độ truyền âm trong không khí, quan sát hiện tượng cộng hưởng và phân tích phổ tần số âm.',
      },
    ],
  },

  chemistry: {
    subject: 'chemistry',
    roomTitle: 'Phòng Lab Hóa học An toàn',
    environmentTag: 'Bàn chịu hóa chất · Hút khí độc · Thông gió áp suất âm',
    safetyNote: 'Luôn đeo kính bảo hộ, găng tay nitrile và thao tác hóa chất bay hơi bên trong tủ hút khí độc.',
    items: [
      {
        id: 'chem-bench',
        name: 'Bàn thí nghiệm chịu hóa chất',
        short: 'Bàn Epoxy',
        category: 'Nội thất Lab',
        icon: '🧪',
        specs: 'Mặt đá Epoxy/Phenolic dày 20mm chống axit – bazơ, kệ hóa chất inox, ổ cắm chống ẩm và vòi cấp nước',
        purpose: 'Tạo bề mặt làm việc bền vững, không ăn mòn khi thực hành phản ứng axit, kiềm và dung môi hữu cơ.',
      },
      {
        id: 'fume-hood',
        name: 'Tủ hút khí độc (Fume Hood)',
        short: 'Tủ hút khí',
        category: 'An toàn khí',
        icon: '💨',
        specs: 'Cửa kính cường lực trượt dọc, quạt hút lưu lượng 1.200 m³/h, cảm biến tốc độ gió mặt & đèn chống cháy nổ',
        purpose: 'Thu gom và thải an toàn khí độc (Cl₂, SO₂, NO₂, hơi axit đặc), bảo vệ đường hô hấp cho học sinh.',
      },
      {
        id: 'chem-cabinet',
        name: 'Tủ lưu trữ hóa chất',
        short: 'Tủ hóa chất',
        category: 'Lưu trữ',
        icon: '🗄️',
        specs: 'Chia khoang riêng axit, bazơ, chất dễ cháy; khóa an toàn, khay hứng tràn PP và nhãn cảnh báo GHS',
        purpose: 'Phân loại và bảo quản hóa chất đúng quy chuẩn, tránh phản ứng chéo nguy hiểm và bay hơi.',
      },
      {
        id: 'glassware',
        name: 'Dụng cụ thủy tinh & Đo lường',
        short: 'Thủy tinh',
        category: 'Đo lường',
        icon: '⚗️',
        specs: 'Cốc đong, bình tam giác, bình định mức, ống đong chia vạch, buret, pipet bầu thủy tinh Borosilicate chịu nhiệt',
        purpose: 'Pha chế dung dịch nồng độ chính xác, chuẩn độ axit – bazơ và thực hiện phản ứng có gia nhiệt.',
      },
      {
        id: 'eyewash',
        name: 'Thiết bị rửa mắt & An toàn',
        short: 'Rửa mắt khẩn',
        category: 'Cấp cứu',
        icon: '🚿',
        specs: 'Bồn rửa mắt khẩn cấp 2 vòi phun áp lực dịu, vòi tắm an toàn, bình chữa cháy CO₂ và tủ y tế sơ cứu',
        purpose: 'Xử lý tức thời trong 15 phút đầu nếu hóa chất bắn vào mắt hoặc da, đảm bảo chuẩn an toàn phòng Lab.',
      },
      {
        id: 'periodic-table',
        name: 'Bảng tuần hoàn hóa học',
        short: 'Bảng tuần hoàn',
        category: 'Tra cứu IUPAC',
        icon: '🧬',
        specs: 'Đầy đủ 118 nguyên tố hóa học (chu kỳ 1–7, 18 nhóm), mã hóa màu theo kim loại kiềm, chuyển tiếp, phi kim, halogen & khí hiếm',
        purpose: 'Tra cứu số hiệu nguyên tử (Z), nguyên tử khối, phân loại nhóm và luyện tập tìm nhanh đặc tính nguyên tố.',
      },
    ],
  },

  biology: {
    subject: 'biology',
    roomTitle: 'Phòng Lab Sinh học & Giải phẫu',
    environmentTag: 'Ánh sáng LED trung tính · Vô trùng · Bảo quản lạnh mẫu vật',
    safetyNote: 'Rửa tay sạch, dùng găng tay khi thao tác dụng cụ giải phẫu và đậy kính chắn bụi kính hiển vi sau khi dùng.',
    items: [
      {
        id: 'microscope',
        name: 'Kính hiển vi quang học',
        short: 'Kính hiển vi',
        category: 'Quan sát tế bào',
        icon: '🔬',
        specs: 'Độ phóng đại 40× – 1000×, thị kính kép, đèn LED chiếu sáng xuyên thấu, bộ lam kính và lamen chuẩn',
        purpose: 'Soi cấu trúc tế bào thực vật, tế bào động vật, vi sinh vật, nhiễm sắc thể và tiêu bản mô học.',
      },
      {
        id: 'dissection',
        name: 'Bộ dụng cụ giải phẫu',
        short: 'Giải phẫu',
        category: 'Thực hành mô',
        icon: '✂️',
        specs: 'Khay inox lót sáp, dao mổ, kéo nhọn – kéo tù, kẹp gắp mũi nhọn, kim mũi mác và kính lúp cầm tay',
        purpose: 'Phẫu tích mẫu vật sinh học theo quy trình trực quan, rèn kỹ năng quan sát cấu trúc giải phẫu ngoài và trong.',
      },
      {
        id: 'bio-models',
        name: 'Mô hình sinh học 3D',
        short: 'Mô hình 3D',
        category: 'Giáo cụ trực quan',
        icon: '🧬',
        specs: 'Mô hình chuỗi xoắn kép DNA, bán thân giải phẫu cơ thể người, tim – phổi – thận, cấu tạo tế bào và hoa',
        purpose: 'Minh họa không gian ba chiều của hệ cơ quan, cơ chế nhân đôi DNA và cấu trúc giải phẫu chi tiết.',
      },
      {
        id: 'cryo-storage',
        name: 'Thiết bị bảo quản mẫu vật',
        short: 'Bảo quản mẫu',
        category: 'Bảo quản lạnh',
        icon: '❄️',
        specs: 'Tủ lạnh âm sâu 2°C đến -20°C có đồng hồ nhiệt điện tử, kệ lọ tiêu bản kín khí và máy sấy tiêu bản',
        purpose: 'Giữ nguyên hình thái, cấu trúc tế bào và độ tươi của mẫu vật thực vật, động vật, vi sinh và hóa chất sinh học.',
      },
    ],
  },

  circuit: {
    subject: 'circuit',
    roomTitle: 'Phòng Lab Điện – Điện tử (Mạch điện)',
    environmentTag: 'Bàn cách điện ESD · Tiếp địa an toàn · Hút khói hàn',
    safetyNote: 'Ngắt nguồn trước khi thay đổi sơ đồ trên breadboard và bật hệ thống hút khói khi sử dụng mỏ hàn.',
    items: [
      {
        id: 'esd-bench',
        name: 'Bàn thực hành cách điện',
        short: 'Bàn cách điện',
        category: 'Nội thất Lab',
        icon: '🛡️',
        specs: 'Mặt thảm cao su chống tĩnh điện ESD, cầu dao chống giật RCCB, ổ cắm có tiếp địa riêng cho từng nhóm',
        purpose: 'Bảo vệ người học khỏi rò điện và ngăn tĩnh điện làm hỏng vi mạch nhạy cảm (IC, MOSFET, LED).',
      },
      {
        id: 'dc-psu',
        name: 'Nguồn điện điều chỉnh được',
        short: 'Nguồn DC',
        category: 'Cấp nguồn',
        icon: '🔋',
        specs: 'Nguồn tuyến tính DC 0–30V / 0–5A, màn hình LED hiển thị đồng thời U & I, bảo vệ quá dòng/ngắn mạch',
        purpose: 'Cung cấp điện áp ổn định, tinh chỉnh chính xác để kiểm tra đặc tuyến linh kiện và thử nghiệm mạch.',
      },
      {
        id: 'vom',
        name: 'Đồng hồ vạn năng (VOM)',
        short: 'Đồng hồ VOM',
        category: 'Đo kiểm',
        icon: '📟',
        specs: 'Đo AC/DC Volt, Ampe, Điện trở Ω, thông mạch buzzer, tụ điện và hệ số khuếch đại transistor hFE',
        purpose: 'Chẩn đoán lỗi hở mạch/ngắn mạch, đo giá trị điện trở, kiểm tra điện áp nguồn và chiều phân cực diode.',
      },
      {
        id: 'oscilloscope',
        name: 'Máy hiện sóng (Oscilloscope)',
        short: 'Hiện sóng',
        category: 'Phân tích xung',
        icon: '📈',
        specs: '2 kênh băng thông 100 MHz, lấy mẫu 1 GSa/s, que đo ×1/×10, màn hình hiển thị sóng sin, vuông, tam giác',
        purpose: 'Quan sát trực tiếp dạng sóng theo thời gian, đo tần số, biên độ, độ lệch pha và nhiễu tín hiệu.',
      },
      {
        id: 'breadboard',
        name: 'Board cắm mạch & Linh kiện điện tử',
        short: 'Breadboard',
        category: 'Lắp ráp mạch',
        icon: '🧩',
        specs: 'Breadboard 830 lỗ, dây nối Dupont, khay điện trở, tụ điện, cuộn cảm, LED, diode, transistor và IC 555/Op-Amp',
        purpose: 'Lắp thử nghiệm mạch nhanh không cần hàn, dễ thay đổi linh kiện và kiểm chứng nguyên lý mạch điện.',
      },
      {
        id: 'soldering',
        name: 'Mỏ hàn & Hệ thống hút khói hàn',
        short: 'Hàn & Hút khói',
        category: 'Gia công PCB',
        icon: '🔥',
        specs: 'Trạm hàn chỉnh nhiệt 200–450°C, bọt biển lau mũi, thiếc hàn không chì, ống hút khói lọc than hoạt tính',
        purpose: 'Hàn cố định linh kiện lên mạch in PCB và lọc sạch khói nhựa thông, bảo vệ an toàn hô hấp.',
      },
    ],
  },

  math: {
    subject: 'math',
    roomTitle: 'Phòng Lab Toán học (Math Lab)',
    environmentTag: 'Học tập trực quan · Bảng thông minh · Mô phỏng GeoGebra',
    safetyNote: 'Sắp xếp gọn gàng thước lớn, compa và quả cân sau khi thực hành đo đạc và lắp ráp khối đa diện.',
    items: [
      {
        id: 'geo-models',
        name: 'Bộ mô hình hình học không gian',
        short: 'Khối 3D',
        category: 'Hình học',
        icon: '🧊',
        specs: 'Khối lập phương, hình cầu, hình trụ, hình nón, hình chóp, lăng trụ, hình xuyến bằng acrylic trong suốt tháo lắp',
        purpose: 'Giúp học sinh nhìn thấu đỉnh, cạnh, mặt cắt, thể tích và chứng minh trực quan công thức không gian.',
      },
      {
        id: 'measure-tools',
        name: 'Dụng cụ đo đạc trực quan',
        short: 'Thước · Compa · Cân',
        category: 'Đo lường',
        icon: '📐',
        specs: 'Thước thẳng/ê-ke cỡ lớn, compa bảng gỗ chính xác, thước đo góc 180°, cân thăng bằng hai đĩa kèm bộ quả cân',
        purpose: 'Thực hành dựng hình chuẩn, ước lượng – kiểm chứng đại lượng góc, độ dài, diện tích và quan hệ đẳng thức.',
      },
      {
        id: 'smartboard',
        name: 'Bảng tương tác thông minh',
        short: 'Bảng tương tác',
        category: 'Trình chiếu',
        icon: '🖥️',
        specs: 'Màn hình cảm ứng đa điểm 75 inch 4K, bút vẽ quỹ đạo hàm số, lưới tọa độ Descartes và chia sẻ màn hình nhóm',
        purpose: 'Chữa bài trực quan, kéo thả điểm – vectơ trực tiếp trên lớp và minh họa phép biến hình phẳng/không gian.',
      },
      {
        id: 'geogebra-pc',
        name: 'Máy tính mô phỏng GeoGebra',
        short: 'PC GeoGebra',
        category: 'Phần mềm số',
        icon: '💻',
        specs: 'Trạm máy tính đồ họa tích hợp sẵn GeoGebra 3D, Desmos, bảng tính thống kê và công cụ mô phỏng xác suất',
        purpose: 'Vẽ đồ thị hàm số động, khảo sát tham số, dựng mặt tròn xoay và trực quan hóa bài toán giải tích.',
      },
    ],
  },

  astronomy: {
    subject: 'astronomy',
    roomTitle: 'Phòng Lab Khoa học Trái đất & Vũ trụ',
    environmentTag: 'Đài quan sát · Kho mẫu khoáng sản · Trạm khí tượng & Môi trường',
    safetyNote: 'Tuyệt đối không hướng kính thiên văn trực tiếp vào Mặt Trời khi chưa lắp kính lọc chuyên dụng.',
    items: [
      {
        id: 'telescope',
        name: 'Kính thiên văn khúc xạ/phản xạ',
        short: 'Kính thiên văn',
        category: 'Thiên văn học',
        icon: '🔭',
        specs: 'Khẩu độ 130mm, tiêu cự 900mm, chân đế xích đạo chống rung, bộ thị kính 10mm/25mm và kính lọc Mặt Trăng',
        purpose: 'Quan sát bề mặt Mặt Trăng, vành đai Sao Thổ, vệ tinh Sao Mộc và thực hành định vị chòm sao.',
      },
      {
        id: 'orrery',
        name: 'Mô hình Hệ Mặt Trời (Orrery)',
        short: 'Hệ Mặt Trời',
        category: 'Thiên văn học',
        icon: '🪐',
        specs: '8 hành tinh chuyển động trên quỹ đạo đồng tâm có đèn lõi Mặt Trời, tỷ lệ màu khí quyển và độ nghiêng trục',
        purpose: 'Minh họa chu kỳ quay, hiện tượng nhật thực – nguyệt thực, mùa trong năm và quy luật Kepler.',
      },
      {
        id: 'globe',
        name: 'Quả địa cầu địa lý – khí hậu',
        short: 'Quả địa cầu',
        category: 'Khoa học Trái đất',
        icon: '🌍',
        specs: 'Đường kính 40cm nghiêng đúng 23.5°, chia kinh – vĩ tuyến nổi, bản đồ địa hình lục địa và dòng hải lưu',
        purpose: 'Xác định tọa độ địa lý, múi giờ, đới khí hậu toàn cầu và chuyển động tự quay của Trái Đất.',
      },
      {
        id: 'minerals',
        name: 'Bộ mẫu Đất – Đá – Khoáng sản',
        short: 'Đá & Khoáng',
        category: 'Địa chất học',
        icon: '🪨',
        specs: '40+ mẫu đá magma, trầm tích, biến chất, tinh thể thạch anh, pirit, bazan, đất phù sa – đất đỏ kèm kính lúp',
        purpose: 'Nhận diện đặc tính vật lý (độ cứng, ánh kim, vết vạch) và tìm hiểu chu trình kiến tạo vỏ Trái Đất.',
      },
      {
        id: 'weather-station',
        name: 'Trạm quan trắc thời tiết mini',
        short: 'Trạm thời tiết',
        category: 'Khí tượng học',
        icon: '🌦️',
        specs: 'Chong chóng đo tốc độ gió (anemometer), cánh hướng gió, vũ lượng kế, cảm biến nhiệt – ẩm – áp suất & pin mặt trời',
        purpose: 'Thu thập dữ liệu khí tượng theo thời gian thực để phân tích xu hướng thời tiết và hiệu ứng nhà kính.',
      },
      {
        id: 'env-kit',
        name: 'Bộ kit kiểm tra Nước & Không khí',
        short: 'Kit Môi trường',
        category: 'Môi trường',
        icon: '🧪',
        specs: 'Máy đo pH, TDS, độ đục, oxy hòa tan (DO) trong nước và cảm biến bụi mịn PM2.5, CO₂, VOC trong không khí',
        purpose: 'Đánh giá chỉ số ô nhiễm nguồn nước, chất lượng không khí lớp học và thực hành dự án bảo vệ môi trường.',
      },
    ],
  },

  art: {
    subject: 'art',
    roomTitle: 'Xưởng Thực hành Mỹ thuật (Art Studio)',
    environmentTag: 'Đèn chuẩn màu CRI 95+ · Bồn rửa cọ · Thông gió lưu thông tốt',
    safetyNote: 'Đóng nắp dung môi vẽ dầu/sơn acrylic sau khi sử dụng và rửa sạch cọ tại bồn lắng màu chuyên dụng.',
    items: [
      {
        id: 'easel',
        name: 'Giá vẽ chữ A & Bục mẫu',
        short: 'Giá vẽ',
        category: 'Hội họa',
        icon: '🎨',
        specs: 'Giá vẽ gỗ thông/dẻ gai chỉnh độ cao linh hoạt, kẹp giữ toan chắc chắn, khay để bảng pha màu và cọ',
        purpose: 'Thực hành ký họa, vẽ tĩnh vật, chân dung, phong cảnh với tư thế chuẩn và góc nhìn đúng phối cảnh.',
      },
      {
        id: 'drafting-desk',
        name: 'Bàn vẽ rộng & Đèn chiếu chuẩn màu',
        short: 'Bàn vẽ CRI 95+',
        category: 'Thiết kế & Đèn',
        icon: '💡',
        specs: 'Mặt bàn nghiêng 0°–45° rộng rãi, hệ thống đèn LED quang phổ đầy đủ 5500K chuẩn màu CRI ≥ 95 không nhấp nháy',
        purpose: 'Đảm bảo tái tạo sắc độ chính xác tuyệt đối khi pha màu nước, gouache, màu bột và thiết kế đồ họa.',
      },
      {
        id: 'brush-sink',
        name: 'Bồn rửa cọ chuyên dụng',
        short: 'Bồn rửa cọ',
        category: 'Vệ sinh xưởng',
        icon: '🚰',
        specs: 'Chậu sâu chống bám sơn có bẫy lắng cặn màu bảo vệ đường ống, vòi cổ ngỗng linh hoạt và giá phơi cọ inox',
        purpose: 'Làm sạch cọ, bay pha màu và khay màu gọn gàng, thân thiện môi trường xưởng vẽ.',
      },
      {
        id: 'paper-cabinet',
        name: 'Tủ lưu trữ giấy & Toan vẽ',
        short: 'Tủ giấy / toan',
        category: 'Lưu trữ',
        icon: '🗂️',
        specs: 'Ngăn kéo dẹt khổ A1–A0 chống ẩm, kệ đứng xếp khung toan căng vải, kho bảo quản bài vẽ chưa khô',
        purpose: 'Giữ giấy vẽ, màu nước, tranh thành phẩm phẳng đẹp, không cong mép hay ẩm mốc.',
      },
      {
        id: 'pottery-zone',
        name: 'Khu vực nặn tượng & Gốm',
        short: 'Gốm & Điêu khắc',
        category: 'Tạo hình 3D',
        icon: '🏺',
        specs: 'Bàn xoay gốm điện điều tốc chân, bàn điêu khắc xoay 360°, đất sét tự nhiên, bộ dao gọt – vòng cắt và kệ phơi',
        purpose: 'Thực hành nặn tạo dáng bình gốm, phù điêu, tượng khối cơ bản và khám phá tỷ lệ điêu khắc.',
      },
      {
        id: 'ventilation',
        name: 'Hệ thống thông gió xưởng vẽ',
        short: 'Thông gió tốt',
        category: 'Môi trường',
        icon: '🌬️',
        specs: 'Quạt cấp khí tươi – hút mùi dung môi âm tường, cửa kính đón sáng tự nhiên hướng Bắc và rèm điều tiết',
        purpose: 'Giữ không khí studio luôn thông thoáng, hạn chế mùi sơn dầu, keo xịt cố định và bụi đất sét.',
      },
    ],
  },

  music: {
    subject: 'music',
    roomTitle: 'Phòng Lab Âm nhạc & Biểu diễn',
    environmentTag: 'Thiết kế tiêu âm – Cách âm · Thu âm & Phối khí chuyên nghiệp',
    safetyNote: 'Giữ âm lượng loa kiểm âm vừa phải khi đeo tai nghe thu âm và bảo quản dây đàn, phím piano tránh ẩm.',
    items: [
      {
        id: 'acoustic',
        name: 'Thiết kế tiêu âm & Cách âm',
        short: 'Tiêu âm · Cách âm',
        category: 'Kiến trúc âm học',
        icon: '🧱',
        specs: 'Tấm mút tiêu âm kim tự tháp, bass trap góc phòng, cửa cách âm ron kép và trần tán âm gỗ tự nhiên',
        purpose: 'Loại bỏ tiếng vang dội phòng, ngăn ồn lọt ra ngoài và đảm bảo độ trung thực khi thu âm – biểu diễn.',
      },
      {
        id: 'instruments',
        name: 'Nhạc cụ: Piano, Organ, Bộ gõ, Guitar',
        short: 'Kho nhạc cụ',
        category: 'Biểu diễn',
        icon: '🎹',
        specs: 'Piano cơ/điện 88 phím nặng, đàn organ học tập, bộ trống – cajon – tambourine, guitar acoustic và classic',
        purpose: 'Học thực hành cảm âm, đệm hát, đọc bản nhạc, hòa tấu ban nhạc và biểu diễn sân khấu nhỏ.',
      },
      {
        id: 'pa-system',
        name: 'Dàn âm thanh & Bàn trộn (Mixer)',
        short: 'Dàn âm thanh',
        category: 'Âm thanh sân khấu',
        icon: '🔊',
        specs: 'Cặp loa toàn dải công suất lớn, loa kiểm âm studio (monitor), mixer 12 kênh EQ số và amply xử lý vang',
        purpose: 'Khuếch đại rõ nét tiếng hát, nhạc cụ khi trình diễn nhóm và cân bằng dải tần trầm – trung – cao.',
      },
      {
        id: 'microphones',
        name: 'Hệ thống Micro thu âm & Biểu diễn',
        short: 'Micro studio',
        category: 'Thu âm',
        icon: '🎙️',
        specs: 'Micro condenser màng lớn kèm shockmount & màng lọc pop, micro dynamic không dây và chân boom vững chắc',
        purpose: 'Ghi giọng hát, thu tiếng guitar/bộ gõ sắc nét, hạn chế tạp âm nền và tiếng bật hơi.',
      },
      {
        id: 'daw-pc',
        name: 'Máy tính thu âm & Phối khí (DAW)',
        short: 'PC Thu âm',
        category: 'Sản xuất nhạc',
        icon: '🎧',
        specs: 'Máy tính cấu hình cao + Soundcard Audio Interface USB-C, MIDI controller, tai nghe kiểm âm và phần mềm DAW',
        purpose: 'Thu đa rãnh (multi-track), biên tập nhịp, phối khí nhạc nền, chỉnh hiệu ứng reverb/EQ và xuất bản nhạc.',
      },
    ],
  },

  cs: {
    subject: 'cs',
    roomTitle: 'Phòng Lab Tin học & Công nghệ',
    environmentTag: 'Máy trạm cấu hình cao · Mạng tốc độ lớn · Robot & In 3D',
    safetyNote: 'Không chạm đầu phun nóng của máy in 3D và ngắt cáp USB trước khi lắp lại mạch Arduino/micro:bit.',
    items: [
      {
        id: 'workstation',
        name: 'Hệ thống máy tính cấu hình cao & Mạng',
        short: 'PC & Mạng LAN',
        category: 'Hạ tầng CNTT',
        icon: '🖥️',
        specs: 'Máy trạm CPU đa nhân, RAM 32GB, GPU rời, màn hình kép IPS và hạ tầng mạng Gigabit LAN / Wi-Fi 6 tốc độ cao',
        purpose: 'Lập trình phần mềm, thiết kế đồ họa/CAD 3D, chạy mô phỏng thuật toán và học cộng tác thời gian thực.',
      },
      {
        id: 'projector',
        name: 'Màn hình trình chiếu trung tâm',
        short: 'Màn trình chiếu',
        category: 'Giảng dạy',
        icon: '📽️',
        specs: 'Màn chiếu điện/LED khổ lớn 100 inch sắc nét, chia sẻ không dây từ máy giáo viên và máy học sinh',
        purpose: 'Hiển thị trực tiếp mã nguồn, sơ đồ giải thuật, kết quả mô phỏng và phần thuyết trình dự án.',
      },
      {
        id: 'arduino-kit',
        name: 'Bộ kit Arduino, micro:bit & Robot',
        short: 'Arduino · Robot',
        category: 'Lập trình nhúng',
        icon: '🤖',
        specs: 'Bo mạch Arduino Uno, BBC micro:bit, cảm biến siêu âm/dò line/DHT, động cơ servo và khung xe robot tự hành',
        purpose: 'Thực hành IoT, lập trình điều khiển robot tránh vật cản, đọc dữ liệu cảm biến và dự án STEM.',
      },
      {
        id: 'printer-3d',
        name: 'Máy in 3D tạo mẫu nhanh',
        short: 'Máy in 3D',
        category: 'Chế tạo số',
        icon: '🖨️',
        specs: 'Khổ in 250×250×250mm, buồng kín an toàn, gia nhiệt bàn in tự động, cảm biến hết nhựa và sợi PLA sinh học',
        purpose: 'Biến bản vẽ thiết kế 3D thành mô hình vật lý, vỏ linh kiện robot và sản phẩm sáng chế thực tế.',
      },
    ],
  },
};

/**
 * Assigns a real subject equipment station directly to every Grade 1–12 level
 * so each level showcases and highlights its matching 3D equipment inside the lab room.
 */
export function getEquipmentForLevel(
  subject: LabSubjectId,
  grade: number,
  level: number,
): LabEquipmentItem {
  const items = LAB_FACILITIES[subject].items;
  // Deterministic spread across grades 1..12 and levels so all equipment appear prominently
  const idx = ((grade - 1) * 3 + (level - 1)) % items.length;
  return items[Math.max(0, idx)];
}
