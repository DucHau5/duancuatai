# Hướng dẫn đẩy code lên GitHub - Repository: taihuynh

## Vấn đề
Bạn đang gặp lỗi permission vì máy đang đăng nhập với tài khoản `DucHau5` nhưng repository thuộc về `HVTafi`.

## Giải pháp

### Cách 1: Sử dụng Personal Access Token (Khuyến nghị)

1. **Tạo Personal Access Token:**
   - Vào: https://github.com/settings/tokens
   - Click "Generate new token (classic)"
   - Đặt tên: "taihuynh-project"
   - Chọn quyền: ✅ `repo` (full control)
   - Click "Generate token"
   - **Copy token ngay** (chỉ hiển thị 1 lần)

2. **Push code với token:**
   ```powershell
   cd D:\shop-aaa\DoAnTotNghiep
   git push https://YOUR_TOKEN@github.com/HVTafi/taihuynh.git main
   ```
   (Thay `YOUR_TOKEN` bằng token bạn vừa tạo)

### Cách 2: Xóa credentials và đăng nhập lại

1. **Xóa credentials cũ trong Windows:**
   - Mở "Credential Manager" (Windows)
   - Vào "Windows Credentials"
   - Tìm và xóa các entry liên quan đến `github.com`

2. **Hoặc dùng lệnh:**
   ```powershell
   cmdkey /list
   cmdkey /delete:git:https://github.com
   ```

3. **Push lại:**
   ```powershell
   git push -u origin main
   ```
   - Username: `HVTafi`
   - Password: **Dùng Personal Access Token** (không dùng password GitHub)

### Cách 3: Sử dụng GitHub CLI (nếu đã cài)

```powershell
gh auth login
git push -u origin main
```

## Trạng thái hiện tại

✅ Remote đã được cấu hình: `https://github.com/HVTafi/taihuynh.git`
✅ Code đã được commit (commit: 8bce18b)
⏳ Đang chờ authentication để push

## Lưu ý quan trọng

- **KHÔNG** commit file `.env` lên GitHub (đã được thêm vào .gitignore)
- File `.env` chứa thông tin nhạy cảm (API keys, secrets)
- Repository hiện tại là public, cẩn thận với thông tin nhạy cảm

