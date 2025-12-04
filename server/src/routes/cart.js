import express from 'express';
import mongoose from 'mongoose';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Helper: chuẩn hóa color/size
const normalizeValue = (val) => {
  if (val === undefined || val === null || val === '') return null;
  return String(val).trim();
};

// ========================== GET CART ==========================
router.get('/', requireAuth, async (req, res) => {
  try {
    const user = req.user.id;

    let cart = await Cart.findOne({ user }).populate('products.productId');

    if (!cart) {
      cart = await Cart.create({ user, products: [] });
    }

    return res.json({
      success: true,
      cart
    });

  } catch (err) {
    console.error('Get cart error:', err);
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ',
      error: err.message
    });
  }
});

router.post('/add', requireAuth, async (req, res) => {
  try {
    const user = req.user?.id;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Người dùng chưa đăng nhập' });
    }

    let { productId, color, size, quantity = 1 } = req.body;

    console.log("📩 FE gửi lên:", req.body);

    // ---- FIX QUAN TRỌNG ----
    // FE đôi khi gửi {productId: {…}} → backend lỗi CastError → 500
    if (typeof productId === "object" && productId !== null) {
      productId = productId._id || productId.id || null;
    }
    productId = String(productId || "").trim();

    if (!productId) {
      return res.status(400).json({ success: false, message: 'Thiếu productId' });
    }
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ success: false, message: 'productId không hợp lệ' });
    }

    // Tìm sản phẩm
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    }

    if (!product.isActive) {
      return res.status(400).json({ success: false, message: 'Sản phẩm hiện không bán' });
    }

    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Chỉ còn ${product.stock} sản phẩm trong kho`
      });
    }

    const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
    const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;

    // Chuẩn hóa
    const normalize = (v) => (!v || v === '' ? null : String(v).trim());

    color = normalize(color);
    size = normalize(size);

    if (hasColors && !color) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn màu sắc' });
    }
    if (hasSizes && !size) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn kích thước' });
    }

    // Lấy giỏ
    let cart = await Cart.findOne({ user });
    if (!cart) {
      cart = await Cart.create({ user, products: [] });
    }

    // Tìm sản phẩm trùng
    const index = cart.products.findIndex((p) =>
      p.productId.toString() === productId &&
      normalize(p.color) === color &&
      normalize(p.size) === size
    );

    if (index >= 0) {
      const newQty = cart.products[index].quantity + quantity;
      if (newQty > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Chỉ còn ${product.stock} sản phẩm trong kho`
        });
      }
      cart.products[index].quantity = newQty;
    } else {
      cart.products.push({
        productId,
        name: product.name,
        price: product.price,
        salePrice: product.salePrice,
        image: product.images?.[0] || '',
        color,
        size,
        quantity
      });
    }

    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate("products.productId");

    return res.json({
      success: true,
      message: "Đã thêm sản phẩm vào giỏ hàng",
      cart: updatedCart
    });

  } catch (err) {
    console.error("❌ Add to cart error:", err);
    return res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi thêm sản phẩm vào giỏ",
      error: err.message
    });
  }
});


// ==================== UPDATE QUANTITY ====================
router.put('/update', requireAuth, async (req, res) => {
  try {
    const user = req.user.id;
    let { productId, color, size, quantity } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId))
      return res.status(400).json({ success: false, message: 'productId không hợp lệ' });

    const cart = await Cart.findOne({ user });
    if (!cart) return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });

    const normalizedColor = normalizeValue(color);
    const normalizedSize = normalizeValue(size);

    const idx = cart.products.findIndex(p =>
      p.productId.toString() === productId &&
      normalizeValue(p.color) === normalizedColor &&
      normalizeValue(p.size) === normalizedSize
    );

    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ' });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại' });

    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: `Chỉ còn ${product.stock} sản phẩm trong kho` });
    }

    cart.products[idx].quantity = quantity;
    await cart.save();

    return res.json({ success: true, message: 'Đã cập nhật số lượng', cart });

  } catch (err) {
    console.error("Update cart error:", err);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: err.message });
  }
});

// ==================== REMOVE A PRODUCT ====================
router.delete('/remove', requireAuth, async (req, res) => {
  try {
    const user = req.user.id;
    const { productId, color, size } = req.query;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId))
      return res.status(400).json({ success: false, message: 'productId không hợp lệ' });

    const cart = await Cart.findOne({ user });
    if (!cart) return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });

    const normalizedColor = normalizeValue(color);
    const normalizedSize = normalizeValue(size);

    cart.products = cart.products.filter(p =>
      !(p.productId.toString() === productId &&
        normalizeValue(p.color) === normalizedColor &&
        normalizeValue(p.size) === normalizedSize)
    );

    await cart.save();

    return res.json({ success: true, message: 'Đã xóa sản phẩm', cart });

  } catch (err) {
    console.error("Remove cart item error:", err);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: err.message });
  }
});

// ==================== CLEAR CART ====================
router.delete('/clear', requireAuth, async (req, res) => {
  try {
    const user = req.user.id;

    const cart = await Cart.findOne({ user });
    if (!cart) return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });

    cart.products = [];
    await cart.save();

    return res.json({ success: true, message: 'Đã xóa toàn bộ giỏ hàng' });

  } catch (err) {
    console.error("Clear cart error:", err);
    return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: err.message });
  }
});

export default router;
