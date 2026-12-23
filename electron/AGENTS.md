# electron — vỏ Electron

## Purpose

- Đóng gói file HTML đã build thành `.exe` portable cho Windows x64

## Ownership

- `main.js`: cửa sổ phóng to, F11 toàn màn hình, không menu, nạp `index.html`; cửa sổ TV cho «Chiếu 3D» (kín màn hình ngoài, không viền, không nhận bàn phím, luôn nằm trên; rút dây thì tự đóng), giữ máy không tắt màn hình khi đang chiếu
- `preload.js`: cầu nối hẹp `window.mpChieu` cho cửa sổ chính (`info`, `tv`, `lan`, `push`, `blob`, `on`)
- `chieu.js`: máy chủ nội bộ `CastServer` (Node thuần, kiểm bằng `app/tests/chieu.test.mjs`): trang app cho màn hình chiếu, đẩy số liệu qua EventSource, gói nặng `d/ship|terr|objs`, nhận số hình / giây `hi`; `addresses` = địa chỉ laptop cho Pad (Wi-Fi trước, bỏ mạng ảo)
- `package.json`: cấu hình electron-builder (target `portable`, tên `MoPhongDieuDongTau-<version>.exe`, không ký số)

## Local Contracts

- `index.html` là bản chép của `app/dist/MoPhongDieuDongTau.html`, không commit
- File `.exe` không commit; phát hành qua GitHub Releases
- `package.json` → `files` phải liệt kê đủ `main.js`, `preload.js`, `chieu.js`, `index.html`
- Máy chủ cho TV chỉ nghe 127.0.0.1; máy chủ cho Pad (0.0.0.0, cổng 8686 trở lên) chỉ chạy khi người dùng bấm «Bật». Mọi đường dẫn mang mã 6 số (giữ ở `userData/chieu.json`), sai 20 lần thì chặn địa chỉ đó 1 phút. Không nhận lệnh điều khiển tàu từ mạng; yêu cầu hỏng không được làm văng app

## Work Guidance

- Đóng gói: `cp ../app/dist/MoPhongDieuDongTau.html index.html && npm install && npx electron-builder --win portable --x64`

## Verification

## Child DOX Index

- Không có
