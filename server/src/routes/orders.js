// routes/orders.js
import express from 'express';
import mongoose from 'mongoose';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';

const router = express.Router();

const calcTotal = items =>
  items.reduce((sum, it) => sum + (Number(it.price || 0) * Number(it.quantity || 0)), 0);

router.post('/', requireAuth, async (req, res) => {
  try {
    const { items, paymentMethod, shipping } = req.body;
    
    console.log("📥 Create order request:", {
      hasItems: !!items,
      itemsLength: items?.length,
      paymentMethod,
      hasShipping: !!shipping,
      shippingKeys: shipping ? Object.keys(shipping) : []
    });
    
    // Validate input
    if (!Array.isArray(items) || items.length === 0) {
      console.error("❌ Invalid items:", { items });
      return res.status(400).json({ 
        message: 'Vui lòng chọn sản phẩm',
        received: { items, itemsType: typeof items, isArray: Array.isArray(items) }
      });
    }
    
    if (!['COD', 'PAYPAL'].includes(paymentMethod)) {
      console.error("❌ Invalid payment method:", { paymentMethod });
      return res.status(400).json({ 
        success: false,
        message: 'Phương thức thanh toán không hợp lệ. Chỉ hỗ trợ COD hoặc PayPal.',
        received: paymentMethod
      });
    }
    
    if (!shipping?.name || !shipping?.phone || !shipping?.address) {
      console.error("❌ Missing shipping info:", { shipping });
      return res.status(400).json({ 
        message: 'Vui lòng nhập đầy đủ thông tin giao hàng',
        received: {
          hasName: !!shipping?.name,
          hasPhone: !!shipping?.phone,
          hasAddress: !!shipping?.address
        }
      });
    }

    // Chuẩn hóa dữ liệu sản phẩm
    const orderItems = [];
    const productUpdates = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      
      // Lấy productId từ item
      let productId;
      if (typeof item.productId === 'string') {
        productId = item.productId;
      } else if (typeof item.productId === 'object' && item.productId._id) {
        productId = item.productId._id;
      } else if (typeof item.productId === 'object' && item.productId.id) {
        productId = item.productId.id;
      } else if (typeof item === 'object' && item._id) {
        productId = item._id;
      } else {
        throw new Error(`ID sản phẩm không hợp lệ ở sản phẩm thứ ${i + 1}`);
      }

      // Validate productId
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new Error(`ID sản phẩm không hợp lệ: ${productId}`);
      }

      // Tìm sản phẩm
      const product = await Product.findById(productId);
      if (!product) {
        throw new Error(`Không tìm thấy sản phẩm với ID: ${productId}`);
      }

      // Kiểm tra số lượng tồn kho
      if (product.stock < item.quantity) {
        throw new Error(`Sản phẩm ${product.name} không đủ hàng (còn ${product.stock} sản phẩm)`);
      }

      // Cập nhật số lượng tồn kho
      product.stock -= item.quantity;
      productUpdates.push(product.save());

      // Thêm vào danh sách sản phẩm của đơn hàng
      orderItems.push({
        productId: product._id,
        name: product.name,
        price: item.salePrice || product.price,
        quantity: item.quantity,
        image: product.images?.[0] || '',
        color: item.color || '',
        size: item.size || ''
      });
    }

    // Tính tổng tiền
    const totalAmount = orderItems.reduce((sum, item) => 
      sum + (item.price * item.quantity), 0
    );

    // Tạo đơn hàng
    // Với PayPal: status = "Chưa thanh toán", paymentStatus = "PENDING"
    // Với COD: status = "Chờ xác nhận", paymentStatus = "PENDING"
    const order = new Order({
      user: req.user.id,
      items: orderItems,
      totalAmount,
      paymentMethod,
      paymentStatus: 'PENDING',
      status: paymentMethod === 'PAYPAL' ? 'Chưa thanh toán' : 'Chờ xác nhận',
      shipping: {
        name: shipping.name,
        phone: shipping.phone,
        address: shipping.address,
        province: shipping.province || '',
        district: shipping.district || '',
        ward: shipping.ward || ''
      }
    });

    // Lưu đơn hàng và cập nhật số lượng tồn kho
    await Promise.all([order.save(), ...productUpdates]);

    // Xóa sản phẩm khỏi giỏ hàng
    const cart = await Cart.findOne({ user: req.user.id });
    if (cart) {
      const itemKeys = new Set(orderItems.map(item => 
        `${item.productId}:${item.color || ''}:${item.size || ''}`
      ));
      cart.products = cart.products.filter(p => 
        !itemKeys.has(`${p.productId}:${p.color || ''}:${p.size || ''}`)
      );
      await cart.save();
    }

    // Populate user info nếu cần
    const orderWithId = order.toObject ? order.toObject() : order;
    
    res.status(201).json({ 
      success: true, 
      message: 'Đơn hàng đã được tạo thành công',
      order: {
        ...orderWithId,
        _id: order._id.toString(),
        id: order._id.toString() // Đảm bảo có cả id và _id
      }
    });

  } catch (error) {
    console.error('Lỗi khi tạo đơn hàng:', error);
    res.status(400).json({ 
      success: false,
      message: error.message || 'Có lỗi xảy ra khi tạo đơn hàng' 
    });
  }
});

