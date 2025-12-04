import { useNavigate } from 'react-router-dom'
import './ProductCard.css'
export default function ProductCard({ product = {} }) {
  const name = product.name || 'Sản phẩm'
  const firstArrayImage = Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null
  const img = firstArrayImage || product.thumbnail || product.image || product.img || 'https://via.placeholder.com/600x600?text=Product'
  const basePrice = Number(product.price ?? 0)
  const salePrice = product.salePrice != null ? Number(product.salePrice) : null
  const hasSale = salePrice != null && salePrice < basePrice && basePrice > 0
  const price = hasSale ? salePrice : basePrice
  const oldPrice = hasSale ? basePrice : null
  const createdAt = product.createdAt ? new Date(product.createdAt) : null
  const isNew = createdAt ? (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24) <= 30 : false
  const colors = Array.isArray(product.colors) ? product.colors : []
  const navigate = useNavigate()

  const handleClick = () => {
    navigate(`/product/${product._id || product.id}`)
  }

  // Map Vietnamese color names to CSS colors
  const colorToCss = (raw) => {
    if (!raw) return undefined
    const s = String(raw).trim()
    // Accept hex/rgb/hsl directly
    if (
      /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s) ||
      /^rgb/i.test(s) ||
      /^hsl/i.test(s)
    ) return s
    const norm = s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
    const map = {
      'den': '#000000',
      'black': '#000000',
      'trang': '#ffffff',
      'white': '#ffffff',
      'xam': '#bfbfbf',
      'ghi': '#bfbfbf',
      'gray': '#808080',
      'grey': '#808080',
      'ghi xam': '#bfbfbf',
      'do': '#ff4d4f',
      'red': '#ff4d4f',
      'xanh duong': '#1677ff',
      'xanh': '#69b1ff',
      'blue': '#1677ff',
      'xanh la': '#52c41a',
      'green': '#52c41a',
      'reu': '#556b2f',
      'vang': '#faad14',
      'vang nhat': '#ffe58f',
      'yellow': '#faad14',
      'hong': '#ff85c0',
      'pink': '#ff85c0',
      'nau': '#8b4513',
      'be': '#f5f5dc',
      'beige': '#f5f5dc',
    }
    return map[norm] || s
  }

  return (
    <div className="product-card" onClick={handleClick} style={{ cursor: 'pointer' }}>
      {isNew && (
        <span className="badge-new">HÀNG MỚI</span>
      )}
      {hasSale && (
        <span className="badge-sale">- {Math.round((1 - price / oldPrice) * 100)}%</span>
      )}
      <div className="thumb">
        <img src={img} alt={name} />
      </div>
      <div className="info">
        <div className="name" title={name}>{name}</div>
        {/* Optional small badges can be restored if needed */}
        <div className="price">
          <b>{Number(price).toLocaleString('vi-VN')}₫</b>
          {oldPrice && <span className="old">{Number(oldPrice).toLocaleString('vi-VN')}₫</span>}
        </div>
        {colors.length > 0 && (
          <div className="color-dots">
            {colors.slice(0, 5).map((c, idx) => (
              <span key={idx} className="dot-swatch" title={c} style={{ background: colorToCss(c) }} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
