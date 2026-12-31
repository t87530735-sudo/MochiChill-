/**
 * Full-site Vietnamese -> English DOM Translation Engine.
 * Safely translates all visible text nodes, placeholders, titles & aria-labels when language === 'en',
 * while storing the original Vietnamese strings in WeakMaps so switching back to 'vi' restores 100% cleanly.
 */

const EXACT_PHRASES: Array<[string, string]> = [
  // App / Navigation / Hub
  ['Thảo Cầm Viên', 'Saigon Zoo'],
  ['Thảo Cầm Viên Sài Gòn', 'Saigon Zoo & Botanical Gardens'],
  ['Tiện ích Chill', 'Chill Tools'],
  ['Góc Thư Giãn Đa Trò Chơi', 'Multi-Game Relaxing Hub'],
  ['Trò chơi', 'Games'],
  ['Thách đấu', 'Challenges'],
  ['Cập nhật', 'Updates'],
  ['Góp ý', 'Feedback'],
  ['Sự kiện', 'Events'],
  ['Cài đặt', 'Settings'],
  ['Cổng quản trị', 'Admin Portal'],
  ['Về Hub', 'Back to Hub'],
  ['Về Mobile Game', 'Back to Mobile Games'],
  ['Đóng menu', 'Close menu'],
  ['Đóng', 'Close'],
  ['Tất cả', 'All'],
  ['Đã ghim', 'Pinned'],
  ['Chơi ngay', 'Play Now'],
  ['Chơi ngẫu nhiên', 'Play Random'],
  ['Tìm nhanh trò chơi...', 'Search games...'],
  ['Điểm danh', 'Check In'],
  ['Đã điểm danh', 'Checked In'],
  ['Sáng', 'Light'],
  ['Dịu mắt', 'Calm'],
  ['Tối', 'Dark'],
  ['Mưa rơi', 'Rain'],
  ['Sóng biển', 'Ocean Waves'],
  ['Nền: Tắt', 'Ambient: Off'],
  ['Tắt', 'Off'],
  ['Lưu', 'Save'],
  ['Hủy', 'Cancel'],
  ['Xóa', 'Delete'],
  ['Gửi', 'Send'],
  ['Tiếp tục', 'Continue'],
  ['Bắt đầu', 'Start'],
  ['Chơi lại', 'Play Again'],
  ['Quay lại', 'Back'],
  ['Mở', 'Open'],
  ['Thoát', 'Exit'],
  ['Rời', 'Leave'],
  ['Xong', 'Done'],
  ['Áp dụng', 'Apply'],
  ['Chia sẻ', 'Share'],
  ['Tải xuống', 'Download'],
  ['Tìm kiếm', 'Search'],
  ['Chọn', 'Select'],
  ['Đang tải...', 'Loading...'],
  ['Đang chơi', 'Playing'],
  ['Chúc mừng!', 'Congratulations!'],
  ['Chiến thắng!', 'Victory!'],
  ['Thử lại', 'Try Again'],
  ['Cấp độ', 'Level'],
  ['Điểm số', 'Score'],
  ['Điểm cao', 'High Score'],
  ['Thời gian', 'Time'],
  ['Âm thanh', 'Sound'],
  ['Âm lượng', 'Volume'],
  ['Âm lượng tổng', 'Master Volume'],
  ['Ngôn ngữ', 'Language'],
  ['Tiếng Việt', 'Vietnamese'],
  ['Tiếng Anh', 'English'],
  ['Giao diện', 'Theme'],
  ['Hình nền tùy chỉnh', 'Custom Wallpapers'],
  ['Tắt nền', 'No wallpaper'],
  ['Cài đặt MochiChill', 'MochiChill Settings'],
  ['Kho Skin', 'Skin Store'],
  ['Cửa hàng', 'Shop'],
  ['Túi đồ', 'Inventory'],
  ['Ba lô', 'Backpack'],
  ['Hồ sơ', 'Profile'],
  ['Bảng xếp hạng', 'Leaderboard'],
  ['BXH', 'Ranking'],
  ['Hướng dẫn', 'Guide'],
  ['Nhiệm vụ', 'Quests'],
  ['Hoàn thành', 'Completed'],
  ['Chưa hoàn thành', 'Incomplete'],
  ['Miễn phí', 'Free'],
  ['Đã sở hữu', 'Owned'],
  ['Đang trang bị', 'Equipped'],
  ['Trang bị', 'Equip'],
  ['Mua ngay', 'Buy Now'],
  ['Phần thưởng', 'Rewards'],
  ['Tạo phòng', 'Create Room'],
  ['Vào phòng', 'Join Room'],
  ['Mã phòng', 'Room Code'],
  ['Mật khẩu', 'Password'],
  ['Trực tuyến', 'Online'],
  ['Ngoại tuyến', 'Offline'],
  ['Người chơi', 'Players'],
  ['Đồng đội', 'Teammates'],
  ['Bình chọn', 'Vote'],
  ['Đăng nhập', 'Sign In'],
  ['Đăng xuất', 'Sign Out'],
  ['Phòng thí nghiệm', 'Science Lab'],
  ['Phòng lab Vật lý', 'Physics Lab'],
  ['Phòng lab Hóa học', 'Chemistry Lab'],
  ['Phòng lab Sinh học', 'Biology Lab'],
  ['Phòng Lab Điện – Điện tử', 'Electronics Lab'],
  ['Phòng Lab Toán học', 'Math Lab'],
  ['Phòng Lab Khoa học Trái đất & Vũ trụ', 'Earth & Space Lab'],
  ['Xưởng thực hành Mỹ thuật', 'Art Studio'],
  ['Phòng Lab Âm nhạc & Biểu diễn', 'Music & Performance Lab'],
  ['Phòng Lab Tin học & Công nghệ', 'CS & Robotics Lab'],
  ['Bảng tuần hoàn hóa học', 'Periodic Table'],

  // Saigon Zoo UI & Controls
  ['Cổng Nguyễn Bỉnh Khiêm', 'Nguyen Binh Khiem Gate'],
  ['Đền Thờ Vua Hùng', 'Hung Kings Temple'],
  ['Thung Lũng Mèo Lớn', 'Big Cat Valley'],
  ['Đảo Thảo Nguyên & Voi', 'Savanna & Elephant Island'],
  ['Đảo Khỉ & Vượn', 'Monkey & Gibbon Island'],
  ['Đầm Bò Sát & Chim Nước', 'Reptile & Wetland Lagoon'],
  ['Vườn Bách Thảo & Hồ Sen', 'Botanical Garden & Lotus Pond'],
  ['Khu Vườn Trẻ Em', 'Kids Petting Zoo'],
  ['Nhà Kính Nhiệt Đới & Vườn Bướm', 'Tropical Glasshouse & Butterfly Garden'],
  ['Viện Bảo tàng Lịch sử TP.HCM', 'HCMC History Museum'],
  ['Quầy Nước Mía & Thức Ăn', 'Sugarcane & Feed Kiosk'],
  ['Quầy Nước Hồ Sen', 'Lotus Pond Kiosk'],
  ['Chuồng Sư Tử & Hổ', 'Lion & Tiger Enclosure'],
  ['Chuồng Hồng Hạc & Rùa', 'Flamingo & Tortoise Enclosure'],
  ['Chuồng Voi & Hươu Cao Cổ', 'Elephant & Giraffe Enclosure'],
  ['Chuồng Cừu & Ngựa Pony', 'Sheep & Pony Enclosure'],
  ['Chuồng Capybara & Thỏ', 'Capybara & Bunny Enclosure'],
  ['Khám phá', 'Explore'],
  ['Sáng sớm', 'Early Morning'],
  ['Trưa nắng', 'Midday Sun'],
  ['Chiều tà', 'Golden Sunset'],
  ['Cả ngày', 'All Day'],
  ['Trời quang', 'Clear Sky'],
  ['Mưa rào Sài Gòn', 'Saigon Rain Shower'],
  ['Thể lực', 'Stamina'],
  ['Nhiệt độ', 'Temp'],
  ['Đi bộ', 'On Foot'],
  ['Chụp ảnh', 'Photo Mode'],
  ['Bấm chụp', 'Snap Photo'],
  ['Điện thoại', 'Phone'],
  ['Bản đồ', 'Map'],
  ['Bản đồ nhỏ', 'Minimap'],
  ['Góc nhìn', 'Camera View'],
  ['Góc thứ 3', '3rd Person'],
  ['Góc thứ 1', '1st Person'],
  ['Toàn cảnh', 'Overview'],
  ['Phóng to', 'Zoom In'],
  ['Thu nhỏ', 'Zoom Out'],
  ['Ngồi ghế đá', 'Sit on Stone Bench'],
  ['Đứng dậy', 'Stand Up'],
  ['Tương tác', 'Interact'],
  ['Cho ăn', 'Feed'],
  ['Vẫy tay', 'Wave'],
  ['Vuốt ve', 'Pet'],
  ['Đang cầm trên tay', 'Holding in Hand'],
  ['Dùng', 'Use'],
  ['Cất', 'Put Away'],
  ['Trò chuyện trực tiếp', 'Live Chat'],
  ['Tin nhắn', 'Messages'],
  ['Chưa có tin nhắn...', 'No messages yet...'],
  ['Nhập tin nhắn...', 'Type a message...'],
  ['Thư mục Skin', 'Skin Folder'],
  ['Skin & Tên', 'Skin & Name'],
  ['Du khách', 'Visitor'],
  ['Bác Bảo Vệ', 'Park Guard'],
  ['Hướng Dẫn Viên', 'Tour Guide'],
  ['Nhóm Học Sinh', 'School Group'],
  ['Nhiếp Ảnh Gia', 'Photographer'],
  ['Cô Bán Nước Mía', 'Sugarcane Vendor'],
  ['Khỉ Con Tinh Nghịch', 'Mischievous Monkey'],
  ['Bảo tàng', 'Museum'],
  ['Quầy nước', 'Drink Kiosk'],
  ['Mái che mưa', 'Rain Shelter'],
  ['Trạm nước mát', 'Water Fountain'],
  ['Nhà vệ sinh', 'Restroom'],

  // Animals & Flora
  ['Hổ Bengal', 'Bengal Tiger'],
  ['Hổ Bengal Trắng', 'White Bengal Tiger'],
  ['Sư Tử Châu Phi', 'African Lion'],
  ['Báo Hoa Mai', 'Clouded Leopard'],
  ['Báo Đen', 'Black Panther'],
  ['Voi Châu Á', 'Asian Elephant'],
  ['Hươu Cao Cổ', 'Giraffe'],
  ['Hà Mã', 'Hippopotamus'],
  ['Hươu Sao', 'Spotted Deer'],
  ['Nai Rừng', 'Sambar Deer'],
  ['Khỉ Đuôi Dài', 'Macaque'],
  ['Vượn Má Vàng', 'Golden-Cheeked Gibbon'],
  ['Đười Ươi Borneo', 'Bornean Orangutan'],
  ['Cá Sấu Hoa Cà', 'Saltwater Crocodile'],
  ['Rùa Cạn Núi', 'Asian Forest Tortoise'],
  ['Hồng Hạc', 'Pink Flamingo'],
  ['Bồ Nông Chân Xám', 'Spot-Billed Pelican'],
  ['Giang Sen', 'Painted Stork'],
  ['Trăn Gấm', 'Reticulated Python'],
  ['Đại Thụ Dầu Cổ', 'Ancient Oil Tree'],
  ['Phong Lan Nhiệt Đới', 'Tropical Orchid'],
  ['Xương Rồng Cổ', 'Giant Cactus'],
  ['Sen Hồng & Súng Tím', 'Pink Lotus & Water Lily'],
  ['Capybara Siêu Chill', 'Chill Capybara'],
  ['Hươu Sao Con', 'Baby Spotted Deer'],
  ['Thỏ Trắng Petting Zoo', 'Petting Zoo White Bunny'],
  ['Cừu Bông', 'Fluffy Sheep'],
  ['Ngựa Lùn Pony', 'Miniature Pony'],

  // Rarity & Temperament
  ['Phổ thông', 'Common'],
  ['Hiếm', 'Rare'],
  ['Quý hiếm', 'Epic'],
  ['Huyền thoại', 'Legendary'],
  ['Thân thiện', 'Friendly'],
  ['Tò mò', 'Curious'],
  ['Vui vẻ', 'Happy'],
  ['Hóa thạch sống', 'Living Fossil'],

  // Foods & Items
  ['Chuối tiêu', 'Sweet Banana'],
  ['Cà rốt', 'Carrot'],
  ['Cỏ khô', 'Dry Hay'],
  ['Cá tươi', 'Fresh Fish'],
  ['Thịt tươi', 'Fresh Meat'],
  ['Nước mía', 'Sugarcane Juice'],
  ['Nước suối mát', 'Cold Water'],
  ['Bánh tráng', 'Rice Paper Snack'],
  ['Kẹo bông gòn', 'Cotton Candy'],
  ['Kem ốc quế', 'Ice Cream Cone'],
  ['Trà sữa', 'Bubble Tea'],
  ['Dưa hấu', 'Watermelon'],
  ['Táo đỏ', 'Red Apple'],
  ['Áo mưa', 'Rain Poncho'],
  ['Ô che nắng', 'Sun Umbrella'],
  ['Mũ tai bèo', 'Bucket Hat'],

  // Common phrases in ZooSmartphone & modals
  ['Gọi bạn ở ngã ba...', 'Chat with players...'],
  ['Bảng điểm Photo Hunt', 'Photo Hunt Leaderboard'],
  ['Bưu thiếp bạn bè chia sẻ:', 'Postcards shared by friends:'],
  ['Pin mưa', 'Rain Pin'],
  ['Cho nước', 'Share Water'],
  ['Gửi ảnh', 'Send Photo'],
  ['Mái che mưa gần đây', 'Nearby rain shelter'],
  ['Chạm vật phẩm trên ba lô 3D để cầm trên tay!', 'Tap a 3D item in your backpack to hold it!'],
  ['Đưa tay lại gần vật phẩm để chọn', 'Move hand near an item to select'],
  ['Đã lấy', 'Equipped'],
  ['vào tay 3D', 'in 3D hand'],
  ['Phòng công viên tự động', 'Auto-connected Public Server'],
  ['Đã kết nối', 'Connected'],
  ['Đang kết nối...', 'Connecting...'],
  ['người online', 'online'],

  // Game Hub & Categories / Descriptions
  ['Relaxing Game', 'Relaxing Games'],
  ['Mobile Game', 'Mobile Games'],
  ['Multiplayer Game', 'Multiplayer Games'],
  ['2–4 người · Cá Ngựa, UNO, Snake vs Worm...', '2–4 players · Ludo, UNO, Snake vs Worm...'],
  ['Block Blast · Paper.io 2 · Fruit Merge...', 'Block Blast · Paper.io 2 · Fruit Merge...'],
  ['Relaxing · Mobile · Multiplayer', 'Relaxing · Mobile · Multiplayer'],
  ['Tạo phòng & đặc quyền 30s', 'Rooms & 30s Arena'],
  ['Cây phiên bản & hình nền', 'Version Tree & Wallpapers'],
  ['Đề xuất & tiến độ phát triển', 'Suggestions & Roadmap'],
  ['Cuộc thi 2027 & kho skin', '2027 Contest & Skins'],
  ['Ngôn ngữ · Giao diện · Âm lượng · Widget', 'Language · Theme · Volume · Widget'],
  ['5 mục chính', '5 main sections'],
  ['Điểm mùa', 'Season Score'],
  ['Chuỗi ngày liên tiếp', 'Daily Streak'],
  ['Hạng BXH', 'Rank'],
  ['ngày', 'days'],
  ['Mở khóa', 'Unlock'],
  ['Đã mở khóa', 'Unlocked'],
  ['Chưa mở khóa', 'Locked'],
  ['Thất bại', 'Failed'],
  ['Chính xác', 'Correct'],
  ['Sai rồi', 'Incorrect'],
  ['Câu hỏi tiếp theo', 'Next Question'],
  ['Kết quả', 'Results'],
  ['Tổng điểm', 'Total Score'],
  ['Kiểm tra', 'Check'],
  ['Đặt lại', 'Reset'],
  ['Mẹo', 'Tip'],
  ['Gợi ý', 'Hint'],
  ['Bật', 'On'],
  ['Chế độ', 'Mode'],
  ['Dễ', 'Easy'],
  ['Trung bình', 'Medium'],
  ['Khó', 'Hard'],
  ['Nhân vật', 'Character'],
  ['Tên hiển thị', 'Display Name'],
  ['Gửi tin nhắn', 'Send Message'],
  ['Bình luận', 'Comments'],
  ['Thích', 'Like'],
  ['Yêu thích', 'Favorites'],
  ['Tất cả khu vực', 'All Zones'],
  ['Chỉ đường', 'Navigate'],
  ['Đang đến', 'On the way'],
  ['Khoảng cách', 'Distance'],
  ['Báo cáo', 'Report'],
  ['Sao chép', 'Copy'],
  ['Đã sao chép', 'Copied'],
  ['Lỗi kết nối', 'Connection error'],
  ['Đang lưu...', 'Saving...'],
  ['Đã lưu', 'Saved'],
  ['Thông báo', 'Notice'],
  ['Cảnh báo', 'Warning'],
  ['Thành công', 'Success'],

  // 3-Tier Room System & Autonomous Ethology AI
  ['Phòng riêng', 'Private Room'],
  ['Phòng chung', 'Shared Room'],
  ['Phòng công cộng', 'Public Room'],
  ['Hiệu năng thấp', 'Low Performance'],
  ['Không mời', 'No Invite'],
  ['Mật khẩu (nếu phòng riêng)', 'Password (if private)'],
  ['Tạo Phòng Riêng / Chung / 24P', 'Create Private / Shared / 24P Room'],
  ['Đổi / Tạo Phòng (Riêng · Chung · 24P)', 'Switch / Create Room (Private · Shared · 24P)'],
  ['Sảnh Công Cộng Thảo Cầm Viên (24P)', 'Saigon Zoo Public Hall (24P)'],
  ['Phòng công cộng 24 người không hỗ trợ mời người khác.', 'Public 24-player rooms do not allow invites.'],
  ['⚡ Công cộng 24P · Hiệu năng thấp · Không mời', '⚡ Public 24P · Low Perf · No Invite'],
  ['🔒 Phòng riêng 2–10P · Có mật khẩu', '🔒 Private 2–10P · Password Protected'],
  ['🔓 Phòng chung 2–10P · Không mật khẩu', '🔓 Shared 2–10P · Open Access'],
  ['Co-op & Phòng nhiều người', 'Co-op & Multiplayer Rooms'],
  ['Vào phòng dạo chơi thật', 'Enter Live Park Room'],
  ['Mật khẩu phòng riêng không đúng!', 'Incorrect private room password!'],
  ['Độ no', 'Fullness'],
  ['Năng lượng', 'Energy'],

  // Update Tree & Releases
  ['Cây cập nhật', 'Update Tree'],
  ['5 cập nhật mới nhất', '5 Latest Updates'],
  ['Các bản cập nhật mới nhất', 'Latest Updates'],
  ['Sơ đồ nhánh phát triển', 'Development Branch Tree'],
  ['bản cập nhật', 'updates'],
  ['Cuộn xuống xem toàn bộ lịch sử', 'Scroll down for full history'],
  ['Toàn bộ cập nhật từ trước tới giờ', 'Complete update history'],
  ['bản cũ hơn', 'older releases'],
  ['Giao diện & UX', 'UI & UX'],
  ['Tính năng', 'Features'],
  ['Bản AI mới', 'New AI Drop'],
  ['Tối ưu 144 FPS, giảm giật lag WebGL & làm mới Cây cập nhật', '144 FPS Optimization, WebGL Lag Fix & Update Tree Refresh'],
  ['Gom cụm rừng cây ngoại vi, 5 khu chuồng và nhà kính vào GPU InstancedMesh, tiết chế cập nhật bóng đổ và loại bỏ blur đè canvas giúp khung hình mượt vượt trội.', 'Batched outer forest groves, 5 enclosures, and the glasshouse into GPU InstancedMesh, throttled shadow updates, and removed canvas backdrop blurs for silky FPS.'],
  ['Gộp rừng cây Dầu/Sao, hàng rào chuồng và vườn bướm vào GPU InstancedMesh giảm hàng nghìn draw call', 'Batched outer trees, enclosure fences, and the butterfly garden into GPU InstancedMesh to cut thousands of draw calls'],
  ['Tiết chế cập nhật bản đồ bóng đổ 1024px và giới hạn luồng tải GLB song song chống khựng khung hình', 'Throttled 1024px shadow map updates and capped concurrent GLB loading to eliminate frame stutters'],
  ['Chống re-render HUD dư thừa khi đứng yên và bỏ lớp làm mờ nền đè trực tiếp lên WebGL', 'Prevented redundant HUD React re-renders while idle and removed expensive backdrop blur layers over WebGL'],
  ['Cập nhật Cây cập nhật đầy đủ các mốc phát triển mới nhất kèm bộ lọc nhánh tiện lợi', 'Refreshed the Update Tree with all latest milestones and category branch filters'],
  ['Phòng 3 cấp (Riêng · Chung · Công cộng 24P) & AI Tập tính 28 Loài', '3-Tier Rooms (Private · Shared · Public 24P) & 28-Species Ethology AI'],
  ['Chọn tạo phòng riêng có mật khẩu, phòng chung 2–10 người hoặc sảnh công cộng 24 người hiệu năng thấp, cùng hệ thống tập tính ăn uống tự động cho mọi loài.', 'Create password-protected private rooms, open shared 2–10P rooms, or join the 24P low-performance public hall alongside autonomous species feeding & drinking AI.'],
  ['Phòng Riêng có mật khẩu (2–10 người), Phòng Chung mở (2–10 người) & Công cộng 24P không mời', 'Password Private rooms (2–10P), Open Shared rooms (2–10P) & No-Invite Public 24P halls'],
  ['Chế độ Hiệu năng thấp tự động tối ưu DPR, tầm nhìn và tắt chi tiết cỏ rậm để chơi đông người mượt hơn', 'Low-Performance mode automatically tunes DPR, draw distance, and decorative foliage for smooth 24P rooms'],
  ['28 loài động – thực vật tự tuần tra, đến máng ăn thức ăn, uống nước hồ và đầm bùn theo sinh lý thật', 'All 28 animal & flora species patrol, eat at feeders, drink at pools, and wallow by natural rhythms'],
  ['Điều phối Gemini Ethology AI đồng bộ thời gian thực thanh Độ no, Độ khát và Năng lượng của từng loài', 'Gemini Ethology AI syncs real-time Fullness, Thirst, and Energy meters per species'],
  ['Tương tác AI 3D mọi loài, Ghế đá ngồi nghỉ, Kho Skin, Chat thật & 100% Tiếng Anh', '3D AI Interaction, Stone Benches, Skin Folder, Live Chat & 100% English'],
  ['Mở rộng tương tác thế giới mở: trò chuyện AI với toàn bộ loài vật, ngồi ghế đá hồi thể lực, chọn kho skin theo độ tuổi, chat tự do nhiều người chơi và dịch trọn vẹn Tiếng Anh.', 'Interact via 3D AI with every species, rest on stone benches, pick age-diverse skins, chat freely in multiplayer, and switch the full site to 100% English.'],
  ['Tích hợp AI & tương tác 3D trực tiếp với tất cả 28 loài (vẫy tay, cho ăn, phản hồi hoạt ảnh)', 'Live 3D AI interaction across all 28 species (wave, feed, and animated 3D responses)'],
  ['Thêm 12 ghế đá granite khắp công viên có thể ngồi nghỉ phục hồi thể lực và hạ nhiệt', 'Added 12 granite stone benches across the park to sit, rest, and cool down'],
  ['Kho Skin nhiều mẫu nam/nữ từ học sinh đến thanh thiếu niên kèm đặt tên nhân vật hiển thị 3D', 'Multi-age male & female skin folder from students to young adults with custom 3D nameplates'],
  ['Tự động kết nối server multiplayer, Chat văn bản tự do trực tiếp & dịch 100% sang Tiếng Anh', 'Auto-connected multiplayer server, live free-text chat, and full 100% English translation'],
  ['Thảo Cầm Viên 3D Góc Nhìn Thứ Nhất & Hệ Thống Model 3D PBR', 'First-Person Saigon Zoo 3D & Full PBR 3D Models'],
  ['Nâng cấp toàn diện bản đồ Thảo Cầm Viên với kho model PBR GLB cho động vật, NPC, người chơi, cột đèn, cây cối, thác nước, nhà kính bướm cùng Balo/Điện thoại 3D.', 'Upgraded Saigon Zoo with PBR GLB models for animals, NPCs, players, streetlamps, trees, waterfalls, the butterfly conservatory, plus 3D Backpack and Smartphone.'],
  ['Áp dụng model 3D PBR GLB đồng bộ cho động vật, NPC, nhân vật người chơi, cây cối, ghế băng & quầy nước', 'Applied PBR GLB models to animals, NPCs, player avatars, trees, benches, and kiosks'],
  ['Chế độ 3D Góc nhìn thứ nhất với Balo mở lấy đồ và Điện thoại thông minh cầm tay', 'Added First-Person 3D mode with interactive open Backpack and handheld Smartphone'],
  ['Mở rộng 5 khu chuồng mới và Nhà kính Nhiệt đới cùng đàn 34 bướm vỗ cánh', 'Added 5 new fenced enclosures and a Tropical Glasshouse with 34 animated butterflies'],
];

