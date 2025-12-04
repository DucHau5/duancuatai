import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../state/AuthContext.jsx'
import { useCart } from '../state/CartContext.jsx'
import './Header.css'

export default function Header() {
  const { user, logout } = useAuth()
  const { totalItems } = useCart()
  const location = useLocation()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')

  const hideCategoryBar = location.pathname === '/admin'

  const handleLogout = async () => {
    await logout()
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const q = keyword.trim()
    if (!q) return
    navigate(`/products?q=${encodeURIComponent(q)}`)
  }

  return (
    <header className="header header-sticky">
      <div className="header-top container">
        
       <div className="logo">
  <Link to="/">
    <img 
      src="https://img.freepik.com/premium-vector/vector-modern-monogram-initial-letter-aaa-logo-design-template_1156881-243.jpg"
      alt="Shop AAA Logo"
      className="logo-img"
    />
  </Link>
  <Link to="/">Shop AAA</Link>
</div>

        <form className="search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Tìm kiếm sản phẩm..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="submit">Tìm</button>
        </form>

        {/* Icons */}
        <div className="icons">
          {user ? (
            <>
              <span style={{ color: '#555' }}>Hi, {user.name || user.email || 'user'}</span>
              <button className="icon" onClick={handleLogout}>Đăng xuất</button>
            </>
          ) : (
            <>
              <Link className="icon" to="/login">Đăng nhập</Link>
            </>
          )}

          {!hideCategoryBar && (
            <Link className="icon cart-icon" to="/cart">
              🛒 {totalItems > 0 && <span className="cart-count">{totalItems}</span>}
            </Link>
          )}
           {user?.role !== 'admin' && (
  <Link to="/orders" className="icon-order-icon">
    🧾
  </Link>
)}
        </div>
      </div>
      
      {!hideCategoryBar && (
        <div className="category-bar">
  <div className="category-scroll container">
  <Link className="category-item" to="/products?filter=all">Sản phẩm</Link>
  <Link className="category-item" to="/products?filter=new">Hàng mới</Link>
  <Link className="category-item" to="/products?filter=ao">Áo nam</Link>
  <Link className="category-item" to="/products?filter=quan">Quần nam</Link>
  <Link className="category-item" to="/products?filter=phukien">Phụ kiện</Link>
</div>
</div>

      )}
    </header>
  )
}

// Thêm CSS cho cart count
const style = document.createElement('style');
style.textContent = `
  .cart-count {
    background: #ff4d4f;
    color: white;
    border-radius: 50%;
    padding: 2px 6px;
    font-size: 12px;
    font-weight: bold;
    margin-left: 4px;
    min-width: 18px;
    text-align: center;
    display: inline-block;
  }
    .icon-order-icon {
    background: #ff4d4f;
    color: white;
    border-radius: 50%;
    padding: 2px 6px;
    font-size: 12px;
    font-weight: bold;
    margin-left: 4px;
    min-width: 18px;
    text-align: center;
    display: inline-block;
  }
`;
if (!document.head.querySelector('style[data-cart-count]')) {
  style.setAttribute('data-cart-count', 'true');
  document.head.appendChild(style);
}
