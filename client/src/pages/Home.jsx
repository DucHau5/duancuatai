import { useEffect, useState } from 'react'
import api from '../utils/api'
import ProductCard from '../components/ProductCard.jsx'
import './Home.css'
const slides = [
  {
    id: 1,
    img: 'https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=1600&auto=format&fit=crop',
    title: 'Bộ sưu tập mới',
    desc: 'Năng động – Hiện đại',
  },
  {
    id: 2,
    img: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=1600&auto=format&fit=crop',
    title: 'Thoáng mát tối đa',
    desc: 'Chất liệu ProCool cho mùa hè',
  },
  {
    id: 3,
    img: 'https://file.hstatic.net/1000360022/file/1-01__10_.jpg',
    title: 'Phong cách đơn giản',
    desc: 'Thoải mái và bền bỉ mỗi ngày',
  },
]

export default function Home() {
  const [index, setIndex] = useState(0)
  const [products, setProducts] = useState([])
  const [byCat, setByCat] = useState({ ao: [], quan: [], phukien: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState({ ao: false, quan: false, phukien: false })

  // Carousel tự chạy
  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 5000)
    return () => clearInterval(t)
  }, [])

  const go = (dir) => setIndex((i) => (i + dir + slides.length) % slides.length)

  // Lấy sản phẩm từ API
  useEffect(() => {
    let mounted = true
    setLoading(true)
    api
      .get('/products', { params: { limit: 60 } })
      .then((res) => {
        if (!mounted) return
        const items = res.data?.items || []

        // Phân loại sản phẩm theo category
        const norm = (v) => (v || '').toString().trim().toLowerCase()
        const buckets = { ao: [], quan: [], phukien: [] }

        for (const p of items) {
          const c = norm(p.category)
          if (['áo', 'ao', 'tops', 'shirt'].some(k => c.includes(k))) buckets.ao.push(p)
          else if (['quần', 'quan', 'pants', 'jean', 'short'].some(k => c.includes(k))) buckets.quan.push(p)
          else if (
            ['phụ kiện','phu kien','phukien','accessor','dép','dep','sandals','slippers',
            'túi','tui','bag','mắt kính','mat kinh','glasses','sunglasses','nón','non','hat','cap']
            .some(k => c.includes(k))
          ) buckets.phukien.push(p)
        }

        setProducts(items)
        setByCat(buckets)
        setError(null)
      })
      .catch(() => { if (mounted) setError('Không tải được danh sách sản phẩm') })
      .finally(() => { if (mounted) setLoading(false) })

    return () => { mounted = false }
  }, [])

  // Lọc sản phẩm mới <30 ngày
  const newProducts = products.filter(p => {
    const createdAt = p.createdAt ? new Date(p.createdAt) : null
    return createdAt ? (Date.now() - createdAt.getTime()) / (1000*60*60*24) <= 30 : false
  })

  return (
    <main>
      {/* Hero carousel */}
      <section className="container">
        <div className="hero">
          {slides.map((s, i) => (
            <div key={s.id} className={`hero-slide ${i === index ? 'active' : ''}`}>
              <img className="hero-img" src={s.img} alt={s.title} />
              <div className="hero-overlay" />
              <div className="hero-content">
                <h1>{s.title}</h1>
                <p>{s.desc}</p>
              </div>
            </div>
          ))}
          <button className="hero-nav left" onClick={() => go(-1)}>{'<'}</button>
          <button className="hero-nav right" onClick={() => go(1)}>{'>'}</button>
          <div className="hero-dots">
            {slides.map((s, i) => (
              <button key={s.id} className={`dot ${i === index ? 'active' : ''}`} onClick={() => setIndex(i)} />
            ))}
          </div>
        </div>
      </section>

      {/* Feature icons */}
      <section className="container features">
        {[
          { icon: '🚚', title: 'Miễn phí vận chuyển', desc: 'Mọi đơn hàng' },
          { icon: '🔄', title: 'Đổi hàng tận nhà', desc: 'Trong vòng 15 ngày' },
          { icon: '💳', title: 'Thanh toán COD', desc: 'Yên tâm mua sắm' },
          { icon: '☎️', title: 'Hotline', desc: 'Hỗ trợ 8h30-24h00' },
        ].map((f, idx) => (
          <div key={idx} className="feature-item">
            <div className="feature-icon">{f.icon}</div>
            <div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Loading / Error */}
      <section className="container">
        {loading && <div className="loading">Đang tải sản phẩm...</div>}
        {error && !loading && <div className="error">{error}</div>}
      </section>

      {/* Hàng Mới */}
      {!loading && !error && newProducts.length > 0 && (
        <section className="container">
          <div className="section-header">
            <h2>Hàng Mới</h2>
          </div>
          <div className="product-grid">
            {newProducts.slice(0,5).map(p => (
              <ProductCard key={p._id || p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {!loading && !error &&
        ['ao', 'quan', 'phukien'].map(cat => (
          <section key={cat} className="container">
            <div className="section-header">
              <h2>{cat === 'ao' ? 'Áo' : cat === 'quan' ? 'Quần' : 'Phụ kiện'}</h2>
            </div>
            {byCat[cat].length > 0 ? (
              <>
                <div className="product-grid">
                  {(expanded[cat] ? byCat[cat] : byCat[cat].slice(0,5)).map(p => (
                    <ProductCard key={(p._id || p.id) + '-' + cat} product={p} />
                  ))}
                </div>
                {byCat[cat].length > 5 && (
                  <div className="section-actions" style={{ textAlign: 'center', marginTop: 12 }}>
                    <button className="btn-outline" onClick={() => setExpanded(s => ({ ...s, [cat]: !s[cat] }))}>
                      {expanded[cat] ? 'Thu gọn' : 'Xem tất cả'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty">Chưa có sản phẩm {cat === 'ao' ? 'Áo' : cat === 'quan' ? 'Quần' : 'Phụ kiện'}</div>
            )}
          </section>
        ))
      }
    </main>
  )
}
