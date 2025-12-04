import { useEffect, useState } from 'react'
import api from '../utils/api'
import './Orders.css'
export default function UserOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const pageSize = 10

  const loadOrders = () => {
    setLoading(true)
    api.get('/orders/my', { params: { page, limit: pageSize } })
      .then(({ data }) => {
        setOrders(data.orders || [])
        setPages(data.pages || 1)
      })
      .catch(err => setError(err?.response?.data?.message || 'Không tải được đơn hàng'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadOrders() }, [page])

  const getStatusBadge = (status) => {
    const map = {
      'Chờ xác nhận': 'status-pending',
      'Đã xác nhận': 'status-processing',
      'Đang giao hàng': 'status-shipped',
      'Đã giao': 'status-delivered',
      'Đã hủy': 'status-cancelled'
    }
    return <span className={`status-badge ${map[status] || 'status-unknown'}`}>{status}</span>
  }

  const updateStatus = async (orderId, payload) => {
    try {
      await api.put(`/orders/${orderId}/status`, payload)
      loadOrders()
    } catch (err) {
      alert(err?.response?.data?.message || 'Cập nhật thất bại')
    }
  }

  const handleCancel = (order) => {
    const reason = prompt('Nhập lý do hủy đơn:')
    if (!reason) return
    const orderId = order.id || order._id
    updateStatus(orderId, { status: 'Đã hủy', cancelReason: reason })
  }

  const handleConfirmReceived = (order) => {
    const orderId = order.id || order._id
    updateStatus(orderId, { status: 'Đã giao' })
  }

  return (
    <div className="container">
      <h2>Đơn hàng của bạn</h2>
      {loading ? <p>Đang tải...</p> : error ? <p className="error">{error}</p> : (
        <div className="orders-list">
          {orders.map(o => (
            <div key={o.id || o._id} className="order-card">
              <div className="order-header">
                <div><b>Mã đơn:</b> {o.id || o._id}</div>
                <div><b>Ngày:</b> {new Date(o.createdAt).toLocaleString('vi-VN')}</div>
              </div>
              <div className="order-status" style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom: '10px' }}>
                <span><b>Thanh toán:</b> {o.paymentMethod} ({o.paymentStatus === 'PAID' ? 'Đã thanh toán' : o.paymentStatus === 'PENDING' ? 'Chờ thanh toán' : 'Thất bại'})</span>
                <span><b>Trạng thái:</b> {getStatusBadge(o.status)}</span>
                <span><b>Tổng tiền:</b> {o.totalAmount.toLocaleString('vi-VN')}₫</span>
              </div>
              {o.shipping && (
                <div style={{ backgroundColor: '#f8f9fa', padding: '10px', marginBottom: '10px', borderRadius: '5px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#333' }}>Địa chỉ giao hàng</h4>
                  <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>Người nhận:</strong> {o.shipping.name}</p>
                  <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>Địa chỉ:</strong> {o.shipping.address}</p>
                  {o.shipping.province && <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>Tỉnh/TP:</strong> {o.shipping.province}</p>}
                  {o.shipping.district && <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>Quận/Huyện:</strong> {o.shipping.district}</p>}
                  {o.shipping.ward && <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>Phường/Xã:</strong> {o.shipping.ward}</p>}
                  <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>Số điện thoại:</strong> {o.shipping.phone}</p>
                </div>
              )}
              <div className="order-items">
                {o.items.map((it, idx) => (
                  <div key={idx} className="order-item">
                    <div className="item-image"><img src={it.image} alt={it.name} /></div>
                    <div className="item-info">
                      <div className="name">{it.name}</div>
                      <div className="meta">Màu: {it.color || '-'} | Size: {it.size || '-'}</div>
                    </div>
                    <div className="item-qty">x{it.quantity}</div>
                    <div className="item-price">{(it.price*it.quantity).toLocaleString('vi-VN')}₫</div>
                  </div>
                ))}
              </div>
              <div className="order-actions" style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:8 }}>
                {o.status === 'Đã giao' && <span className="muted">Đơn hàng đã hoàn tất</span>}
                {o.status === 'Đã hủy' && <span className="muted">Đơn hàng đã bị hủy</span>}
                {o.status === 'Đang giao hàng' && <button className="btn-outline" onClick={()=>handleConfirmReceived(o)}>Xác nhận đã nhận hàng</button>}
                {o.status !== 'Đã giao' && o.status !== 'Đã hủy' && o.status !== 'Đang giao hàng' && (
                  <button className="btn-danger" onClick={()=>handleCancel(o)}>Hủy đơn</button>
                )}
              </div>
              {o.status === 'Đã hủy' && <div><b>Lý do hủy:</b> {o.cancelReason} ({o.cancelledBy})</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
