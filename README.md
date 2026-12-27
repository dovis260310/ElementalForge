# Elemental Forge · Thung Lũng Nhật Quang

Game nhập vai góc nhìn thứ nhất trên web. Khung cảnh 3D kết hợp ảnh toàn cảnh, thảm cỏ chuyển động và nhân vật dạng ảnh xoay theo góc nhìn. Thử phối nguyên tố, rèn phép rồi chiến đấu qua năm đợt quái trong một đấu trường. Có chế độ chơi một mình và phòng bạn bè 2–4 người.

## Chơi ngay trên máy

Mở [ElementalForge-Sunvale.html](play/ElementalForge-Sunvale.html) trên GitHub, chọn **Download raw file** rồi mở tệp đã tải bằng Chrome hoặc Edge có WebGL 2. Bản này chơi đơn ngoại tuyến. Để chơi cùng bạn bè, chạy máy chủ theo hướng dẫn bên dưới.

![Niệm phép trong Thung Lũng Nhật Quang](play/ElementalForge-Casting.jpg)

## Đồ họa trên trình duyệt

Chọn **Tự động** để game điều chỉnh độ phân giải và mật độ cỏ theo thời gian dựng khung hình. Các mức **Nhẹ**, **Cân bằng** và **Cao** cho phép giữ cố định chất lượng. Nếu máy nóng hoặc thao tác chậm, thử **Nhẹ**. Game ghi nhớ lựa chọn khi trình duyệt cho phép.

Ở đợt 5, vòng đỏ bên ngoài đánh dấu vùng nguy hiểm. Hãy ra ngoài trước khi vòng sáng bên trong chạm mép. Dòng cảnh báo biến mất khi bạn đã đứng ở chỗ an toàn.

![Chúa sơn lâm chuẩn bị tung đòn](play/ElementalForge-Boss.jpg)

## Chạy game

Cần Node.js 24, npm và trình duyệt có WebGL 2. Chạy ở thư mục gốc.

```sh
npm ci
npm run build
npm start
```

Mở http://127.0.0.1:2567/. Trên cùng máy có thể mở hai tab, chọn **Tạo phòng** ở tab thứ nhất và **Vào phòng** ở tab thứ hai. Nhấn mã phòng để sao chép. Chủ phòng bấm **Bắt đầu đợt** khi cả nhóm đã sẵn sàng.

Muốn chơi đơn không cần server, mở trực tiếp `apps/client/dist/ElementalForge.html` sau khi build. Bản file ẩn hai nút chơi mạng. Sách phép solo lưu trong trình duyệt nếu được cho phép. Tiến độ trận và đồ trong túi chỉ tồn tại trong phiên.

## Điều khiển

- Nhấn **Enter** hoặc **Bắt đầu đợt**. Dùng **WASD** để di chuyển theo hướng nhìn. **Q/E** hoặc mũi tên trái/phải để xoay, mũi tên lên/xuống để tiến/lùi.
- **Chuột trái** niệm 0,25 giây rồi phóng theo hướng ngắm hiện tại. Giữ để bắn liên tiếp. Tâm vàng báo có quái trong tầm. Bạn có thể bắn cả khi tâm trắng, kể cả ở trại. Bắn trượt vẫn tốn mana. Khi bắt đầu đợt mới, mana đầy lại.
- **Giữ chuột phải** để nhìn gần và giảm độ nhạy khi xoay. Bấm trái trong lúc giữ phải để bắn. Nhấn **Esc** để nhả chuột. Nếu trình duyệt chặn khóa chuột, giữ và kéo trên cảnh để xoay.
- Bộc phá có thể nổ trên mặt đất. Liên kích cần trúng quái đầu tiên. Làn sóng luôn tỏa quanh người niệm. Giữ **Space** nếu muốn tự động chọn mục tiêu. Radar hiển thị quái theo hướng nhìn.
- Trên màn hình cảm ứng, kéo cần trái để di chuyển, vuốt trên cảnh để xoay và giữ nút tên phép để tự đánh.
- F hoặc **Rèn phép** để xem túi đồ, chọn hai nguyên tố, nguyên liệu, hình thái và thuộc tính. Rèn giữa các đợt, mỗi phép mới tốn một nguyên liệu. Có thể đổi phép đã học khi đang đánh. Mở sách tạm dừng trận solo. Co-op vẫn tiếp tục.
- Giết quái để chia XP và nguyên liệu cho cả đội. Sau mỗi 100 XP tăng cấp. Tránh vùng đỏ trước khi boss đánh. Đồng đội gục sẽ hồi sinh khi qua đợt. Cả đội gục thì thua.
- Chủ phòng chuyển sang người tiếp theo khi rời. Khi mất kết nối đột ngột, máy chủ giữ chỗ tối đa 10 giây. Vào lại bằng mã sau khi hết hạn sẽ tạo nhân vật mới.

## Phát triển và kiểm thử

`npm run dev` chạy Vite ở cổng 5173 và Colyseus ở cổng 2567. Khởi động lại khi sửa shared hoặc server. Dùng `npm run typecheck`, `npm test`, `npm run test:network` (cổng 26381) và `npm run test:web` (build rồi kiểm tra trên cổng 26382). `GET /health` kiểm tra server.

## Chơi trên nhiều máy

Các máy cần truy cập cùng một server. Trong mạng LAN tin cậy, sau khi build, chạy trên Windows PowerShell:

```powershell
$env:HOST="0.0.0.0"
npm start
```

Bạn bè mở địa chỉ IP LAN của máy chủ ở cổng 2567 rồi nhập cùng mã phòng. Chỉ cho phép kết nối qua mạng riêng. Để chơi qua Internet cần host Node hỗ trợ WebSocket, một tiến trình, HTTPS/WSS và proxy chuyển tiếp WebSocket. Có Dockerfile để build image. Mặc định máy chủ lắng nghe loopback. Có thể cấu hình HOST, PORT và VITE_SERVER_URL (lúc build nếu tách server). Chưa có đăng nhập, lưu tài khoản hoặc bảo vệ trước lưu lượng lớn. Chỉ chia sẻ mã phòng cho người tin cậy.
