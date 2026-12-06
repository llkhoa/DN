import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import sellerService from '../../../services/sellerService';
import productService from '../../../services/productService';
import orderService from '../../../services/orderService';
import categoryService from '../../../services/categoryService';
import ImageUploader from '../../common/ImageUploader';
import { toast } from 'react-toastify';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from 'recharts';

const SellerDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview'); // overview, products, add_product, orders
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Data states
  const [stats, setStats] = useState({ productsCount: 0, totalRevenue: 0, totalSold: 0 });
  const [chartData, setChartData] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form states
  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    price: '',
    salePrice: '',
    stock: '',
    categoryId: '',
    description: '',
    images: []
  });
  const [editingProduct, setEditingProduct] = useState(null);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const loadStats = async () => {
    try {
      const res = await sellerService.getStats();
      if (res.success) setStats(res.data);
    } catch (err) {
      console.error('Lỗi tải thống kê seller:', err);
    }
  };

  const loadChartData = async () => {
    try {
      const res = await sellerService.getMonthlyRevenue();
      if (res.success) {
        const formatted = res.data.map(row => ({
          name: `T${row.month}/${String(row.year).slice(2)}`,
          revenue: parseFloat(row.revenue) || 0,
          sales: parseInt(row.totalSold) || 0,
        }));
        setChartData(formatted);
      }
    } catch (err) {
      console.error('Lỗi tải biểu đồ doanh thu:', err);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await sellerService.getProducts();
      if (res.success) setProducts(res.data);
    } catch (err) {
      console.error('Lỗi tải sản phẩm seller:', err);
    }
  };

  const loadOrders = async () => {
    try {
      const res = await sellerService.getOrders();
      if (res.success) setOrders(res.data);
    } catch (err) {
      console.error('Lỗi tải đơn hàng seller:', err);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await categoryService.getCategories();
      if (res.success) setCategories(res.data);
    } catch (err) {
      console.error('Lỗi tải danh mục:', err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([loadStats(), loadChartData(), loadProducts(), loadOrders(), loadCategories()])
      .finally(() => setLoading(false));
  }, []);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newProduct,
        price: parseFloat(newProduct.price),
        salePrice: newProduct.salePrice ? parseFloat(newProduct.salePrice) : null,
        stock: parseInt(newProduct.stock),
        // newProduct.images là mảng [{url, publicId}] từ ImageUploader -> chỉ gửi URL lên backend
        images: newProduct.images.length > 0
          ? newProduct.images.map((img) => img.url)
          : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop'],
      };
      const res = await productService.createProduct(payload);
      if (res.success) {
        toast.success('Đã gửi sản phẩm phê duyệt!');
        setNewProduct({
          name: '',
          sku: '',
          price: '',
          salePrice: '',
          stock: '',
          categoryId: '',
          description: '',
          images: []
        });
        await loadProducts();
        await loadStats();
        setActiveTab('products');
      }
    } catch (err) {
      toast.error(err.message || 'Thêm sản phẩm thất bại');
    }
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const payload = {
        price: parseFloat(editingProduct.price),
        salePrice: editingProduct.salePrice ? parseFloat(editingProduct.salePrice) : null,
        stock: parseInt(editingProduct.stock),
        description: editingProduct.description,
        // editingProduct.images là mảng [{url, publicId}] từ ImageUploader -> chỉ gửi URL lên backend
        images: (editingProduct.images || []).map((img) => img.url),
      };
      const res = await productService.updateProduct(editingProduct.id, payload);
      if (res.success) {
        toast.success('Cập nhật sản phẩm thành công!');
        setEditingProduct(null);
        await loadProducts();
      }
    } catch (err) {
      toast.error(err.message || 'Cập nhật thất bại');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xoá sản phẩm này?')) {
      try {
        const res = await productService.deleteProduct(id);
        if (res.success) {
          toast.success('Đã xoá sản phẩm thành công');
          await loadProducts();
          await loadStats();
        }
      } catch (err) {
        toast.error(err.message || 'Xoá sản phẩm thất bại');
      }
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const res = await orderService.updateOrderStatus(orderId, { status });
      if (res.success) {
        toast.success('Đã cập nhật trạng thái đơn hàng');
        await loadOrders();
        await loadStats();
      }
    } catch (err) {
      toast.error(err.message || 'Cập nhật trạng thái thất bại');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved': return <span className="badge badge-success">Hoạt động</span>;
      case 'pending': return <span className="badge badge-warning">Chờ duyệt</span>;
      case 'rejected': return <span className="badge badge-danger">Từ chối</span>;
      case 'inactive': return <span className="badge">Ngưng bán</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Main dashboard body */}
      <div className="dashboard-layout" style={{ gridTemplateColumns: sidebarCollapsed ? '64px 1fr' : '260px 1fr' }}>
        {/* Sidebar */}
        <aside className="dashboard-sidebar" style={{ padding: sidebarCollapsed ? '1rem 0' : '0 1rem 2rem' }}>
          {/* Logo / Toggle */}
          <div
            onClick={() => setSidebarCollapsed(c => !c)}
            title={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              padding: sidebarCollapsed ? '1rem 0' : '1.5rem 1.25rem 1rem',
              cursor: 'pointer', borderBottom: '1px solid #1e293b',
              marginBottom: '0.75rem', justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              userSelect: 'none',
            }}
          >
            <i className="fa-solid fa-cart-shopping" style={{ fontSize: '1.2rem', color: 'var(--primary)', flexShrink: 0 }}></i>
            {!sidebarCollapsed && (
              <span style={{ fontWeight: 800, fontSize: '1rem', color: 'white', whiteSpace: 'nowrap' }}>ShopVN Seller</span>
            )}
          </div>
          <div
            className={`dashboard-menu-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => { setActiveTab('overview'); setEditingProduct(null); }}
            title="Thống kê"
            style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
          >
            <i className="fa-solid fa-chart-pie"></i>
            {!sidebarCollapsed && <span>Thống kê</span>}
          </div>
          <div
            className={`dashboard-menu-item ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => { setActiveTab('products'); setEditingProduct(null); }}
            title="Sản phẩm"
            style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
          >
            <i className="fa-solid fa-boxes-stacked"></i>
            {!sidebarCollapsed && <span>Sản phẩm</span>}
          </div>
          <div
            className={`dashboard-menu-item ${activeTab === 'add_product' ? 'active' : ''}`}
            onClick={() => { setActiveTab('add_product'); setEditingProduct(null); }}
            title="Thêm sản phẩm"
            style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
          >
            <i className="fa-solid fa-circle-plus"></i>
            {!sidebarCollapsed && <span>Thêm sản phẩm</span>}
          </div>
          <div
            className={`dashboard-menu-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => { setActiveTab('orders'); setEditingProduct(null); }}
            title="Đơn hàng"
            style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
          >
            <i className="fa-solid fa-truck-ramp-box"></i>
            {!sidebarCollapsed && <span>Đơn hàng</span>}
          </div>

          {/* Spacer + bottom actions */}
          <div style={{ marginTop: 'auto', borderTop: '1px solid #1e293b', paddingTop: '1rem' }}>
            {!sidebarCollapsed && (
              <div style={{ fontSize: '0.8rem', color: '#64748b', padding: '0 1.25rem 0.5rem', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {user?.name}
              </div>
            )}
            <div
              className="dashboard-menu-item"
              onClick={() => navigate('/')}
              title="Trang chủ"
              style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
            >
              <i className="fa-solid fa-house"></i>
              {!sidebarCollapsed && <span>Trang chủ</span>}
            </div>
            <div
              className="dashboard-menu-item"
              onClick={logout}
              title="Đăng xuất"
              style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', color: '#f87171' }}
            >
              <i className="fa-solid fa-right-from-bracket"></i>
              {!sidebarCollapsed && <span>Đăng xuất</span>}
            </div>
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
                    <h2>Tổng quan doanh thu</h2>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Doanh thu</h3>
                        <p>{formatPrice(stats.totalRevenue || 0)}</p>
                      </div>
                      <div className="metric-icon-box green">
                        <i className="fa-solid fa-wallet"></i>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Đã bán</h3>
                        <p>{stats.totalSold || 0} SP</p>
                      </div>
                      <div className="metric-icon-box blue">
                        <i class="fa-solid fa-cart-flatbed"></i>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-info">
                        <h3>Sản phẩm</h3>
                        <p>{stats.productsCount || 0} loại</p>
                      </div>
                      <div className="metric-icon-box yellow">
                        <i className="fa-solid fa-boxes-packing"></i>
                      </div>
                    </div>
                  </div>

                  <div className="charts-row">
                    <div className="table-card" style={{ height: '350px' }}>
                      <h4>Xu hướng doanh thu (VND)</h4>
                      {chartData.length === 0 ? (
                        <div className="flex-center" style={{ height: '80%', color: 'var(--text-muted)', flexDirection: 'column', gap: '0.5rem' }}>
                          <i className="fa-solid fa-chart-line" style={{ fontSize: '2rem' }}></i>
                          <span>Chưa có dữ liệu doanh thu</span>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="90%">
                          <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(0)}tr` : v)} />
                            <Tooltip formatter={(value) => formatPrice(value)} />
                            <Legend />
                            <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>

                    <div className="table-card" style={{ height: '350px' }}>
                      <h4>Sản phẩm đã bán</h4>
                      {chartData.length === 0 ? (
                        <div className="flex-center" style={{ height: '80%', color: 'var(--text-muted)', flexDirection: 'column', gap: '0.5rem' }}>
                          <i className="fa-solid fa-chart-bar" style={{ fontSize: '2rem' }}></i>
                          <span>Chưa có dữ liệu bán hàng</span>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="90%">
                          <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="sales" name="Số lượng bán" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRODUCTS */}
              {activeTab === 'products' && !editingProduct && (
                <div>
                  <div className="dashboard-header">
                    <h2>Danh sách sản phẩm của tôi</h2>
                  </div>

                  <div className="table-card">
                    {products.length === 0 ? (
                      <div className="no-data-msg">
                        <i className="fa-solid fa-box-open"></i>
                        <p>Bạn chưa đăng bán sản phẩm nào.</p>
                      </div>
                    ) : (
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Ảnh</th>
                            <th>Tên sản phẩm</th>
                            <th>Mã danh mục</th>
                            <th>Giá gốc</th>
                            <th>Giá sale</th>
                            <th>Kho hàng</th>
                            <th>Trạng thái</th>
                            <th>Hành động</th>
                          </tr>
                        </thead>
                        <tbody>
                          {products.map((p) => {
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
                                <td>{p.category?.name || 'Chưa phân loại'}</td>
                                <td>{formatPrice(p.price)}</td>
                                <td>{p.salePrice ? formatPrice(p.salePrice) : '-'}</td>
                                <td>
                                  {p.stock <= 5 ? (
                                    <span style={{ color: 'var(--danger)', fontWeight: 700 }}>{p.stock} (Sắp hết)</span>
                                  ) : (
                                    p.stock
                                  )}
                                </td>
                                <td>{getStatusBadge(p.status)}</td>
                                <td>
                                  <button
                                    className="btn btn-outline"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', marginRight: '0.5rem' }}
                                    onClick={() => setEditingProduct({
                                      ...p,
                                      // p.images là mảng URL string thuần từ backend -> chuẩn hoá sang {url, publicId}
                                      // để khớp định dạng mà ImageUploader cần (publicId: null vì ảnh cũ chưa có, không xoá được trên Cloudinary qua publicId)
                                      images: (p.images || []).map((url) => ({ url, publicId: null })),
                                    })}
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    className="btn btn-outline"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                                    onClick={() => handleDeleteProduct(p.id)}
                                    disabled={p.status === 'inactive'}
                                  >
                                    Xoá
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

              {/* EDITING PRODUCT MODAL INLINE */}
              {editingProduct && (
                <div className="form-card">
                  <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 800 }}>Cập nhật sản phẩm: {editingProduct.name}</h3>
                  <form onSubmit={handleUpdateProduct}>
                    <div className="form-grid-2">
                      <div className="form-group">
                        <label>Giá niêm yết (VND)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={editingProduct.price}
                          onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Giá khuyến mãi (VND) - Để trống nếu không giảm giá</label>
                        <input
                          type="number"
                          className="form-control"
                          value={editingProduct.salePrice || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, salePrice: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Số lượng kho hàng</label>
                      <input
                        type="number"
                        className="form-control"
                        value={editingProduct.stock}
                        onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Hình ảnh sản phẩm</label>
                      <ImageUploader
                        images={editingProduct.images || []}
                        onChange={(images) => setEditingProduct({ ...editingProduct, images })}
                        maxImages={8}
                      />
                    </div>
                    <div className="form-group">
                      <label>Mô tả sản phẩm</label>
                      <textarea
                        className="form-control"
                        rows="5"
                        value={editingProduct.description || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                      ></textarea>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                      <button type="submit" className="btn btn-primary">Xác nhận Lưu</button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setEditingProduct(null)}
                      >
                        Huỷ bỏ
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 3: ADD PRODUCT */}
              {activeTab === 'add_product' && (
                <div className="form-card">
                  <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 800 }}>Thêm sản phẩm mới</h3>
                  <form onSubmit={handleCreateProduct}>
                    <div className="form-group">
                      <label>Tên sản phẩm</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Nhập tên sản phẩm..."
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-grid-2">
                      <div className="form-group">
                        <label>Mã SKU</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Hệ thống tự động đánh mã"
                          value={editingProduct ? newProduct.sku : ''}
                          disabled
                          style={{ backgroundColor: '#f1f5f9', cursor: 'not-allowed' }}
                        />
                      </div>
                      <div className="form-group">
                        <label>Danh mục</label>
                        <select
                          className="form-control"
                          value={newProduct.categoryId}
                          onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                          required
                        >
                          <option value="">-- Chọn danh mục --</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-group">
                        <label>Giá bán niêm yết (VND)</label>
                        <input
                          type="number"
                          className="form-control"
                          placeholder="150000"
                          value={newProduct.price}
                          onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Giá khuyến mãi (VND) - Không bắt buộc</label>
                        <input
                          type="number"
                          className="form-control"
                          placeholder="120000"
                          value={newProduct.salePrice}
                          onChange={(e) => setNewProduct({ ...newProduct, salePrice: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Số lượng kho hàng ban đầu</label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="100"
                        value={newProduct.stock}
                        onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Hình ảnh sản phẩm</label>
                      <ImageUploader
                        images={newProduct.images}
                        onChange={(images) => setNewProduct({ ...newProduct, images })}
                        maxImages={8}
                      />
                    </div>

                    <div className="form-group">
                      <label>Mô tả chi tiết sản phẩm</label>
                      <textarea
                        className="form-control"
                        rows="5"
                        placeholder="Nhập mô tả các thuộc tính, thông số kỹ thuật..."
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                      ></textarea>
                    </div>

                    <button type="submit" className="btn btn-secondary" style={{ width: '100%', height: '48px', fontSize: '1rem', marginTop: '1rem' }}>
                      <i className="fa-solid fa-cloud-arrow-up"></i> Gửi sản phẩm đăng bán
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 4: ORDERS */}
              {activeTab === 'orders' && (
                <div>
                  <div className="dashboard-header">
                    <h2>Đơn đặt hàng sản phẩm của tôi</h2>
                  </div>

                  <div className="table-card">
                    {orders.length === 0 ? (
                      <div className="no-data-msg">
                        <i className="fa-solid fa-clipboard-list"></i>
                        <p>Chưa có đơn hàng nào cho sản phẩm của bạn.</p>
                      </div>
                    ) : (
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Mã đơn / Ngày</th>
                            <th>Sản phẩm</th>
                            <th>Khách hàng</th>
                            <th>PTTT</th>
                            <th>Ghi chú</th>
                            <th>Trạng thái</th>
                            <th>Hành động</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map((order) => {
                            let addr = {};
                            try { addr = typeof order.shippingAddress === 'string' ? JSON.parse(order.shippingAddress) : (order.shippingAddress || {}); } catch { }
                            const sellerItems = order.items || [];
                            return (
                              <tr key={order.id}>
                                <td>
                                  <strong>#{order.orderCode}</strong>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                                  </div>
                                </td>
                                <td>
                                  {sellerItems.map(item => (
                                    <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                                      {item.productImage && (
                                        <img src={item.productImage} alt="" style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'cover', flexShrink: 0 }} />
                                      )}
                                      <div>
                                        <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{item.productName}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                          x{item.quantity} · {formatPrice(item.price * item.quantity)}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </td>
                                <td>
                                  <div><strong>{addr.name}</strong></div>
                                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ĐT: {addr.phone}</div>
                                </td>
                                <td style={{ textTransform: 'uppercase' }}>{order.paymentMethod}</td>
                                <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{order.note || '—'}</td>
                                <td>{getStatusBadge(order.status)}</td>
                                <td>
                                  {order.status === 'pending' && (
                                    <button
                                      className="btn btn-primary"
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                      onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')}
                                    >
                                      Xác nhận
                                    </button>
                                  )}
                                  {order.status === 'confirmed' && (
                                    <button
                                      className="btn btn-secondary"
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                      onClick={() => handleUpdateOrderStatus(order.id, 'processing')}
                                    >
                                      Chuẩn bị hàng
                                    </button>
                                  )}
                                  {order.status === 'processing' && (
                                    <button
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: '#dbeafe', border: 'none' }}
                                      onClick={() => handleUpdateOrderStatus(order.id, 'shipped')}
                                    >
                                      Giao hàng
                                    </button>
                                  )}
                                  {order.status === 'shipped' && (
                                    <button
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: '#d1fae5', border: 'none', color: '#065f46' }}
                                      onClick={() => handleUpdateOrderStatus(order.id, 'delivered')}
                                    >
                                      Đã giao
                                    </button>
                                  )}
                                  {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                    <button
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--danger)', border: 'none', marginLeft: '0.25rem' }}
                                      onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                                    >
                                      Huỷ
                                    </button>
                                  )}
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
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default SellerDashboard;
