# Backend - Auth (User & Admin)

API đăng ký/đăng nhập sử dụng Node.js, Express, MongoDB, JWT. Tự động tạo admin `admin@gamil.com` (mật khẩu `admin123`).

## Cài đặt

1. Cài dependencies
```
npm install
```
(nhớ chạy lệnh trong thư mục `server/`)

2. Tạo file `.env` từ `.env.example`
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/shopquanao
FRONTEND_URL=http://localhost:5173
JWT_SECRET=your_strong_secret
```

3. Chạy server
```
npm run dev
```
Server chạy ở `http://localhost:5000` và sẽ seed admin nếu chưa tồn tại.

## Endpoints

- POST `/api/auth/register`
  - body: `{ "name": "Tên", "email": "user@example.com", "password": "123456" }`
  - trả về: `user`, `token`

- POST `/api/auth/login`
  - body: `{ "email": "user@example.com", "password": "123456" }`
  - trả về: `user`, `token`

## Gợi ý kết nối Frontend
- Lưu `token` trong `localStorage`.
- Gửi header `Authorization: Bearer <token>` cho các API cần bảo vệ.
- Kiểm tra `user.role === 'admin'` để cho phép vào trang quản trị.