// Sort longest first so multi-word phrases translate before shorter substrings
const SORTED_PHRASES = [...EXACT_PHRASES].sort((a, b) => b[0].length - a[0].length);

// Regex patterns for dynamic Vietnamese sentences
const PATTERN_RULES: Array<[RegExp, string]> = [
  [/(\d+)\s*người\s*online/gi, '$1 online'],
  [/(\d+)\s*loài/gi, '$1 species'],
  [/(\d+)\s*khu/gi, '$1 zones'],
  [/(\d+)\s*nhiệm vụ/gi, '$1 quests'],
  [/(\d+)\s*điểm/gi, '$1 pts'],
  [/(\d+)\s*xu/gi, '$1 coins'],
  [/(\d+)\s*ngày/gi, '$1 days'],
  [/(\d+)\s*giây/gi, '$1s'],
  [/(\d+)\s*phút/gi, '$1m'],
  [/Phòng\s+([A-Z0-9]+)/g, 'Room $1'],
  [/đã vào Thảo Cầm Viên!/g, 'joined Saigon Zoo!'],
  [/đã tham gia dạo chơi Thảo Cầm Viên!/g, 'joined Saigon Zoo!'],
  [/đã rời công viên\./g, 'left the park.'],
  [/đổi tên thành\s+/g, 'renamed to '],
  [/vừa tiếp nước mát cho bạn/g, 'just shared cool water with you'],
  [/Bưu thiếp mới từ\s+/g, 'New postcard from '],
  [/đã ghim:/g, 'pinned:'],
  [/Chưa có\s+/g, 'No '],
  [/Không thể\s+/g, 'Unable to '],
  [/Vui lòng\s+/g, 'Please '],
  [/Nhấn\s+/g, 'Press '],
  [/Chạm\s+/g, 'Tap '],
  [/Đang ở:\s*/g, 'At: '],
  [/Cách\s+(\d+)\s*m/g, '$1m away'],
];

