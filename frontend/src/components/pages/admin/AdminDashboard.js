import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import adminService from '../../../services/adminService';
import orderService from '../../../services/orderService';
import promotionService from '../../../services/promotionService';
import { toast } from 'react-toastify';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview'); // overview, pending_products, users
  
  // Data states
  const [stats, setStats] = useState({ totalUsers: 0, totalProducts: 0, pendingProducts: 0, totalRevenue: 0, totalOrders: 0 });
  const [pendingProducts, setPendingProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderPage, setOrderPage] = useState(1);
  const [orderTotalPages, setOrderTotalPages] = useState(1);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [editingPromoId, setEditingPromoId] = useState(null);
  const [promoForm, setPromoForm] = useState({
    code: '',
    type: 'percent',
    value: '10',
    minOrderValue: '0',
    maxDiscount: '',
    usageLimit: '',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(false);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const loadStats = async () => {
    try {
      const res = await adminService.getStats();
      if (res.success) setStats(res.data);
    } catch (err) {
      console.error('Lỗi tải thống kê admin:', err);
    }
  };

  const loadPendingProducts = async () => {
    try {
      const res = await adminService.getPendingProducts();
      if (res.success) setPendingProducts(res.data);
    } catch (err) {
      console.error('Lỗi tải sản phẩm chờ duyệt:', err);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await adminService.getUsers();
      if (res.success) setUsers(res.data);
    } catch (err) {
      console.error('Lỗi tải danh sách user:', err);
    }
  };

  const loadOrders = async (page = orderPage, status = orderStatusFilter) => {
    try {
      const res = await adminService.getOrders({ page, limit: 10, status: status || undefined });
      if (res.success && res.data) {
        setOrders(res.data.orders || []);
        setOrderPage(res.data.page || 1);
        setOrderTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đơn hàng:', err);
    }
  };

  const loadMonthlyRevenue = async () => {
    try {
      const res = await adminService.getMonthlyRevenue();
      if (res.success) setMonthlyRevenue(res.data || []);
    } catch (err) {
      console.error('Lỗi tải doanh thu theo tháng:', err);
    }
  };

  const loadPromotions = async () => {
    try {
      const res = await promotionService.getAll();
      if (res.success) setPromotions(res.data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách mã giảm giá:', err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([loadStats(), loadPendingProducts(), loadUsers(), loadOrders(1, ''), loadMonthlyRevenue(), loadPromotions()])
      .finally(() => setLoading(false));
  }, []);

  const handleApproveProduct = async (id, approve) => {
    const status = approve ? 'approved' : 'rejected';
    const actionText = approve ? 'Duyệt' : 'Từ chối';
    if (window.confirm(`Bạn có chắc muốn ${actionText.toLowerCase()} sản phẩm này?`)) {
      try {
        const res = await adminService.updateProductStatus(id, status);
        if (res.success) {
          toast.success(`${actionText} sản phẩm thành công!`);
          await loadPendingProducts();
          await loadStats();
        }
      } catch (err) {
        toast.error(err.message || 'Thao tác thất bại');
      }
    }
  };

  const handleToggleUserActive = async (userId, userName) => {
    if (window.confirm(`Bạn có chắc muốn thay đổi trạng thái hoạt động của tài khoản "${userName}"?`)) {
      try {
        const res = await adminService.toggleUserActive(userId);
        if (res.success) {
          toast.success(res.message);
          await loadUsers();
          await loadStats();
        }
      } catch (err) {
        toast.error(err.message || 'Thao tác thất bại');
      }
    }
  };

  // Chuẩn bị dữ liệu biểu đồ
  const mockUserRolesData = [
    { name: 'Khách hàng', value: users.filter(u => u.role === 'customer').length || 10 },
    { name: 'Người bán', value: users.filter(u => u.role === 'seller').length || 3 },
    { name: 'Admin', value: users.filter(u => u.role === 'admin').length || 1 },
  ];

  const mockOverviewData = [
    { name: 'Đơn hàng', value: stats.totalOrders || 5 },
    { name: 'Sản phẩm', value: stats.totalProducts || 12 },
    { name: 'Người dùng', value: stats.totalUsers || 8 },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Header Dashboard */}
      <header className="app-header" style={{ position: 'static' }}>
        <div className="container header-container">
          <div className="logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
            <i className="fa-solid fa-user-shield"></i> ShopVN Admin
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Xin chào, <strong>{user?.name}</strong> (Quản trị viên)
            </span>
            <button className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }} onClick={logout}>
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      {/* Main dashboard body */}
      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div 
            className={`dashboard-menu-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <i className="fa-solid fa-chart-line"></i> Tổng quan hệ thống
          </div>
          <div 
            className={`dashboard-menu-item ${activeTab === 'pending_products' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending_products')}
          >
            <i className="fa-solid fa-clipboard-check"></i> Duyệt sản phẩm
            {pendingProducts.length > 0 && (
              <span className="badge badge-danger" style={{ marginLeft: 'auto', fontSize: '0.65rem' }}>
                {pendingProducts.length}
              </span>
            )}
          </div>
          <div 
            className={`dashboard-menu-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <i className="fa-solid fa-users-gear"></i> Quản lý tài khoản
          </div>
          <div 
            className={`dashboard-menu-item ${activeTab === 'orders_promotions' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders_promotions')}
          >
            <i className="fa-solid fa-tags"></i> Đơn hàng &amp; khuyến mãi
          </div>
        </aside>

        {/* Content Area */}
        <main className="dashboard-content">
          {loading ? (
            <div className="flex-center" style={{ minHeight: '300px' }}>
              <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ color: 'var(--primary)' }}></i>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div>
                  <div className="dashboard-header">
                    <h2>Báo cáo tổng quan hệ thống</h2>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Doanh thu tổng</h3>
                        <p>{formatPrice(stats.totalRevenue || 0)}</p>
                      </div>
                      <div className="metric-icon-box green">
                        <i className="fa-solid fa-sack-dollar"></i>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Đơn hàng</h3>
                        <p>{stats.totalOrders || 0}</p>
                      </div>
                      <div className="metric-icon-box blue">
                        <i className="fa-solid fa-file-invoice-dollar"></i>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Tổng User</h3>
                        <p>{stats.totalUsers || 0}</p>
                      </div>
                      <div className="metric-icon-box yellow">
                        <i className="fa-solid fa-users"></i>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Chờ duyệt</h3>
                        <p>{stats.pendingProducts || 0} SP</p>
                      </div>
                      <div className="metric-icon-box red">
                        <i className="fa-solid fa-hourglass-half"></i>
                      </div>
                    </div>
                  </div>

                  <div className="charts-row">
                    <div className="table-card" style={{ height: '350px' }}>
                      <h4>Quy mô dữ liệu (Số lượng)</h4>
                      <ResponsiveContainer width="100%" height="90%">
                        <BarChart data={mockOverviewData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="value" name="Số lượng thực tế" fill="var(--primary)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="table-card" style={{ height: '350px', display: 'flex', flexDirection: 'column' }}>
                      <h4>Cơ cấu tài khoản</h4>
                      <div style={{ flex: 1, position: 'relative' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={mockUserRolesData}
                              cx="50%"
                              cy="45%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {mockUserRolesData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend layout="horizontal" align="center" verticalAlign="bottom" />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRODUCT APPROVAL */}
              {activeTab === 'pending_products' && (
                <div>
                  <div className="dashboard-header">
                    <h2>Danh sách sản phẩm chờ duyệt</h2>
                  </div>

                  <div className="table-card">
                    {pendingProducts.length === 0 ? (
                      <div className="no-data-msg">
                        <i className="fa-solid fa-circle-check" style={{ color: 'var(--success)' }}></i>
                        <p>Tuyệt vời! Không có sản phẩm nào đang chờ duyệt.</p>
                      </div>
                    ) : (
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Ảnh</th>
                            <th>Tên sản phẩm</th>
                            <th>Giá niêm yết</th>
                            <th>Kho hàng</th>
                            <th>Người bán</th>
                            <th>Ngày gửi</th>
                            <th>Hành động</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pendingProducts.map((p) => {
                            const pImg = p.images && p.images.length > 0 ? p.images[0] : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop';
                            return (
                              <tr key={p.id}>
                                <td>
                                  <img src={pImg} alt="" style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover' }} />
                                </td>
                                <td>
                                  <strong>{p.name}</strong>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SKU: {p.sku || 'N/A'}</div>
                                </td>
                                <td>{formatPrice(p.price)}</td>
                                <td>{p.stock}</td>
                                <td>
                                  <strong>{p.seller?.name}</strong>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.seller?.email}</div>
                                </td>
                                <td>{new Date(p.createdAt).toLocaleDateString('vi-VN')}</td>
                                <td>
                                  <button 
                                    className="btn btn-primary"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', marginRight: '0.5rem', background: 'var(--success)' }}
                                    onClick={() => handleApproveProduct(p.id, true)}
                                  >
                                    Duyệt
                                  </button>
                                  <button 
                                    className="btn btn-secondary"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                    onClick={() => handleApproveProduct(p.id, false)}
                                  >
                                    Từ chối
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: USER MANAGEMENT */}
              {activeTab === 'users' && (
                <div>
                  <div className="dashboard-header">
                    <h2>Quản lý tài khoản hệ thống</h2>
                  </div>

                  <div className="table-card">
                    {users.length === 0 ? (
                      <div className="no-data-msg">
                        <i className="fa-solid fa-users-slash"></i>
                        <p>Hệ thống chưa có người dùng nào.</p>
                      </div>
                    ) : (
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Họ và tên</th>
                            <th>Email</th>
                            <th>Số điện thoại</th>
                            <th>Vai trò (Role)</th>
                            <th>Ngày tạo</th>
                            <th>Trạng thái</th>
                            <th>Hành động</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((u) => (
                            <tr key={u.id}>
                              <td><strong>{u.name}</strong></td>
                              <td>{u.email}</td>
                              <td>{u.phone || 'Chưa cập nhật'}</td>
                              <td>
                                <span className={`badge ${
                                  u.role === 'admin' ? 'badge-danger' : u.role === 'seller' ? 'badge-primary' : 'badge-success'
                                }`}>
                                  {u.role === 'admin' ? 'Admin' : u.role === 'seller' ? 'Seller' : 'Customer'}
                                </span>
                              </td>
                              <td>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
                              <td>
                                {u.isActive ? (
                                  <span className="badge badge-success" style={{ textTransform: 'none' }}>Đang hoạt động</span>
                                ) : (
                                  <span className="badge badge-danger" style={{ textTransform: 'none' }}>Bị khóa</span>
                                )}
                              </td>
                              <td>
                                <button 
                                  className="btn btn-outline"
                                  style={{ 
                                    padding: '0.25rem 0.5rem', 
                                    fontSize: '0.75rem', 
                                    color: u.isActive ? 'var(--danger)' : 'var(--success)',
                                    borderColor: u.isActive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'
                                  }}
                                  onClick={() => handleToggleUserActive(u.id, u.name)}
                                  disabled={u.role === 'admin'} // Không thể khoá admin
                                >
                                  {u.isActive ? 'Khoá' : 'Mở khoá'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: ORDERS & PROMOTIONS */}
              {activeTab === 'orders_promotions' && (
                <div>
                  <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Đơn hàng &amp; khuyến mãi</h2>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={async () => {
                        try {
                          const blob = await adminService.exportRevenueCsv();
                          const url = window.URL.createObjectURL(new Blob([blob]));
                          const link = document.createElement('a');
                          link.href = url;
                          link.setAttribute('download', 'doanh-thu-shopvn.csv');
                          document.body.appendChild(link);
                          link.click();
                          link.remove();
                        } catch {
                          toast.error('Không thể xuất báo cáo CSV');
                        }
                      }}
                    >
                      <i className="fa-solid fa-file-csv"></i> Xuất báo cáo CSV
                    </button>
                  </div>

                  {/* Doanh thu đơn đã giao */}
                  <div className="data-table-container" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
                    <h4 style={{ marginBottom: '0.75rem' }}>Doanh thu đơn đã giao · 12 tháng có dữ liệu gần nhất</h4>
                    {monthlyRevenue.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Chưa có doanh thu từ đơn đã giao.</p>
                    ) : (
                      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        {monthlyRevenue.map((r) => (
                          <div key={`${r.year}-${r.month}`} style={{ padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tháng {r.month}/{r.year} ({r.orderCount} đơn)</div>
                            <strong style={{ color: 'var(--primary)' }}>{formatPrice(r.revenue || 0)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quản lý đơn hàng */}
                  <div className="data-table-container" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h4>Quản lý đơn hàng</h4>
                      <select
                        className="form-control"
                        style={{ width: '220px' }}
                        value={orderStatusFilter}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOrderStatusFilter(val);
                          loadOrders(1, val);
                        }}
                      >
                        <option value="">Tất cả trạng thái</option>
                        <option value="pending">Chờ xác nhận</option>
                        <option value="confirmed">Đã xác nhận</option>
                        <option value="processing">Đang chuẩn bị</option>
                        <option value="shipped">Đang giao</option>
                        <option value="delivered">Đã giao</option>
                        <option value="cancelled">Đã huỷ</option>
                      </select>
                    </div>

                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Mã / Khách hàng</th>
                          <th>Tổng tiền</th>
                          <th>Trạng thái</th>
                          <th>Xử lý</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((ord) => {
                          const nextStatusMap = {
                            pending: { next: 'confirmed', label: 'Xác nhận' },
                            confirmed: { next: 'processing', label: 'Chuẩn bị' },
                            processing: { next: 'shipped', label: 'Giao hàng' },
                            shipped: { next: 'delivered', label: 'Hoàn tất' },
                          };
                          const nextAction = nextStatusMap[ord.status];
                          return (
                            <tr key={ord.id}>
                              <td>
                                <strong>{ord.orderCode}</strong>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  {ord.customer?.name || 'Khách hàng'} · {ord.customer?.email || ''}
                                </div>
                              </td>
                              <td><strong>{formatPrice(ord.finalAmount)}</strong></td>
                              <td><span className="badge badge-primary">{ord.status}</span></td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.4rem' }}>
                                  {nextAction && (
                                    <button
                                      type="button"
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                                      onClick={async () => {
                                        try {
                                          await orderService.updateOrderStatus(ord.id, { status: nextAction.next });
                                          toast.success('Đã cập nhật trạng thái đơn');
                                          loadOrders(orderPage, orderStatusFilter);
                                          loadStats();
                                          loadMonthlyRevenue();
                                        } catch (err) {
                                          toast.error(err.message || 'Cập nhật thất bại');
                                        }
                                      }}
                                    >
                                      {nextAction.label}
                                    </button>
                                  )}
                                  {['pending', 'confirmed', 'processing'].includes(ord.status) && (
                                    <button
                                      type="button"
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem', color: 'var(--danger)' }}
                                      onClick={async () => {
                                        if (!window.confirm(`Hủy đơn ${ord.orderCode}?`)) return;
                                        try {
                                          await orderService.updateOrderStatus(ord.id, { status: 'cancelled' });
                                          toast.success('Đã hủy đơn hàng');
                                          loadOrders(orderPage, orderStatusFilter);
                                        } catch (err) {
                                          toast.error(err.message || 'Hủy đơn thất bại');
                                        }
                                      }}
                                    >
                                      Hủy
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginTop: '1rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={orderPage <= 1}
                        onClick={() => loadOrders(orderPage - 1, orderStatusFilter)}
                      >
                        Trước
                      </button>
                      <span style={{ fontSize: '0.85rem' }}>Trang {orderPage}/{Math.max(1, orderTotalPages)}</span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={orderPage >= orderTotalPages}
                        onClick={() => loadOrders(orderPage + 1, orderStatusFilter)}
                      >
                        Sau
                      </button>
                    </div>
                  </div>

                  {/* Tạo & quản lý mã giảm giá */}
                  <div className="data-table-container" style={{ padding: '1.25rem' }}>
                    <h4 style={{ marginBottom: '1rem' }}>{editingPromoId ? 'Cập nhật mã giảm giá' : 'Tạo mã giảm giá'}</h4>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          const payload = {
                            code: promoForm.code.trim().toUpperCase(),
                            type: promoForm.type,
                            value: Number(promoForm.value),
                            minOrderValue: Number(promoForm.minOrderValue || 0),
                            maxDiscount: promoForm.maxDiscount ? Number(promoForm.maxDiscount) : null,
                            usageLimit: promoForm.usageLimit ? Number(promoForm.usageLimit) : null,
                            startDate: promoForm.startDate || new Date().toISOString(),
                            endDate: promoForm.endDate || new Date(Date.now() + 30 * 86400000).toISOString(),
                          };
                          if (editingPromoId) {
                            await promotionService.update(editingPromoId, payload);
                            toast.success('Đã cập nhật mã giảm giá');
                          } else {
                            await promotionService.create(payload);
                            toast.success('Đã tạo mã giảm giá');
                          }
                          setEditingPromoId(null);
                          setPromoForm({ code: '', type: 'percent', value: '10', minOrderValue: '0', maxDiscount: '', usageLimit: '', startDate: '', endDate: '' });
                          loadPromotions();
                        } catch (err) {
                          toast.error(err.message || 'Lưu mã giảm giá thất bại');
                        }
                      }}
                      style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}
                    >
                      <input className="form-control" placeholder="Mã (VD: WELCOME10)" value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} required />
                      <select className="form-control" value={promoForm.type} onChange={(e) => setPromoForm({ ...promoForm, type: e.target.value })}>
                        <option value="percent">Phần trăm</option>
                        <option value="fixed">Số tiền cố định</option>
                      </select>
                      <input type="number" className="form-control" placeholder="Giá trị giảm" value={promoForm.value} onChange={(e) => setPromoForm({ ...promoForm, value: e.target.value })} required />
                      <input type="number" className="form-control" placeholder="Đơn tối thiểu (đ)" value={promoForm.minOrderValue} onChange={(e) => setPromoForm({ ...promoForm, minOrderValue: e.target.value })} />
                      <input type="number" className="form-control" placeholder="Giảm tối đa (đ)" value={promoForm.maxDiscount} onChange={(e) => setPromoForm({ ...promoForm, maxDiscount: e.target.value })} />
                      <input type="number" className="form-control" placeholder="Giới hạn lượt" value={promoForm.usageLimit} onChange={(e) => setPromoForm({ ...promoForm, usageLimit: e.target.value })} />
                      <input type="datetime-local" className="form-control" value={promoForm.startDate} onChange={(e) => setPromoForm({ ...promoForm, startDate: e.target.value })} />
                      <input type="datetime-local" className="form-control" value={promoForm.endDate} onChange={(e) => setPromoForm({ ...promoForm, endDate: e.target.value })} />
                      <button type="submit" className="btn btn-primary">Lưu mã</button>
                    </form>

                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Mã</th>
                          <th>Giảm</th>
                          <th>Đã dùng / Giới hạn</th>
                          <th>Hết hạn</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {promotions.map((p) => (
                          <tr key={p.id}>
                            <td><strong>{p.code}</strong></td>
                            <td>{p.type === 'percent' ? `${Number(p.value).toFixed(2)}%` : formatPrice(p.value)}</td>
                            <td>{p.usedCount || 0} / {p.usageLimit || '∞'}</td>
                            <td>{p.endDate ? new Date(p.endDate).toLocaleString('vi-VN') : '-'}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                                  onClick={() => {
                                    setEditingPromoId(p.id);
                                    setPromoForm({
                                      code: p.code,
                                      type: p.type,
                                      value: String(p.value),
                                      minOrderValue: String(p.minOrderValue || 0),
                                      maxDiscount: p.maxDiscount ? String(p.maxDiscount) : '',
                                      usageLimit: p.usageLimit ? String(p.usageLimit) : '',
                                      startDate: p.startDate ? new Date(p.startDate).toISOString().slice(0, 16) : '',
                                      endDate: p.endDate ? new Date(p.endDate).toISOString().slice(0, 16) : '',
                                    });
                                  }}
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                                  onClick={async () => {
                                    try {
                                      await promotionService.update(p.id, { isActive: !p.isActive });
                                      toast.success(p.isActive ? 'Đã tạm dừng mã' : 'Đã kích hoạt mã');
                                      loadPromotions();
                                    } catch (err) {
                                      toast.error(err.message || 'Thao tác thất bại');
                                    }
                                  }}
                                >
                                  {p.isActive ? 'Tạm dừng' : 'Kích hoạt'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
