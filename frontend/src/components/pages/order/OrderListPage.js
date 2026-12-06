import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../layout/Layout';
import orderService from '../../../services/orderService';
import { toast } from 'react-toastify';

const OrderListPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchCode, setSearchCode] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedHistory, setExpandedHistory] = useState({});

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orderService.getOrders();
      if (res.success) {
        setOrders(res.data || []);
      }
    } catch (err) {
      console.error('Không thể tải danh sách đơn hàng:', err);
      toast.error('Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN').format(Number(price || 0)) + 'đ';
  };

  const formatDateTime = (dateVal) => {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    return d.toLocaleTimeString('vi-VN', { hour12: false }) + ' ' + d.toLocaleDateString('vi-VN');
  };

  const parseShippingAddress = (addr) => {
    if (!addr) return null;
    if (typeof addr === 'object') return addr;
    try {
      return JSON.parse(addr);
    } catch {
      return null;
    }
  };

  const toggleHistory = (orderId) => {
    setExpandedHistory((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const handleCancelOrder = async (order) => {
    if (!window.confirm(`Bạn có chắc muốn hủy đơn hàng #${order.orderCode}?`)) return;
    try {
      const res = await orderService.cancelOrder(order.id);
      if (res.success) {
        toast.success(res.message || 'Đã hủy đơn hàng');
        fetchOrders();
      }
    } catch (err) {
      toast.error(err.message || 'Không thể hủy đơn hàng');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">CHỜ XÁC NHẬN</span>;
      case 'confirmed':
        return <span className="badge badge-primary">ĐÃ XÁC NHẬN</span>;
      case 'processing':
        return <span className="badge badge-primary">ĐANG CHUẨN BỊ</span>;
      case 'shipped':
        return <span className="badge badge-primary">ĐANG GIAO</span>;
      case 'delivered':
        return <span className="badge badge-success">ĐÃ GIAO</span>;
      case 'cancelled':
        return <span className="badge badge-danger">ĐÃ HUỶ</span>;
      case 'refunded':
        return <span className="badge badge-danger">ĐÃ HOÀN TIỀN</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchStatus = !statusFilter || order.status === statusFilter;
    const matchCode = !searchCode.trim() || order.orderCode?.toLowerCase().includes(searchCode.trim().toLowerCase());
    return matchStatus && matchCode;
  });

  return (
    <Layout>
      <div className="container order-list-page" style={{ paddingBottom: '4rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.25rem' }}>Đơn hàng của tôi</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Theo dõi hành trình giao hàng và lịch sử xử lý đơn.
          </p>
        </div>

        {/* Filter bar */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            placeholder="Tìm theo mã đơn hàng..."
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            style={{ flex: '1 1 260px' }}
          />
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '220px' }}
          >
            <option value="">Tất cả trạng thái ({orders.length})</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="processing">Đang chuẩn bị</option>
            <option value="shipped">Đang giao</option>
            <option value="delivered">Đã giao</option>
            <option value="cancelled">Đã huỷ</option>
          </select>
          <button type="button" className="btn btn-outline" onClick={fetchOrders}>
            Làm mới
          </button>
        </div>

        {loading ? (
          <div className="flex-center" style={{ minHeight: '300px' }}>
            <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ color: 'var(--primary)' }}></i>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="no-data-msg" style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', padding: '4rem 2rem' }}>
            <i className="fa-solid fa-clipboard-list"></i>
            <h3 style={{ margin: '1rem 0' }}>Không tìm thấy đơn hàng nào</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Hãy sắm ngay các sản phẩm yêu thích nhé!</p>
            <Link to="/products" className="btn btn-primary">Khám phá sản phẩm</Link>
          </div>
        ) : (
          <div>
            {filteredOrders.map((order) => {
              const addr = parseShippingAddress(order.shippingAddress);
              const isExpanded = !!expandedHistory[order.id];
              const events = order.events || [];

              return (
                <div key={order.id} className="order-card" style={{ marginBottom: '1.25rem' }}>
                  <div className="order-header">
                    <div>
                      <strong style={{ fontSize: '1rem' }}>#{order.orderCode}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {formatDateTime(order.createdAt)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      {getStatusBadge(order.status)}
                    </div>
                  </div>

                  <div className="order-body">
                    {order.items?.map((item) => (
                      <div key={item.id} className="order-item-row">
                        <img
                          src={item.productImage || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop'}
                          alt={item.productName}
                          className="order-item-img"
                        />
                        <div className="order-item-info">
                          <h5>{item.productName}</h5>
                          <p>{item.quantity} x {formatPrice(item.price)}</p>
                        </div>
                        <div className="order-item-price">
                          {formatPrice(Number(item.price) * item.quantity)}
                        </div>
                      </div>
                    ))}

                    {addr && (
                      <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9', fontSize: '0.88rem' }}>
                        <div>
                          <strong>{addr.name}</strong> · {addr.phone}
                        </div>
                        <div style={{ color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {[addr.address, addr.ward, addr.district, addr.province].filter(Boolean).join(', ')}
                        </div>
                        {order.note && (
                          <div style={{ marginTop: '0.25rem', color: 'var(--text-muted)' }}>
                            Ghi chú: <em>"{order.note}"</em>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Breakdown tài chính */}
                    <div style={{ marginTop: '0.85rem', fontSize: '0.88rem', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                      <span>Tiền hàng: {formatPrice(order.totalAmount)}</span>
                      <span>Vận chuyển: {formatPrice(order.shippingFee)}</span>
                      {Number(order.discountAmount) > 0 && (
                        <span>Giảm giá: -{formatPrice(order.discountAmount)}</span>
                      )}
                      <strong>Thanh toán: {formatPrice(order.finalAmount)}</strong>
                    </div>

                    <div style={{ marginTop: '0.4rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Thanh toán khi nhận hàng · {order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                    </div>

                    <div style={{ marginTop: '0.9rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.35rem 0.8rem', fontSize: '0.85rem' }}
                        onClick={() => toggleHistory(order.id)}
                      >
                        Lịch sử đơn hàng
                      </button>
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ padding: '0.35rem 0.8rem', fontSize: '0.85rem' }}
                          onClick={() => handleCancelOrder(order)}
                        >
                          Huỷ đơn hàng
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div style={{
                        marginTop: '1rem',
                        padding: '1rem',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                      }}>
                        <strong style={{ display: 'block', marginBottom: '0.6rem', fontSize: '0.9rem' }}>
                          Lịch sử xử lý
                        </strong>
                        {events.length === 0 ? (
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            1. Đặt hàng thành công ({formatDateTime(order.createdAt)})
                          </div>
                        ) : (
                          <ol style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem' }}>
                            {events.map((ev) => (
                              <li key={ev.id} style={{ marginBottom: '0.4rem' }}>
                                <div>{ev.message}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  {formatDateTime(ev.createdAt)}
                                </div>
                              </li>
                            ))}
                          </ol>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ marginTop: '0.6rem', padding: '0.25rem 0.7rem', fontSize: '0.8rem' }}
                          onClick={() => toggleHistory(order.id)}
                        >
                          Thu gọn
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default OrderListPage;
