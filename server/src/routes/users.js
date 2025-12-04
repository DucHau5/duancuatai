// routes/users.js
import express from 'express';
import mongoose from 'mongoose';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// GET /api/users - Lấy danh sách users (chỉ admin)
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  console.log('📥 GET /api/users - Request received');
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const search = req.query.search || '';
    const roleFilter = req.query.role || '';

    // Build query
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (roleFilter) {
      query.role = roleFilter;
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password') // Không trả về password
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(query)
    ]);

    res.json({
      success: true,
      users,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ',
      error: err.message
    });
  }
});

// GET /api/users/:id - Lấy thông tin một user (chỉ admin)
router.get('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ',
      error: err.message
    });
  }
});

// PUT /api/users/:id - Cập nhật thông tin user (chỉ admin)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const { name, email, role, password } = req.body;

    // Không cho phép admin tự xóa quyền admin của chính mình
    if (String(user._id) === String(req.user.id) && role === 'user') {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự xóa quyền admin của chính mình'
      });
    }

    // Cập nhật thông tin
    if (name) user.name = name;
    if (email) {
      // Kiểm tra email trùng
      const existingUser = await User.findOne({ email, _id: { $ne: user._id } });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email đã được sử dụng'
        });
      }
      user.email = email.toLowerCase().trim();
    }
    if (role && ['user', 'admin'].includes(role)) {
      user.role = role;
    }
    if (password && password.length >= 6) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    await user.save();

    // Trả về user không có password
    const userResponse = await User.findById(user._id).select('-password');

    res.json({
      success: true,
      message: 'Cập nhật người dùng thành công',
      user: userResponse
    });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ',
      error: err.message
    });
  }
});

// DELETE /api/users/:id - Xóa user (chỉ admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    // Không cho phép admin tự xóa chính mình
    if (String(user._id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể xóa chính mình'
      });
    }

    // Không cho phép xóa admin cuối cùng
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (user.role === 'admin' && adminCount <= 1) {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa admin cuối cùng'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Xóa người dùng thành công'
    });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ',
      error: err.message
    });
  }
});

export default router;