// QUAN TRỌNG: Các routes cụ thể phải được đặt TRƯỚC route /:id để tránh conflict
// Ví dụ: /my, /payment/callback, /stats, /best-sellers phải đứng trước /:id

router.get('/payment/callback', async (req, res) => {
  try {
    const { orderId, status } = req.query;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Đơn hàng không tồn tại' });

    if (status === 'success') {
      order.paymentStatus = 'Đã thanh toán';
      order.status = 'Đã xác nhận';
      await order.save();
      return res.redirect(`http://localhost:5173/payment-success?orderId=${orderId}`);
    } else {
      order.paymentStatus = 'Thanh toán thất bại';
      order.status = 'Đã hủy';
      // Trả kho
      for (const item of order.items) {
        const product = await Product.findById(item.productId);
        if (product) {
          product.stock += item.quantity;
          await product.save();
        }
      }
      await order.save();
      return res.redirect(`http://localhost:5173/payment-failed?orderId=${orderId}`);
    }
  } catch (err) {
    console.error('Payment callback error:', err);
    res.status(500).json({ message: 'Payment callback error', detail: err.message });
  }
});

// Route /my phải đứng trước /:id
router.get('/my', requireAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '10', 10), 1), 50);
    const filter = { user: req.user.id };
    
    console.log('📥 GET /orders/my request:', { page, limit, userId: req.user.id });
    
    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Order.countDocuments(filter)
    ]);
    
    console.log(`✅ Found ${orders.length} orders for user ${req.user.id}`);
    
    // Convert và sanitize orders data để tránh lỗi serialize
    const ordersData = orders.map(order => {
      try {
        // Đã dùng .lean() nên đã là plain object
        const orderObj = JSON.parse(JSON.stringify(order)); // Deep clone để tránh reference issues
        
        // Đảm bảo có id field
        if (orderObj._id) {
          orderObj.id = orderObj._id.toString();
        }
        
        // Xử lý paypalInfo một cách an toàn - loại bỏ hoàn toàn hoặc chỉ giữ thông tin đơn giản
        if (orderObj.paypalInfo && typeof orderObj.paypalInfo === 'object') {
          // Chỉ giữ lại thông tin cơ bản, loại bỏ toàn bộ object phức tạp
          orderObj.paypalInfo = {
            hasInfo: true,
            transactionId: orderObj.paypalTransactionId || '',
            orderId: orderObj.paypalOrderId || ''
          };
        } else {
          orderObj.paypalInfo = null;
        }
        
        // Đảm bảo các field Date được convert sang string
        if (orderObj.createdAt) {
          orderObj.createdAt = orderObj.createdAt instanceof Date 
            ? orderObj.createdAt.toISOString() 
            : new Date(orderObj.createdAt).toISOString();
        }
        if (orderObj.updatedAt) {
          orderObj.updatedAt = orderObj.updatedAt instanceof Date 
            ? orderObj.updatedAt.toISOString() 
            : new Date(orderObj.updatedAt).toISOString();
        }
        if (orderObj.paymentDetails?.paymentDate) {
          orderObj.paymentDetails.paymentDate = orderObj.paymentDetails.paymentDate instanceof Date 
            ? orderObj.paymentDetails.paymentDate.toISOString() 
            : new Date(orderObj.paymentDetails.paymentDate).toISOString();
        }
        
        return orderObj;
      } catch (orderErr) {
        console.error('❌ Error processing order:', order?._id || 'unknown', orderErr.message);
        // Trả về order an toàn với paypalInfo đã được loại bỏ
        try {
          const safeOrder = JSON.parse(JSON.stringify(order));
          if (safeOrder._id) {
            safeOrder.id = safeOrder._id.toString();
          }
          safeOrder.paypalInfo = null;
          // Convert dates
          if (safeOrder.createdAt) {
            safeOrder.createdAt = safeOrder.createdAt instanceof Date 
              ? safeOrder.createdAt.toISOString() 
              : String(safeOrder.createdAt);
          }
          if (safeOrder.updatedAt) {
            safeOrder.updatedAt = safeOrder.updatedAt instanceof Date 
              ? safeOrder.updatedAt.toISOString() 
              : String(safeOrder.updatedAt);
          }
          return safeOrder;
        } catch (safeErr) {
          console.error('❌ Error creating safe order:', safeErr.message);
          // Trả về order tối thiểu
          return {
            id: order?._id?.toString() || 'unknown',
            _id: order?._id?.toString() || 'unknown',
            error: 'Không thể xử lý đơn hàng này'
          };
        }
      }
    });
    
    console.log(`✅ Returning ${ordersData.length} processed orders`);
    
    res.json({ 
      success: true,
      orders: ordersData, 
      total, 
      page, 
      pages: Math.ceil(total / limit) 
    });
  } catch (err) {
    console.error('❌ List my orders error:', err);
    console.error('Error details:', {
      message: err.message,
      stack: err.stack,
      name: err.name
    });
    res.status(500).json({ 
      success: false,
      message: 'Lỗi máy chủ',
      error: err.message 
    });
  }
});

