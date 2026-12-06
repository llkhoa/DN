import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useNotification } from '../../contexts/NotificationContext';
import AuthModal from '../common/AuthModal';

const Layout = ({ children, defaultAuthTab, onAuthModalClosed }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const { cartCount } = useCart();
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotification();
  const [keyword, setKeyword] = useState('');
  const navigate = useNavigate();
  const [authModal, setAuthModal] = useState({ open: false, tab: 'login' });
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const openLogin = () => setAuthModal({ open: true, tab: 'login' });
  const openRegister = () => setAuthModal({ open: true, tab: 'register' });
  const closeAuth = () => {
    setAuthModal({ open: false, tab: 'login' });
    if (onAuthModalClosed) onAuthModalClosed();
  };

  // Auto-open modal when redirected from ProtectedRoute
  useEffect(() => {
    if (defaultAuthTab) {
      setAuthModal({ open: true, tab: defaultAuthTab });
    }
  }, [defaultAuthTab]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (keyword.trim()) {
      navigate(`/products?keyword=${encodeURIComponent(keyword.trim())}`);
    } else {
      navigate('/products');
    }
  };
    // Đóng notification panel khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const handleNotifClick = (notif) => {
    markAsRead(notif.id);
    setNotifOpen(false);
    navigate('/orders');
  };
  const getStatusLabel = (status) => {
    const labels = {
      confirmed: 'Đã xác nhận',
      processing: 'Đang xử lý',
      shipped: 'Đang giao',
      delivered: 'Đã giao',
      cancelled: 'Đã huỷ',
      refunded: 'Hoàn tiền',
    };
    return labels[status] || status;
  };
  const getStatusColor = (status) => {
    const colors = {
      confirmed: '#2563eb',
      processing: '#f59e0b',
      shipped: '#8b5cf6',
      delivered: '#10b981',
      cancelled: '#ef4444',
      refunded: '#f59e0b',
    };
    return colors[status] || '#64748b';
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header className="app-header">
        <div className="container header-container">
          <Link to="/" className="logo">
            <i className="fa-solid fa-cart-shopping"></i> ShopVN
          </Link>
          
          <form className="search-bar" onSubmit={handleSearchSubmit}>
            <input 
              type="text" 
              placeholder="Tìm kiếm sản phẩm..." 
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <i className="fa-solid fa-magnifying-glass"></i>
          </form>

          <nav className="header-actions">
            <Link to="/products" className="btn btn-outline" style={{ border: 'none' }}>
              Sản phẩm
            </Link>
            
            {/* Giỏ hàng chỉ dành cho khách hàng hoặc khi chưa đăng nhập */}
            {(!isAuthenticated || user?.role === 'customer') && (
              <Link to="/cart" className="cart-icon-btn">
                <i className="fa-solid fa-bag-shopping"></i>
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </Link>
            )}
               {/* Notification Bell - chỉ hiện khi đã đăng nhập */}
            {isAuthenticated && (
              <div className="notif-wrapper" ref={notifRef}>
                <button
                  id="notification-bell-btn"
                  className="notif-bell-btn"
                  onClick={() => setNotifOpen((o) => !o)}
                  title="Thông báo"
                >
                  <i className="fa-solid fa-bell"></i>
                  {unreadCount > 0 && (
                    <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                  )}
                </button>
                {notifOpen && (
                  <div className="notif-panel" id="notification-panel">
                    <div className="notif-panel-header">
                      <span className="notif-panel-title">
                        <i className="fa-solid fa-bell"></i> Thông báo
                        {unreadCount > 0 && <span className="notif-count-chip">{unreadCount} mới</span>}
                      </span>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {unreadCount > 0 && (
                          <button className="notif-action-btn" onClick={markAllAsRead} title="Đánh dấu tất cả đã đọc">
                            <i className="fa-solid fa-check-double"></i>
                          </button>
                        )}
                        {notifications.length > 0 && (
                          <button className="notif-action-btn" onClick={clearAll} title="Xoá tất cả">
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="notif-list">
                      {notifications.length === 0 ? (
                        <div className="notif-empty">
                          <i className="fa-regular fa-bell-slash"></i>
                          <p>Chưa có thông báo nào</p>
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            id={`notif-item-${notif.id}`}
                            className={`notif-item ${notif.read ? 'notif-item--read' : 'notif-item--unread'}`}
                            onClick={() => handleNotifClick(notif)}
                          >
                            <div
                              className="notif-status-dot"
                              style={{ background: getStatusColor(notif.status) }}
                            />
                            <div className="notif-item-body">
                              <p className="notif-item-msg">{notif.message}</p>
                              <div className="notif-item-meta">
                                <span
                                  className="notif-item-status"
                                  style={{ color: getStatusColor(notif.status) }}
                                >
                                  {getStatusLabel(notif.status)}
                                </span>
                                <span className="notif-item-time">
                                  {new Date(notif.updatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                            {!notif.read && <div className="notif-unread-dot" />}
                          </div>
                        ))
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <div className="notif-panel-footer">
                        <button
                          className="notif-view-all-btn"
                          onClick={() => { setNotifOpen(false); navigate('/orders'); }}
                        >
                          Xem tất cả đơn hàng <i className="fa-solid fa-arrow-right"></i>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {isAuthenticated ? (
              <div className="user-nav-dropdown">
                <div className="user-profile-trigger">
                  <img 
                    src={user.avatar || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'} 
                    alt={user.name} 
                    className="user-avatar"
                  />
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user.name}</span>
                  <i className="fa-solid fa-chevron-down" style={{ fontSize: '0.75rem', color: '#64748b' }}></i>
                </div>
                <div className="dropdown-menu">
                  <Link to="/profile" className="dropdown-item">
                    <i className="fa-solid fa-user-circle"></i> Tài khoản của tôi
                  </Link>
                  <div className="dropdown-divider"></div>
                  {user.role === 'customer' && (
                    <>
                      <Link to="/orders" className="dropdown-item">
                        <i className="fa-solid fa-clipboard-list"></i> Đơn hàng của tôi
                      </Link>
                      <div className="dropdown-divider"></div>
                    </>
                  )}
                  {user.role === 'seller' && (
                    <>
                      <Link to="/seller" className="dropdown-item">
                        <i className="fa-solid fa-store"></i> Dashboard Người bán
                      </Link>
                      <div className="dropdown-divider"></div>
                    </>
                  )}
                  {user.role === 'admin' && (
                    <>
                      <Link to="/admin" className="dropdown-item">
                        <i className="fa-solid fa-user-shield"></i> Dashboard Admin
                      </Link>
                      <div className="dropdown-divider"></div>
                    </>
                  )}
                  <div className="dropdown-item" onClick={logout} style={{ color: 'var(--danger)' }}>
                    <i className="fa-solid fa-right-from-bracket"></i> Đăng xuất
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={openLogin} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>Đăng nhập</button>
                <button onClick={openRegister} className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Đăng ký</button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <AuthModal isOpen={authModal.open} onClose={closeAuth} defaultTab={authModal.tab} />

      <main style={{ flex: '1', display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>

      <footer className="app-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col">
              <h2 className="logo" style={{ color: 'white', marginBottom: '1rem' }}>
                <i className="fa-solid fa-cart-shopping"></i> ShopVN
              </h2>
              <p>Nền tảng thương mại điện tử hàng đầu cung cấp trải nghiệm mua sắm đa danh mục an toàn, tiện lợi và nhanh chóng.</p>
              <div className="footer-socials">
                <a href="#facebook"><i className="fa-brands fa-facebook"></i></a>
                <a href="#instagram"><i className="fa-brands fa-instagram"></i></a>
                <a href="#youtube"><i className="fa-brands fa-youtube"></i></a>
              </div>
            </div>
            <div className="footer-col">
              <h3>Về ShopVN</h3>
              <ul>
                <li><a href="#about">Giới thiệu</a></li>
                <li><a href="#career">Tuyển dụng</a></li>
                <li><a href="#press">Truyền thông</a></li>
                <li><a href="#blog">Blog</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h3>Hỗ trợ khách hàng</h3>
              <ul>
                <li><a href="#faq">Trung tâm trợ giúp</a></li>
                <li><a href="#returns">Chính sách hoàn trả</a></li>
                <li><a href="#shipping">Vận chuyển</a></li>
                <li><a href="#payment">Phương thức thanh toán</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h3>Liên hệ</h3>
              <p><i className="fa-solid fa-location-dot" style={{ marginRight: '0.5rem' }}></i> 235 Hoàng Quốc Việt, Bắc Từ Liêm, Hà Nội</p>
              <p><i className="fa-solid fa-phone" style={{ marginRight: '0.5rem' }}></i> +84 123 456 789</p>
              <p><i className="fa-solid fa-envelope" style={{ marginRight: '0.5rem' }}></i> support@shopvn.com</p>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; {new Date().getFullYear()} ShopVN. Đã đăng ký bản quyền.</p>
            <p style={{ display: 'flex', gap: '1.5rem' }}>
              <a href="#privacy" style={{ color: '#94a3b8' }}>Quyền riêng tư</a>
              <a href="#terms" style={{ color: '#94a3b8' }}>Điều khoản dịch vụ</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
