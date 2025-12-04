import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../state/CartContext.jsx';
import { useAuth } from '../state/AuthContext.jsx';
import './Cart.css'
export default function Cart() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    cart,
    loading,
    error,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    totalPrice
  } = useCart();

  const [actionLoading, setActionLoading] = useState({});
  const [selectedItems, setSelectedItems] = useState([]);

  if (!user) {
    return (
      <div className="container text-center py-5">
        <h2>Vui lòng đăng nhập để xem giỏ hàng</h2>
        <Link to="/login" className="btn-primary">Đăng nhập</Link>
      </div>
    );
  }

  const toggleSelectItem = (productId, color, size) => {
    // Ensure productId is a string for the key
    const productIdStr = productId ? (typeof productId === 'object' ? productId._id || productId.id || String(productId) : String(productId)) : 'unknown';
    const key = `${productIdStr}-${color || ''}-${size || ''}`;
    setSelectedItems((prev) =>
      prev.includes(key) ? prev.filter((i) => i !== key) : [...prev, key]
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === cart.products.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(
        cart.products.map(
          (item) => {
            const productIdStr = item.productId ? (typeof item.productId === 'object' ? item.productId._id || item.productId.id || String(item.productId) : String(item.productId)) : 'unknown';
            return `${productIdStr}-${item.color || ''}-${item.size || ''}`;
          }
        )
      );
    }
  };

  const selectedProducts = useMemo(() => {
    const setKeys = new Set(selectedItems);
    return cart.products.filter((item) => {
      const productIdStr = item.productId ? (typeof item.productId === 'object' ? item.productId._id || item.productId.id || String(item.productId) : String(item.productId)) : 'unknown';
      const key = `${productIdStr}-${item.color || ''}-${item.size || ''}`;
      return setKeys.has(key);
    });
  }, [cart.products, selectedItems]);

  const selectedTotal = useMemo(() => {
    return selectedProducts.reduce(
      (sum, item) => sum + ((item.salePrice || item.price) * (item.quantity || 1)),
      0
    );
  }, [selectedProducts]);

  const handleCheckout = () => {
    if (!selectedProducts.length) {
      alert('Vui lòng chọn ít nhất 1 sản phẩm để đặt hàng');
      return;
    }
    navigate('/checkout', { state: { selectedProducts } });
  };

  const handleQuantityChange = async (productId, color, size, newQuantity) => {
    if (newQuantity < 1) return;
    // Ensure productId is a string for the key
    const productIdStr = productId ? (typeof productId === 'object' ? productId._id || productId.id || String(productId) : String(productId)) : 'unknown';
    const key = `${productIdStr}-${color || ''}-${size || ''}`;
    setActionLoading((prev) => ({ ...prev, [key]: true }));

    try {
      await updateQuantity(productId, color || '', size || '', newQuantity);
    } catch (err) {
      console.error('❌ Error updating quantity:', err);
      alert('Lỗi cập nhật số lượng: ' + (err.message || 'Vui lòng thử lại'));
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleRemoveItem = async (productId, color, size) => {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?')) return;
    // Ensure productId is a string for the key
    const productIdStr = productId ? (typeof productId === 'object' ? productId._id || productId.id || String(productId) : String(productId)) : 'unknown';
    const key = `${productIdStr}-${color || ''}-${size || ''}`;
    setActionLoading((prev) => ({ ...prev, [key]: true }));

    try {
      await removeFromCart(productId, color || '', size || '');
    } catch (err) {
      console.error('❌ Error removing item:', err);
      alert('Lỗi xóa sản phẩm: ' + (err.message || 'Vui lòng thử lại'));
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleClearCart = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng?')) return;
    try {
      await clearCart();
      setSelectedItems([]);
    } catch (err) {
      console.error('❌ Error clearing cart:', err);
    }
  };

  useEffect(() => {
    const keys = new Set(
      cart.products.map((item) => {
        const productIdStr = item.productId ? (typeof item.productId === 'object' ? item.productId._id || item.productId.id || String(item.productId) : String(item.productId)) : 'unknown';
        return `${productIdStr}-${item.color || ''}-${item.size || ''}`;
      })
    );
    setSelectedItems((prev) => prev.filter((key) => keys.has(key)));
  }, [cart.products]);

  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="loading">Đang tải giỏ hàng...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container text-center py-5">
        <div className="error">{error}</div>
        <button className="btn-outline" onClick={() => window.location.reload()}>
          Thử lại
        </button>
      </div>
    );
  }

  if (cart.products.length === 0) {
    return (
      <div className="container text-center py-5">
        <div className="empty-cart">
          <div className="empty-icon">🛒</div>
          <h2>Giỏ hàng trống</h2>
          <p>Hãy thêm sản phẩm vào giỏ hàng để bắt đầu mua sắm!</p>
          <Link to="/" className="btn-primary">Tiếp tục mua sắm</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="cart-page">
        <div className="cart-header">
          <div className="flex items-center gap-3">
            <label className="select-all" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <input
                type="checkbox"
                checked={cart.products.length > 0 && selectedItems.length === cart.products.length}
                onChange={toggleSelectAll}
              />
              <span>Chọn tất cả</span>
            </label>
            <h1>Giỏ hàng ({totalItems} sản phẩm)</h1>
          </div>
          <button className="btn-outline clear-cart-btn" onClick={handleClearCart}>
            Xóa tất cả
          </button>
        </div>

        <div className="cart-content">
          <div className="cart-items">
            {cart.products.map((item) => {
              // Ensure productId is a string for the key
              const productIdStr = item.productId ? (typeof item.productId === 'object' ? item.productId?._id || item.productId?.id || String(item.productId) : String(item.productId)) : 'unknown';
              const key = `${productIdStr}-${item.color || ''}-${item.size || ''}`;
              const isLoading = actionLoading[key];
              const isSelected = selectedItems.includes(key);
              const currentPrice = item.salePrice || item.price;
              const itemTotal = currentPrice * item.quantity;

              return (
                <div key={key} className={`cart-item ${isSelected ? 'selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectItem(item.productId, item.color, item.size)}
                  />

                  <div className="item-image">
                    <img src={item.image} alt={item.name} />
                  </div>

                  <div className="item-info">
                    <h3 className="item-name">
                      <Link to={`/product/${item.productId || ''}`}>{item.name}</Link>
                    </h3>
                    <div className="item-details">
                      <span>Màu: {item.color || 'N/A'}</span>
                      <span> | Size: {item.size || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="item-quantity">
                    <div className="quantity-controls">
                      <button
                        className="quantity-btn"
                        onClick={() =>
                          handleQuantityChange(item.productId, item.color, item.size, item.quantity - 1)
                        }
                        disabled={isLoading || item.quantity <= 1}
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          if (value >= 1) {
                            handleQuantityChange(item.productId, item.color, item.size, value);
                          }
                        }}
                        className="quantity-input"
                        disabled={isLoading}
                      />
                      <button
                        className="quantity-btn"
                        onClick={() =>
                          handleQuantityChange(item.productId, item.color, item.size, item.quantity + 1)
                        }
                        disabled={isLoading}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="item-total">
                    <div className="item-total-price">
                      {itemTotal.toLocaleString('vi-VN')}₫
                    </div>
                  </div>

                  <div className="item-actions">
                    <button
                      className="btn-remove"
                      onClick={() => handleRemoveItem(item.productId, item.color, item.size)}
                      disabled={isLoading}
                      title="Xóa khỏi giỏ hàng"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cart-summary">
            <div className="summary-header">
              <h3>Tóm tắt đơn hàng</h3>
            </div>

            <div className="summary-details">
              <div className="summary-row">
                <span>Tổng số sản phẩm ({totalItems})</span>
                <span>{totalPrice.toLocaleString('vi-VN')}₫</span>
              </div>

              <div className="summary-row shipping">
                <span>Phí vận chuyển</span>
                <span>Miễn phí</span>
              </div>

              <div className="summary-total">
                <span>Tổng cộng</span>
                <span className="total-amount">
                  {totalPrice.toLocaleString('vi-VN')}₫
                </span>
              </div>
              <button className="checkout-btn" onClick={handleCheckout}>
                Thanh toán ({selectedItems.length})
              </button>
            </div>

            <div className="summary-actions">
              <Link to="/" className="btn-outline continue-shopping">
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
