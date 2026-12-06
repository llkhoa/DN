import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import Layout from '../../layout/Layout';
import userService from '../../../services/userService';
import productService from '../../../services/productService';
import '../../../styles/shop.css';
import '../../../styles/product.css';

const ShopPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  // Shop info states
  const [shopInfo, setShopInfo] = useState(null);
  const [shopLoading, setShopLoading] = useState(true);
  const [shopError, setShopError] = useState('');

  // Products states
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // Filter & Search states from URL
  const selectedCategoryId = searchParams.get('categoryId') || '';
  const searchKeyword = searchParams.get('keyword') || '';
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortOrder = searchParams.get('sortOrder') || 'DESC';
  const page = parseInt(searchParams.get('page') || '1');

  // Input keyword state for live typing
  const [keywordInput, setKeywordInput] = useState(searchKeyword);

  // Load shop profile and categories
  useEffect(() => {
    const loadShopInfo = async () => {
      setShopLoading(true);
      setShopError('');
      try {
        const res = await userService.getShopInfo(id);
        if (res.success && res.data) {
          setShopInfo(res.data);
        } else {
          setShopError(res.message || 'Không thể tải thông tin cửa hàng.');
        }
      } catch (err) {
        console.error('Lỗi tải thông tin shop:', err);
        setShopError('Cửa hàng không tồn tại hoặc có lỗi kết nối.');
      } finally {
        setShopLoading(false);
      }
    };

    loadShopInfo();
  }, [id]);

  // Load shop products based on filters
  useEffect(() => {
    const loadShopProducts = async () => {
      setProductsLoading(true);
      setProductsError('');
      try {
        const params = {
          page,
          limit: 9,
          sellerId: id,
          sortBy,
          sortOrder,
        };
        if (selectedCategoryId) params.categoryId = selectedCategoryId;
        if (searchKeyword) params.keyword = searchKeyword;

        const res = await productService.getProducts(params);
        if (res.success) {
          setProducts(res.data.products || []);
          setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
        } else {
          setProducts([]);
          setProductsError(res.message || 'Không thể tải danh sách sản phẩm.');
        }
      } catch (err) {
        console.error('Lỗi tải sản phẩm của shop:', err);
        setProducts([]);
        setProductsError('Lỗi kết nối máy chủ.');
      } finally {
        setProductsLoading(false);
      }
    };

    loadShopProducts();
  }, [id, selectedCategoryId, searchKeyword, page, sortBy, sortOrder]);

  // Update URL params helper
  const updateUrlParams = (newParamsObj) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(newParamsObj).forEach(([key, val]) => {
      if (val === null || val === undefined || val === '') {
        newParams.delete(key);
      } else {
        newParams.set(key, val);
      }
    });
    newParams.set('page', '1'); // Reset to page 1 on filter change
    setSearchParams(newParams);
  };

  // Handlers
  const handleCategorySelect = (catId) => {
    updateUrlParams({ categoryId: catId });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlParams({ keyword: keywordInput });
  };

  const handleSortChange = (e) => {
    const val = e.target.value;
    if (val === 'price_asc') {
      updateUrlParams({ sortBy: 'price', sortOrder: 'ASC' });
    } else if (val === 'price_desc') {
      updateUrlParams({ sortBy: 'price', sortOrder: 'DESC' });
    } else {
      updateUrlParams({ sortBy: 'createdAt', sortOrder: 'DESC' });
    }
  };

  const handlePageChange = (pageNum) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', pageNum.toString());
    setSearchParams(newParams);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  // Render main layout
  return (
    <Layout>
      <div className="container shop-container">
        {/* Breadcrumb */}
        <div style={{ marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          <Link to="/" style={{ color: 'var(--text-muted)' }}>Trang chủ</Link>
          <span style={{ margin: '0 0.5rem' }}>/</span>
          <span style={{ color: 'var(--text-main)' }}>Cửa hàng</span>
          {shopInfo && (
            <>
              <span style={{ margin: '0 0.5rem' }}>/</span>
              <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{shopInfo.seller?.name}</span>
            </>
          )}
        </div>

        {/* Shop Header Banner */}
        {shopLoading ? (
          <div className="shop-header-card flex-center" style={{ minHeight: '180px' }}>
            <i className="fa-solid fa-spinner fa-spin fa-2x"></i>
          </div>
        ) : shopError ? (
          <div className="shop-header-card flex-center" style={{ minHeight: '180px', background: '#fee2e2', color: '#b91c1c' }}>
            <div>
              <i className="fa-solid fa-circle-exclamation fa-2x" style={{ display: 'block', margin: '0 auto 0.75rem', textAlign: 'center' }}></i>
              <p style={{ fontWeight: 600 }}>{shopError}</p>
            </div>
          </div>
        ) : (
          <div className="shop-header-card">
            <div className="shop-header-content">
              <div className="shop-avatar-wrapper">
                {shopInfo.seller?.avatar ? (
                  <img src={shopInfo.seller.avatar} alt={shopInfo.seller.name} className="shop-avatar" />
                ) : (
                  <i className="fa-solid fa-shop shop-avatar-fallback"></i>
                )}
              </div>
              <div className="shop-info-main">
                <div className="shop-name-row">
                  <h1 className="shop-title">{shopInfo.seller?.name}</h1>
                  <span className="shop-badge">Cửa hàng uy tín</span>
                </div>
                <div className="shop-meta-text">
                  <i className="fa-solid fa-calendar-days"></i>
                  <span>Đã tham gia: {formatDate(shopInfo.seller?.createdAt)}</span>
                </div>
              </div>
              <div className="shop-stats-grid">
                <div className="shop-stat-box">
                  <span className="shop-stat-value">{shopInfo.productCount || 0}</span>
                  <span className="shop-stat-label">Sản phẩm</span>
                </div>
                <div className="shop-stat-box">
                  <span className="shop-stat-value">4.9 <i className="fa-solid fa-star" style={{ fontSize: '1rem', color: '#f59e0b' }}></i></span>
                  <span className="shop-stat-label">Đánh giá</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2 Column Shop Layout */}
        {!shopLoading && !shopError && (
          <div className="shop-layout">
            {/* Sidebar (Filters) */}
            <aside className="shop-sidebar">
              <div className="sidebar-widget">
                <h3 className="widget-title">Danh mục cửa hàng</h3>
                <ul className="category-filter-list">
                  <li>
                    <button
                      className={`category-filter-item ${!selectedCategoryId ? 'active' : ''}`}
                      onClick={() => handleCategorySelect('')}
                    >
                      <i className="fa-solid fa-border-all" style={{ marginRight: '8px', width: '16px' }}></i>
                      Tất cả sản phẩm
                    </button>
                  </li>
                  {shopInfo.categories?.map((cat) => (
                    <li key={cat.id}>
                      <button
                        className={`category-filter-item ${selectedCategoryId === cat.id ? 'active' : ''}`}
                        onClick={() => handleCategorySelect(cat.id)}
                      >
                        <i className={`fa-solid ${cat.icon || 'fa-tag'}`} style={{ marginRight: '8px', width: '16px' }}></i>
                        {cat.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Main Area */}
            <main className="shop-main-content">
              {/* Toolbar */}
              <div className="shop-toolbar">
                <form onSubmit={handleSearchSubmit} className="shop-search-wrapper">
                  <i className="fa-solid fa-magnifying-glass"></i>
                  <input
                    type="text"
                    placeholder="Tìm kiếm sản phẩm tại shop này..."
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                  />
                </form>

                <div className="shop-sort-wrapper">
                  <span>Sắp xếp:</span>
                  <select
                    className="shop-sort-select"
                    value={sortBy === 'price' ? `${sortBy}_${sortOrder.toLowerCase()}` : 'latest'}
                    onChange={handleSortChange}
                  >
                    <option value="latest">Mới nhất</option>
                    <option value="price_asc">Giá: Thấp đến Cao</option>
                    <option value="price_desc">Giá: Cao đến Thấp</option>
                  </select>
                </div>
              </div>

              {/* Products list state */}
              {productsLoading ? (
                <div className="flex-center" style={{ minHeight: '300px' }}>
                  <i className="fa-solid fa-spinner fa-spin fa-3x" style={{ color: 'var(--primary)' }}></i>
                </div>
              ) : productsError ? (
                <div className="flex-center" style={{ minHeight: '300px', flexDirection: 'column', gap: '1rem' }}>
                  <i className="fa-solid fa-circle-exclamation fa-3x" style={{ color: 'var(--danger)' }}></i>
                  <p>{productsError}</p>
                </div>
              ) : products.length > 0 ? (
                <>
                  <div className="products-grid">
                    {products.map((prod) => {
                      const discountPercent = prod.salePrice
                        ? Math.round(((prod.price - prod.salePrice) / prod.price) * 100)
                        : 0;
                      const activePrice = prod.salePrice || prod.price;
                      const defaultImg = prod.images && prod.images.length > 0
                        ? prod.images[0]
                        : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop';

                      return (
                        <div key={prod.id} className="product-card">
                          <Link to={`/products/${prod.slug}`} className="product-image-container">
                            <img
                              src={defaultImg}
                              alt={prod.name}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop';
                              }}
                            />
                            {discountPercent > 0 && (
                              <div className="product-sale-tag">Giảm {discountPercent}%</div>
                            )}
                          </Link>
                          <div className="product-info">
                            <span className="product-category">{prod.category?.name || 'Sản phẩm'}</span>
                            <Link to={`/products/${prod.slug}`} className="product-name">
                              {prod.name}
                            </Link>

                            <div className="product-rating">
                              <i className="fa-solid fa-star"></i>
                              <span>{prod.avgRating || '5.0'} ({prod.reviewCount || 0})</span>
                            </div>

                            <div className="product-price-row">
                              <span className="product-price">{formatPrice(activePrice)}</span>
                              {prod.salePrice && (
                                <span className="product-old-price">{formatPrice(prod.price)}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  {pagination.totalPages > 1 && (
                    <div className="shop-pagination">
                      <button
                        className="pagination-btn"
                        disabled={page === 1}
                        onClick={() => handlePageChange(page - 1)}
                      >
                        <i className="fa-solid fa-chevron-left"></i>
                      </button>
                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
                        <button
                          key={pNum}
                          className={`pagination-btn ${pNum === page ? 'active' : ''}`}
                          onClick={() => handlePageChange(pNum)}
                        >
                          {pNum}
                        </button>
                      ))}
                      <button
                        className="pagination-btn"
                        disabled={page === pagination.totalPages}
                        onClick={() => handlePageChange(page + 1)}
                      >
                        <i className="fa-solid fa-chevron-right"></i>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: '4rem 2rem',
                  background: 'white',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  <i className="fa-solid fa-box-open fa-4x" style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}></i>
                  <h3 style={{ marginBottom: '0.5rem', fontWeight: 700 }}>Không tìm thấy sản phẩm nào</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Shop hiện chưa đăng bán sản phẩm nào thuộc tiêu chí này.
                  </p>
                </div>
              )}
            </main>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ShopPage;
