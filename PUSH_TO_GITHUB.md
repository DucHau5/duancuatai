# Hướng dẫn đẩy code lên GitHub

## Vấn đề
Bạn đang gặp lỗi permission khi push code lên GitHub. Repository đã được commit thành công nhưng chưa push được.

## Giải pháp

### Cách 1: Sử dụng Personal Access Token (PAT) - Khuyến nghị

1. **Tạo Personal Access Token trên GitHub:**
   - Vào GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Click "Generate new token (classic)"
   - Đặt tên token (ví dụ: "DoAnTotNghiep")
   - Chọn quyền: `repo` (full control of private repositories)
   - Click "Generate token"
   - **Lưu token lại** (chỉ hiển thị 1 lần)

2. **Push code với token:**
   ```powershell
   cd D:\shop-aaa\DoAnTotNghiep
   git push https://YOUR_TOKEN@github.com/HVTafi/file-s-a-.git main
   ```
   (Thay YOUR_TOKEN bằng token bạn vừa tạo)

### Cách 2: Cấu hình lại credentials

1. **Xóa credentials cũ:**
   ```powershell
   git credential-manager-core erase
   ```
   Hoặc vào Windows Credential Manager và xóa GitHub credentials

2. **Push lại:**
   ```powershell
   git push -u origin main
   ```
   Khi được hỏi, nhập:
   - Username: `HVTafi`
   - Password: `YOUR_PERSONAL_ACCESS_TOKEN` (không phải password GitHub)

### Cách 3: Sử dụng SSH (nếu đã setup SSH key)

1. **Đổi remote sang SSH:**
   ```powershell
   git remote set-url origin git@github.com:HVTafi/file-s-a-.git
   ```

2. **Push:**
   ```powershell
   git push -u origin main
   ```

## Trạng thái hiện tại

✅ Code đã được commit thành công (commit: 8bce18b)
✅ Remote đã được cấu hình: https://github.com/HVTafi/file-s-a-.git
⏳ Đang chờ push lên GitHub

## Các file đã được commit

- Cải thiện UX/UI với design system
- Sửa lỗi màu chữ trong input fields
- Sửa lỗi hiển thị địa chỉ (tỉnh/huyện/xã)
- Cập nhật .gitignore

## Lưu ý

- File `.env` đã được xóa khỏi git và thêm vào .gitignore
- Không commit các file nhạy cảm lên GitHub