const HAS_VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/;

export function translateTextViToEn(input: string): string {
  if (!input || !HAS_VIETNAMESE.test(input)) return input;
  let out = input;
  for (const [vi, en] of SORTED_PHRASES) {
    if (out.includes(vi)) {
      out = out.split(vi).join(en);
    }
  }
  for (const [re, rep] of PATTERN_RULES) {
    out = out.replace(re, rep);
  }
  return out;
}

const originalTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Record<string, string>>();
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT', 'CANVAS', 'SVG', 'PATH', 'VIDEO', 'AUDIO']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];

function shouldSkipNode(node: Node): boolean {
  let p = node.parentElement;
  while (p) {
    if (SKIP_TAGS.has(p.tagName) || p.getAttribute('data-no-translate') === 'true') {
      return true;
    }
    p = p.parentElement;
  }
  return false;
}

function translateTextNode(node: Text): void {
  if (shouldSkipNode(node)) return;
  const cur = node.nodeValue ?? '';
  if (!cur.trim()) return;
  if (!originalTextMap.has(node)) {
    if (!HAS_VIETNAMESE.test(cur)) return;
    originalTextMap.set(node, cur);
  }
  const orig = originalTextMap.get(node) ?? cur;
  const next = translateTextViToEn(orig);
  if (next !== cur) {
    node.nodeValue = next;
  }
}

