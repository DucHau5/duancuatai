import express from 'express';
import { Product } from '../models/Product.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Only allow these three categories
const ALLOWED_CATEGORIES = ['Áo', 'Quần', 'Phụ kiện'];

const normalizeCategory = (raw) => {
  const s = (raw || '').toString().trim().toLowerCase();

  // Nhóm Áo
  if (['áo', 'ao', 'tops', 'shirt', 'tee', 'tshirt'].some(word => s.includes(word))) {
    return 'Áo';
  }

  // Nhóm Quần
  if (['quần', 'quan', 'pants', 'jean', 'short'].some(word => s.includes(word))) {
    return 'Quần';
  }

  // Nhóm Phụ kiện
  const accessoriesExact = [
    'phụ kiện', 'phu kien', 'accessories', 'accessory',
    'dép', 'dep', 'sandals', 'slippers',
    'túi', 'tui', 'bag',
    'mắt kính', 'mat kinh', 'glasses', 'sunglasses',
    'nón', 'non', 'hat', 'cap',
  ];
  if (accessoriesExact.some(word => s.includes(word))) {
    return 'Phụ kiện';
  }

  if ((s.includes('phụ') && s.includes('kiện')) || s.includes('phu kien') || s.includes('accessor')) {
    return 'Phụ kiện';
  }

  return undefined;
};

router.get('/', async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '12', 10), 1), 100);

    const filterType = (req.query.filter || '').trim().toLowerCase();
    const q = (req.query.q || '').trim();

    // For admin users, show all products (including inactive)
    // For regular users, only show active products
    const isAdmin = req.user && req.user.isAdmin;
    const filter = isAdmin ? {} : { isActive: true };

    if (filterType === 'all' || filterType === '') {
      // lấy tất cả sản phẩm active
    }

    else if (filterType === 'new') {
      const days = 7; // hàng mới trong 7 ngày
      const recent = new Date();
      recent.setDate(recent.getDate() - days);
      filter.createdAt = { $gte: recent };
    }

    else if (filterType === 'ao') {
      filter.category = 'Áo';
    }

    else if (filterType === 'quan') {
      filter.category = 'Quần';
    }

    else if (filterType === 'phukien') {
      filter.category = 'Phụ kiện';
    }

    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    // Tìm sản phẩm
    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      items,
      total,
      page,
      pages: Math.ceil(total / limit),
      filter: filterType,
    });

  } catch (err) {
    console.error('List products error:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ' });
  }
});


router.get('/:id', async (req, res) => {
  try {
    const item = await Product.findById(req.params.id);
    // Admin có thể xem cả sản phẩm inactive
    const isAdmin = req.user && req.user.isAdmin;
    if (!item || (!item.isActive && !isAdmin)) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    }
    
    // Convert Mongoose document to plain object để đảm bảo response format đúng
    // Sử dụng lean() hoặc toObject() để tránh vấn đề với Mongoose transform
    const productData = item.toObject ? item.toObject() : JSON.parse(JSON.stringify(item));
    
    // Đảm bảo response có đúng format với success field - tạo object mới để tránh reference issues
    const response = {
      success: true,
      product: productData
    };
    
    // Log để debug
    console.log('📤 GET /products/:id - Sending response:', {
      success: response.success,
      successType: typeof response.success,
      hasProduct: !!response.product,
      productId: response.product?._id || response.product?.id,
      responseKeys: Object.keys(response)
    });
    
    // Đảm bảo response được gửi đúng format
    return res.status(200).json(response);
  } catch (err) {
    console.error('❌ Get product error:', err);
    return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, salePrice, images, category, stock, isActive, colors, sizes } = req.body;

    if (!name || price == null)
      return res.status(400).json({ success: false, message: 'Thiếu name/price' });

    const toArr = (v) =>
      Array.isArray(v)
        ? v
        : v
        ? String(v).split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const product = await Product.create({
      name,
      description: description || '',
      price: Number(price),
      salePrice: salePrice != null ? Number(salePrice) : undefined,
      images: toArr(images),
      category: normalizeCategory(category),
      stock: stock != null ? Number(stock) : 0,
      colors: toArr(colors),
      sizes: toArr(sizes),
      isActive: isActive !== undefined ? !!isActive : true,
    });

    const productData = product.toObject ? product.toObject() : product;
    res.status(201).json({ success: true, product: productData });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ' });
  }
});


router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const update = { ...req.body };

    const toArr = (v) =>
      Array.isArray(v)
        ? v
        : v
        ? String(v).split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    if (update.price != null) update.price = Number(update.price);
    if (update.salePrice != null) update.salePrice = Number(update.salePrice);
    if (update.stock != null) update.stock = Number(update.stock);
    if (update.images !== undefined) update.images = toArr(update.images);
    if (update.colors !== undefined) update.colors = toArr(update.colors);
    if (update.sizes !== undefined) update.sizes = toArr(update.sizes);
    if (update.category !== undefined) update.category = normalizeCategory(update.category);

    const item = await Product.findByIdAndUpdate(req.params.id, update, { new: true });

    if (!item)
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });

    const productData = item.toObject ? item.toObject() : item;
    res.json({ success: true, product: productData });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ' });
  }
});


router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const item = await Product.findByIdAndDelete(req.params.id);
    if (!item)
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });

    res.json({ success: true, message: 'Đã xóa', id: req.params.id });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ' });
  }
});

export default router;