// Route /stats phải đứng trước /:id
router.get('/stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    const [totalOrders, deliveredOrders, deliveringOrders, cancelledOrders, dailyOrders, weeklyOrders, monthlyOrders] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'Đã giao' }),
      Order.countDocuments({ status: 'Đang giao hàng' }),
      Order.countDocuments({ status: 'Đã hủy' }),
      Order.countDocuments({ createdAt: { $gte: startOfDay } }),
      Order.countDocuments({ createdAt: { $gte: startOfWeek } }),
      Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
    ]);

    const [dailyRevenue, weeklyRevenue, monthlyRevenue, yearlyRevenue] = await Promise.all([
      Order.aggregate([{ $match: { status: 'Đã giao', updatedAt: { $gte: startOfDay } } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Order.aggregate([{ $match: { status: 'Đã giao', updatedAt: { $gte: startOfWeek } } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Order.aggregate([{ $match: { status: 'Đã giao', updatedAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Order.aggregate([{ $match: { status: 'Đã giao', updatedAt: { $gte: startOfYear } } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    ]);

    const orderStatusStats = await Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

    const monthlyRevenueStats = await Order.aggregate([
      { $match: { status: 'Đã giao', updatedAt: { $gte: startOfYear } } },
      { $project: { month: { $month: '$updatedAt' }, totalAmount: 1 } },
      { $group: { _id: '$month', total: { $sum: '$totalAmount' } } },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      overview: { totalOrders, deliveredOrders, deliveringOrders, cancelledOrders },
      orderCounts: {
        daily: dailyOrders,
        weekly: weeklyOrders,
        monthly: monthlyOrders
      },
      revenue: {
        daily: dailyRevenue[0]?.total || 0,
        weekly: weeklyRevenue[0]?.total || 0,
        monthly: monthlyRevenue[0]?.total || 0,
        yearly: yearlyRevenue[0]?.total || 0
      },
      orderStatusStats,
      monthlyRevenueStats
    });
  } catch (err) {
    console.error('Thống kê lỗi:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ', error: err.message });
  }
});

// Route /best-sellers phải đứng trước /:id
router.get('/best-sellers', async (req, res) => {
  try {
    const { limit = 10, period = 'all' } = req.query;
    
    let dateFilter = {};
    if (period === 'month') {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      dateFilter = { createdAt: { $gte: startOfMonth } };
    } else if (period === 'week') {
      const startOfWeek = new Date();
      const day = startOfWeek.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      startOfWeek.setDate(startOfWeek.getDate() + diff);
      startOfWeek.setHours(0, 0, 0, 0);
      dateFilter = { createdAt: { $gte: startOfWeek } };
    }

    // Aggregation để tính sản phẩm bán chạy nhất
    const bestSellers = await Order.aggregate([
      {
        $match: {
          status: 'Đã giao',
          ...dateFilter
        }
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          totalSold: { $sum: '$items.quantity' },
          totalRevenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
          productName: { $first: '$items.name' },
          productImage: { $first: '$items.image' }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: parseInt(limit) }
    ]);

    // Populate thông tin chi tiết sản phẩm
    const populatedBestSellers = await Promise.all(
      bestSellers.map(async (item) => {
        try {
          const product = await Product.findById(item._id);
          return {
            ...item,
            product: product ? {
              name: product.name,
              images: product.images,
              price: product.price,
              salePrice: product.salePrice,
              stock: product.stock,
              isActive: product.isActive
            } : null
          };
        } catch (err) {
          return { ...item, product: null };
        }
      })
    );

    res.json({
      success: true,
      data: populatedBestSellers.filter(item => item.product !== null),
      period,
      limit: parseInt(limit)
    });

  } catch (err) {
    console.error('Lỗi khi lấy thống kê sản phẩm bán chạy:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi máy chủ khi lấy thống kê sản phẩm bán chạy' 
    });
  }
});

// Route / (admin list) phải đứng trước /:id
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const [orders, total] = await Promise.all([
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Order.countDocuments()
    ]);
    res.json({ success: true, orders, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ' });
  }
});

// Route /:id phải đứng CUỐI CÙNG sau tất cả các routes cụ thể
router.get('/:id', requireAuth, async (req, res) => {
  try {
    // Validate ObjectId trước khi query
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ 
        success: false,
        message: 'ID đơn hàng không hợp lệ' 
      });
    }

    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (!order) return res.status(404).json({ 
      success: false,
      message: 'Không tìm thấy đơn hàng' 
    });
    
    // User chỉ có thể xem đơn hàng của mình, admin có thể xem tất cả
    if (!req.user.isAdmin && String(order.user._id) !== String(req.user.id)) {
      return res.status(403).json({ 
        success: false,
        message: 'Không có quyền xem đơn hàng này' 
      });
    }
    
    res.json({ success: true, order });
  } catch (err) {
    console.error('Get order error:', err);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi máy chủ', 
      detail: err.message 
    });
  }
});

router.put('/:id/status', requireAuth, async (req, res) => {
  try {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ 
        success: false,
        message: 'ID đơn hàng không hợp lệ' 
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy đơn hàng' 
      });
    }

    const { status, paymentStatus, cancelReason } = req.body;

    // USER
    if (!req.user.isAdmin) {
      if (String(order.user) !== String(req.user.id)) {
        return res.status(403).json({ 
          success: false,
          message: 'Không có quyền cập nhật đơn hàng này' 
        });
      }

      if (status === 'Đã hủy') {
        if (['Đã giao', 'Đã hủy', 'Đang giao hàng'].includes(order.status)) {
          return res.status(400).json({ 
            success: false,
            message: 'Không thể hủy đơn này' 
          });
        }
        order.status = 'Đã hủy';
        order.cancelReason = cancelReason || '';
        order.cancelledBy = 'user';
        // Trả kho
        for (const item of order.items) {
          const product = await Product.findById(item.productId);
          if (product) {
            product.stock += item.quantity;
            await product.save();
          }
        }
      } else if (status === 'Đã giao') {
        if (order.status !== 'Đang giao hàng') {
          return res.status(400).json({ 
            success: false,
            message: 'Chỉ xác nhận khi đơn đang giao' 
          });
        }
        order.status = 'Đã giao';
      } else {
        return res.status(400).json({ 
          success: false,
          message: 'User chỉ có thể hủy hoặc xác nhận đã giao' 
        });
      }

    // ADMIN
    } else {
      const allowedStatus = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao hàng', 'Đã giao', 'Đã hủy', 'Chưa thanh toán'];
      
      // Map paymentStatus từ frontend sang enum trong model
      const paymentStatusMap = {
        'Chờ thanh toán': 'PENDING',
        'Đã thanh toán': 'PAID',
        'Thanh toán thất bại': 'FAILED',
        'PENDING': 'PENDING',
        'PAID': 'PAID',
        'FAILED': 'FAILED'
      };

      if (status) {
        if (!allowedStatus.includes(status)) {
          return res.status(400).json({ 
            success: false,
            message: `Trạng thái không hợp lệ: ${status}. Chỉ chấp nhận: ${allowedStatus.join(', ')}` 
          });
        }
        
        // Nếu hủy đơn, trả kho
        if (status === 'Đã hủy' && order.status !== 'Đã hủy') {
          for (const item of order.items) {
            const product = await Product.findById(item.productId);
            if (product) {
              product.stock += item.quantity;
              await product.save();
            }
          }
          order.cancelledBy = 'admin';
        }
        order.status = status;
      }

      if (paymentStatus) {
        const mappedPaymentStatus = paymentStatusMap[paymentStatus];
        if (!mappedPaymentStatus) {
          return res.status(400).json({ 
            success: false,
            message: `Trạng thái thanh toán không hợp lệ: ${paymentStatus}. Chỉ chấp nhận: Chờ thanh toán, Đã thanh toán, Thanh toán thất bại` 
          });
        }
        order.paymentStatus = mappedPaymentStatus;
      }

      if (cancelReason) {
        order.cancelReason = cancelReason;
      }
    }

    await order.save();
    
    // Populate user info để trả về đầy đủ
    const updatedOrder = await Order.findById(order._id).populate('user', 'name email');
    
    res.json({ 
      success: true,
      message: 'Cập nhật thành công', 
      order: updatedOrder 
    });

  } catch (err) {
    console.error('❌ Update order status error:', err);
    console.error('Error details:', {
      message: err.message,
      stack: err.stack,
      orderId: req.params.id,
      body: req.body
    });
    res.status(500).json({ 
      success: false,
      message: 'Lỗi máy chủ', 
      detail: err.message 
    });
  }
});


export default router;