function restoreTextNode(node: Text): void {
  const orig = originalTextMap.get(node);
  if (orig !== undefined && node.nodeValue !== orig) {
    node.nodeValue = orig;
  }
}

function translateElementAttrs(el: Element): void {
  if (el.getAttribute('data-no-translate') === 'true') return;
  for (const attr of TRANSLATABLE_ATTRS) {
    const cur = el.getAttribute(attr);
    if (!cur) continue;
    let map = originalAttrMap.get(el);
    if (!map) {
      map = {};
      originalAttrMap.set(el, map);
    }
    if (!(attr in map)) {
      if (!HAS_VIETNAMESE.test(cur)) continue;
      map[attr] = cur;
    }
    const next = translateTextViToEn(map[attr]);
    if (next !== cur) el.setAttribute(attr, next);
  }
}

function restoreElementAttrs(el: Element): void {
  const map = originalAttrMap.get(el);
  if (!map) return;
  for (const [attr, orig] of Object.entries(map)) {
    if (el.getAttribute(attr) !== orig) {
      el.setAttribute(attr, orig);
    }
  }
}

function walkTree(root: Node, mode: 'en' | 'vi'): void {
  if (root.nodeType === Node.TEXT_NODE) {
    if (shouldSkipNode(root)) return;
    if (mode === 'en') translateTextNode(root as Text);
    else restoreTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (SKIP_TAGS.has(el.tagName)) return;
    if (mode === 'en') translateElementAttrs(el);
    else restoreElementAttrs(el);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      if (node.nodeType === Node.ELEMENT_NODE && SKIP_TAGS.has((node as Element).tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let cur: Node | null = walker.nextNode();
  while (cur) {
    if (cur.nodeType === Node.TEXT_NODE) {
      if (mode === 'en') translateTextNode(cur as Text);
      else restoreTextNode(cur as Text);
    } else if (cur.nodeType === Node.ELEMENT_NODE) {
      if (mode === 'en') translateElementAttrs(cur as Element);
      else restoreElementAttrs(cur as Element);
    }
    cur = walker.nextNode();
  }
}

let activeObserver: MutationObserver | null = null;
let currentMode: 'vi' | 'en' = 'vi';
let isMutating = false;

export function applyGlobalLanguageTranslation(lang: 'vi' | 'en'): void {
  currentMode = lang;
  document.documentElement.lang = lang;

  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }

  isMutating = true;
  try {
    walkTree(document.body, lang);
  } finally {
    isMutating = false;
  }

  if (lang === 'en') {
    document.title = translateTextViToEn(document.title) || 'MochiChill - Multi-Game Relaxing Hub';
    activeObserver = new MutationObserver((mutations) => {
      if (isMutating || currentMode !== 'en') return;
      isMutating = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
            const tNode = m.target as Text;
            const val = tNode.nodeValue ?? '';
            if (val && HAS_VIETNAMESE.test(val) && !shouldSkipNode(tNode)) {
              originalTextMap.set(tNode, val);
              translateTextNode(tNode);
            }
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            const el = m.target as Element;
            if (!SKIP_TAGS.has(el.tagName)) translateElementAttrs(el);
          } else if (m.type === 'childList') {
            for (let i = 0; i < m.addedNodes.length; i++) {
              walkTree(m.addedNodes[i], 'en');
            }
          }
        }
      } finally {
        isMutating = false;
      }
    });
    activeObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRS,
    });
  } else {
    document.title = 'MochiChill - Góc Thư Giãn Đa Trò Chơi';
  }
}
