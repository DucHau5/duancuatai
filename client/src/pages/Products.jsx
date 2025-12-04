import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../utils/api'
import ProductCard from '../components/ProductCard.jsx'
import './Products.css'
const slugToCategory = {
  'ao-nam': 'Áo nam',
  'quan-nam': 'Quần nam',
  'phu-kien': 'Phụ kiện'
}

export default function Products() {
  const [searchParams] = useSearchParams()
  const q = (searchParams.get('q') || '').trim()
  const filter = searchParams.get('filter') || ''
  const slugCategory = searchParams.get('category') || ''
  const category = slugToCategory[slugCategory] || ''  // mapping slug -> DB
  const page = Number(searchParams.get('page') || 1)

  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    setLoading(true)
    api
      .get('/products', { params: { q, category, filter, page, limit: 24 } })
      .then(({ data }) => {
        if (!mounted) return
        setItems(data.items || [])
        setTotal(data.total || 0)
        setPages(data.pages || 1)
        setError('')
      })
      .catch(() => {
        if (!mounted) return
        setError('Không tải được sản phẩm')
      })
      .finally(() => mounted && setLoading(false))
    return () => { mounted = false }
  }, [q, category, filter, page])

  const title = useMemo(() => {
    if (q) return `Kết quả cho "${q}"`
    if (filter === 'new') return 'Hàng mới'
    if (category) return category
    return 'Tất cả sản phẩm'
  }, [q, category, filter])

  return (
    <main className="container">
      <div className="section-header">
        <h2>{title}</h2>
        <div className="muted">{total} kết quả</div>
      </div>

      {loading && <div className="loading">Đang tải...</div>}
      {!loading && error && <div className="error">{error}</div>}

      {!loading && !error && (
        items.length ? (
          <div className="product-grid">
            {items.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="empty">Không có sản phẩm phù hợp</div>
        )
      )}
    </main>
  )
}
