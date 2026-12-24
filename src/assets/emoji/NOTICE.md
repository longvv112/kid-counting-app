# Nguồn hình emoji

Các file trong thư mục này được tải về một lần khi phát triển và đóng gói vào App. App không tải hình từ máy chủ bên ngoài khi chạy.

- `<id>.svg`: ảnh tĩnh từ **Noto Emoji** (Google), giấy phép **Apache License 2.0**. <https://github.com/googlefonts/noto-emoji>
- `<id>.json`: hoạt hình Lottie từ **Noto Animated Emoji** (Google), giấy phép **Creative Commons Attribution 4.0 International (CC BY 4.0)**. <https://googlefonts.github.io/noto-emoji-animation/>
- Hoạt hình được phát bằng **lottie-web** (Airbnb), giấy phép **MIT**. <https://github.com/airbnb/lottie-web>

Theo quyết định của chủ sở hữu App, giao diện không hiển thị dòng ghi nguồn. Giấy phép CC BY 4.0 yêu cầu ghi nguồn khi phân phối; cần xem lại điểm này trước khi phát hành rộng rãi.

## Danh sách file

URL nguồn: `https://fonts.gstatic.com/s/e/notoemoji/latest/<codepoint>/emoji.svg` (ảnh tĩnh) và `https://fonts.gstatic.com/s/e/notoemoji/latest/<codepoint>/lottie.json` (hoạt hình).

| id         | Ký tự | Tên               | Codepoint | SVG (byte) | Lottie (byte) |
| ---------- | ----- | ----------------- | --------- | ---------- | ------------- |
| apple      | 🍎    | quả táo           | 1f34e     | 2.122      | 17.453        |
| star       | ⭐    | ngôi sao          | 2b50      | 1.257      | 12.057        |
| turtle     | 🐢    | con rùa           | 1f422     | 3.421      | 55.887        |
| balloon    | 🎈    | quả bóng bay      | 1f388     | 1.364      | 14.095        |
| chick      | 🐥    | chú gà con        | 1f425     | 2.046      | 50.066        |
| flower     | 🌸    | bông hoa          | 1f338     | 3.734      | 27.303        |
| car        | 🚗    | chiếc xe          | 1f697     | 3.745      | 37.098        |
| orange     | 🍊    | quả cam           | 1f34a     | 2.452      | 23.284        |
| cat        | 🐱    | chú mèo           | 1f431     | 3.625      | 31.401        |
| penguin    | 🐧    | chú chim cánh cụt | 1f427     | 3.050      | 141.195       |
| dog        | 🐕    | chú chó           | 1f415     | 4.707      | 98.235        |
| bear       | 🐻    | chú gấu           | 1f43b     | 2.051      | 18.059        |
| cow        | 🐮    | chú bò            | 1f42e     | 2.779      | 30.906        |
| watermelon | 🍉    | quả dưa hấu       | 1f349     | 3.030      | 67.921        |
| grapes     | 🍇    | chùm nho          | 1f347     | 5.333      | 60.944        |
| lemon      | 🍋    | quả chanh         | 1f34b     | 2.160      | 20.886        |
| soccer     | ⚽    | quả bóng đá       | 26bd      | 3.667      | 41.860        |
| gift       | 🎁    | hộp quà           | 1f381     | 4.005      | 73.479        |
| bus        | 🚌    | xe buýt           | 1f68c     | 4.896      | 54.326        |
| airplane   | ✈️    | máy bay           | 2708_fe0f | 5.963      | 72.294        |
| rainbow    | 🌈    | cầu vồng          | 1f308     | 1.485      | 13.837        |
| fox        | 🦊    | con cáo           | 1f98a     | 4.662      | 78.006        |
| snail      | 🐌    | con ốc sên        | 1f40c     | 3.721      | 49.014        |
| pineapple  | 🍍    | quả dứa           | 1f34d     | 4.292      | 62.527        |
| carrot     | 🥕    | củ cà rốt         | 1f955     | 2.900      | 29.350        |
| mushroom   | 🍄    | cây nấm           | 1f344     | 2.143      | 22.378        |
| bicycle    | 🚲    | xe đạp            | 1f6b2     | 8.014      | 50.562        |
| owl        | 🦉    | con cú            | 1f989     | 5.379      | 69.591        |
| dolphin    | 🐬    | cá heo            | 1f42c     | 2.506      | 81.544        |
| drum       | 🥁    | cái trống         | 1f941     | 4.226      | 37.285        |

Tổng 30 loại: SVG 104.735 byte, Lottie 1.442.843 byte. Không file Lottie nào dùng expression hay ảnh nhúng; mọi layer là precomp, solid, null hoặc shape, nên bản `lottie_light` phát được.

### Hình dùng riêng cho câu đố (không thuộc 30 loại đồ vật)

| id    | Ký tự | Tên      | Codepoint | SVG (byte) | Lottie (byte)     |
| ----- | ----- | -------- | --------- | ---------- | ----------------- |
| candy | 🍬    | viên kẹo | 1f36c     | 4.603      | không có bản động |

| fireworks | 🎆 | pháo hoa | 1f386 | không dùng ảnh tĩnh | 108.843 (gốc 110.210) |

`candy.svg` chỉ dùng ở câu "Chia kẹo". Noto không có bản động cho 🍬 nên chỉ có ảnh tĩnh.

`fireworks.json` là hiệu ứng khi trả lời đúng (thay pháo giấy). Chỉ dùng bản động (khoảng 2,1 s,
chỉ có layer null và shape, không expression, không ảnh nhúng); ảnh tĩnh 28 KB không được tải về vì
không cần. Khi hoạt hình chưa tải xong, App dùng pháo giấy vẽ bằng CSS.

Đã chỉnh sửa so với bản gốc: xóa layer nền trời đêm (layer cuối, tên "bg", không phải layer
cha hay mặt nạ của layer nào) để nền trong suốt, chỉ còn pháo hoa. Các layer khác giữ nguyên.
Giấy phép CC BY 4.0 cho phép chỉnh sửa, nhưng khi ghi nguồn cần nêu là đã chỉnh sửa.

Tiêu chí chọn 20 loại bổ sung: có bản động, Lottie ≤ 100 KB, ảnh tĩnh ≤ 10 KB, màu và dáng khác các loại khác. Đã loại vì không có bản động: 🐰 🐷 🐵 🐯 🐘 🦒 ☀️ 🐭 🍭 🐹 🐨 🍆 🦆 🦜 🌙 🧁 🧸 🚁; vì quá nặng: 🐸 🐞 🦀 🦁 🍦 🍩 🚂 🌽 ❄️ 🚜 🚢; vì dễ lẫn: 🍒 (giống 🍎).
