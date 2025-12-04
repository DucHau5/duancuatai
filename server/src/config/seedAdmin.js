import { User } from '../models/User.js';

export async function seedAdmin() {
  const adminEmail = 'admin@gmail.com';
  const adminPassword = 'admin123';

  const exists = await User.findOne({ email: adminEmail });
  if (exists) {
    console.log('Admin đã tồn tại.');
    return;
  }
  const admin = new User({
    name: 'Administrator',
    email: adminEmail,
    password: adminPassword,
    role: 'admin'
  });
  await admin.save();
  console.log('Đã tạo tài khoản admin mặc định:', adminEmail);
}
