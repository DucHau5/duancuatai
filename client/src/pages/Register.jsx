import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../state/AuthContext.jsx'
import './Register.css'
export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { register } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await register(name, email, password)
      const role = data?.user?.role
      navigate(role === 'admin' ? '/admin' : '/', { replace: true })
    } catch (err) {
      setError(err?.response?.data?.message || 'Đăng ký thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title">Tạo tài khoản mới</h1>
        <p className="auth-subtitle">Tham gia để nhận ưu đãi và trải nghiệm tốt nhất</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label className="auth-label">Họ tên</label>
            <input className="auth-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nguyễn Văn A" required />
          </div>
          <div className="auth-field">
            <label className="auth-label">Email</label>
            <input className="auth-input" value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" required />
          </div>
          <div className="auth-field">
            <label className="auth-label">Mật khẩu (≥ 6 ký tự)</label>
            <input className="auth-input" value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" required minLength={6} />
          </div>
          {error && <div className="auth-error">{error}</div>}
          <div className="auth-actions">
            <button type="submit" className="auth-button" disabled={loading}>{loading ? 'Đang xử lý...' : 'Đăng ký'}</button>
            <div className="auth-meta">
              <span>Đã có tài khoản?</span>
              <Link className="auth-link" to="/login">Đăng nhập</Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

