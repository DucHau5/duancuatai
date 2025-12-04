import { createContext, useContext, useEffect, useState } from 'react';
import api from '../utils/api.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState({ products: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 🛒 Lấy giỏ hàng khi người dùng đăng nhập
  useEffect(() => {
    if (!user) {
      setCart({ products: [] });
      return;
    }
    fetchCart();
  }, [user]);

  // 📦 Lấy giỏ hàng từ server
  const fetchCart = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/cart');
      setCart(data.cart || { products: [] });
      setError(null);
    } catch (err) {
      console.error('❌ Lỗi khi tải giỏ hàng:', err);
      setError('Không thể tải giỏ hàng');
    } finally {
      setLoading(false);
    }
  };

const addToCart = async (productId, color, size, quantity = 1) => {
  try {
    const id = typeof productId === "object" ? productId._id : String(productId);

    const payload = {
      productId: id,
      quantity
    };

    // chỉ gửi nếu tồn tại
    if (color) payload.color = color;
    if (size) payload.size = size;

    const { data } = await api.post("/cart/add", payload);
    setCart(data.cart);
    return data.cart;

  } catch (err) {
    console.error("Add to cart error:", err);
    throw err.response?.data?.message || "Lỗi khi thêm sản phẩm vào giỏ hàng";
  }
};


  // ❌ Xóa sản phẩm khỏi giỏ hàng
  const removeFromCart = async (productId, color = null, size = null) => {
    try {
      setLoading(true);
      // Ensure productId is a string, not an object
      const productIdStr = typeof productId === 'object' ? productId._id || productId.id || String(productId) : String(productId);
      
      const { data } = await api.delete('/cart/remove', {
        params: { productId: productIdStr, color, size },
      });
      if (data.success) setCart(data.cart);
    } catch (err) {
      console.error('❌ Lỗi khi xóa sản phẩm:', err);
      // Re-throw error to let UI handle it
      throw err.response?.data?.message || err.message || 'Lỗi khi xóa sản phẩm';
    } finally {
      setLoading(false);
    }
  };

  // 🔄 Cập nhật số lượng sản phẩm
  const updateQuantity = async (productId, color = null, size = null, quantity) => {
    try {
      setLoading(true);
      // Ensure productId is a string, not an object
      const productIdStr = typeof productId === 'object' ? productId._id || productId.id || String(productId) : String(productId);
      
      const { data } = await api.put('/cart/update', {
        productId: productIdStr,
        color,
        size,
        quantity,
      });
      if (data.success) setCart(data.cart);
    } catch (err) {
      console.error('❌ Lỗi khi cập nhật số lượng:', err);
      // Re-throw error to let UI handle it
      throw err.response?.data?.message || err.message || 'Lỗi khi cập nhật số lượng';
    } finally {
      setLoading(false);
    }
  };

  // 🗑️ Xóa toàn bộ giỏ hàng
  const clearCart = async () => {
    try {
      setLoading(true);
      await api.delete('/cart/clear');
      setCart({ products: [] });
    } catch (err) {
      console.error('❌ Lỗi khi xóa toàn bộ giỏ hàng:', err);
    } finally {
      setLoading(false);
    }
  };

  // Tổng số lượng và tổng tiền
  const totalItems = Array.isArray(cart.products)
    ? cart.products.reduce((sum, item) => sum + (item.quantity || 0), 0)
    : 0;
  const totalPrice = Array.isArray(cart.products)
    ? cart.products.reduce(
        (sum, item) => sum + ((item.salePrice ?? item.price ?? 0) * (item.quantity || 0)),
        0
      )
    : 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        addToCart,
        removeFromCart,
        updateQuantity,
        fetchCart,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

// ✅ Hook tiện dụng
export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
