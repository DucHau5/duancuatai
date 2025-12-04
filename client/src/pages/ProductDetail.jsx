import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { useAuth } from '../state/AuthContext.jsx'
import { useCart } from '../state/CartContext.jsx'
import './ProductDetail.css'
export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addToCart } = useCart()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(0)
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    api
      .get(`/products/${id}`)
      .then((res) => {
        const data = res.data
        const product = data.product || data // Support both old and new format
        setProduct(product)
        if (product?.colors?.length > 0) setSelectedColor(product.colors[0])
        if (product?.sizes?.length > 0) setSelectedSize(product.sizes[0])
        setError(null)
      })
      .catch((err) => {
        console.error('Error loading product:', err)
        setError('Không tìm thấy sản phẩm')
      })
      .finally(() => setLoading(false))
  }, [id])

  const addToCartHandler = async () => {
  if (!user) {
    alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng');
    navigate('/login');
    return;
  }

  const hasColors = product?.colors?.length > 0;
  const hasSizes = product?.sizes?.length > 0;

  if (hasColors && !selectedColor) {
    alert('Vui lòng chọn màu sắc');
    return;
  }
  if (hasSizes && !selectedSize) {
    alert('Vui lòng chọn kích thước');
    return;
  }

  setAddingToCart(true);
  try {
    await addToCart(
      product._id || product.id || id,
      selectedColor || null,  
      selectedSize || null, 
      quantity
    );
    alert('Đã thêm sản phẩm vào giỏ hàng!');
  } catch (error) {
    console.error('Error adding to cart:', error);
    alert('Có lỗi xảy ra khi thêm vào giỏ hàng');
  } finally {
    setAddingToCart(false);
  }
};

  if (loading) {
    return (
      <div className="container">
        <div className="product-detail">
          <div className="loading" style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            fontSize: '18px',
            color: '#666'
          }}>
            <div style={{ 
              display: 'inline-block',
              width: '40px',
              height: '40px',
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #1677ff',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              marginBottom: '16px'
            }}></div>
            <div>Đang tải sản phẩm...</div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="container">
        <div className="product-detail">
          <div className="error" style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            fontSize: '18px',
            color: '#ff4d4f'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>😕</div>
            <div style={{ marginBottom: '24px' }}>{error || 'Không tìm thấy sản phẩm'}</div>
            <button 
              className="btn-primary" 
              onClick={() => navigate('/')}
              style={{ maxWidth: '200px', margin: '0 auto' }}
            >
              Quay lại trang chủ
            </button>
          </div>
        </div>
      </div>
    )
  }

  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : ['/placeholder.png']

  const basePrice = Number(product.price ?? 0)
  const salePrice = product.salePrice != null ? Number(product.salePrice) : null
  const hasSale = salePrice != null && salePrice < basePrice && basePrice > 0
  const price = hasSale ? salePrice : basePrice
  const oldPrice = hasSale ? basePrice : null

  const colorToCss = (raw) => {
    if (!raw) return undefined
    const s = String(raw).trim().toLowerCase()
    const map = {
      'đen': '#000000', 'black': '#000000',
      'trắng': '#ffffff', 'white': '#ffffff',
      'xám': '#bfbfbf', 'ghi': '#bfbfbf',
      'đỏ': '#ff4d4f', 'red': '#ff4d4f',
      'xanh dương': '#1677ff', 'xanh': '#69b1ff',
      'xanh lá': '#52c41a', 'green': '#52c41a',
      'rêu': '#556b2f', 'vàng': '#faad14',
      'vàng nhạt': '#ffe58f', 'yellow': '#faad14',
      'hồng': '#ff85c0', 'pink': '#ff85c0',
      'nâu': '#8b4513', 'be': '#f5f5dc', 'beige': '#f5f5dc',
    }
    return map[s] || s
  }

  return (
    <div className="container">
      <div className="product-detail">
        <button className="back-btn" onClick={() => navigate('/')}>← Quay lại</button>

        <div className="product-detail-content">
          {/* Ảnh sản phẩm */}
          <div className="product-images">
            <div className="main-image">
              <img
                src={images[selectedImage]}
                alt={product.name}
                loading="lazy"
                onError={(e) => (e.target.src = '/placeholder.png')}
              />
            </div>

            {images.length > 1 && (
              <div className="image-thumbnails">
                {images.map((img, index) => (
                  <button
                    key={index}
                    className={`thumbnail ${index === selectedImage ? 'active' : ''}`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img src={img} alt={`${product.name} ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}

            {product.description && (
              <div className="product-description">
                <h3>Mô tả sản phẩm:</h3>
                <p>{product.description}</p>
              </div>
            )}
          </div>

          {/* Thông tin chi tiết */}
          <div className="product-info">
            {product.category && (
              <div className="product-category">{product.category}</div>
            )}
            <h1 className="product-names">{product.name}</h1>
            {product.id && (
              <div style={{ fontSize: '12px', color: '#999', marginBottom: '12px' }}>
                Mã sản phẩm: {product.id}
              </div>
            )}

            <div className="product-prices">
              <span className="current-price">{price.toLocaleString('vi-VN')}₫</span>
              {oldPrice && (
                <span className="old-price">{oldPrice.toLocaleString('vi-VN')}₫</span>
              )}
              {hasSale && (
                <span className="discount-badge">
                  -{Math.round((1 - price / oldPrice) * 100)}%
                </span>
              )}
            </div>

            {product.stock != null && (
              <div className={`product-stock ${
                product.stock === 0 ? 'out-of-stock' : 
                product.stock < 10 ? 'low-stock' : ''
              }`}>
                {product.stock === 0 
                  ? 'Hết hàng' 
                  : `Còn lại: ${product.stock} sản phẩm`}
              </div>
            )}

            {product.colors?.length > 0 && (
              <div className="product-options">
                <h3>Màu sắc:</h3>
                <div className="color-options">
                  {product.colors.map((color, index) => (
                    <button
                      key={index}
                      className={`color-option ${selectedColor === color ? 'selected' : ''}`}
                      style={{
                        backgroundColor: colorToCss(color),
                        border:
                          colorToCss(color) === '#ffffff' ? '1px solid #ddd' : undefined,
                      }}
                      onClick={() => setSelectedColor(color)}
                      title={color}
                    />
                  ))}
                </div>
                {selectedColor && (
                  <div className="selected-option">Đã chọn: {selectedColor}</div>
                )}
              </div>
            )}

            {product.sizes?.length > 0 && (
              <div className="product-options">
                <h3>Kích thước:</h3>
                <div className="size-options">
                  {product.sizes.map((size, index) => (
                    <button
                      key={index}
                      className={`size-option ${selectedSize === size ? 'selected' : ''}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {selectedSize && (
                  <div className="selected-option">Đã chọn: {selectedSize}</div>
                )}
              </div>
            )}

            <div className="product-options">
              <h3>Số lượng:</h3>
              <div className="quantity-selector">
                <button
                  className="quantity-btn"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={product.stock || 100}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(
                      Math.min(Math.max(1, +e.target.value), product.stock || 100)
                    )
                  }
                  className="quantity-input"
                />
                <button
                  className="quantity-btn"
                  onClick={() =>
                    setQuantity(Math.min(product.stock || 100, quantity + 1))
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className="product-actions">
              <button
                className="btn-primary"
                onClick={addToCartHandler}
                disabled={addingToCart || (product.stock === 0)}
              >
                {addingToCart ? (
                  <>
                    <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
                    Đang thêm...
                  </>
                ) : product.stock === 0 ? (
                  'Hết hàng'
                ) : (
                  <>
                    <span>🛒</span>
                    Thêm vào giỏ hàng
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
