import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Layout from '../../layout/Layout';
import productService from '../../../services/productService';
import categoryService from '../../../services/categoryService';

const ProductListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // State bộ lọc cục bộ
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'DESC');

  const selectedCategoryId = searchParams.get('categoryId') || '';
  const searchKeyword = searchParams.get('keyword') || '';
  const page = parseInt(searchParams.get('page') || '1');

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await categoryService.getCategories();
        if (res.success && res.data?.length > 0) {
          setCategories(res.data);
        } else {
          setCategories([]);
        }
      } catch {
        setCategories([]);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const params = {
          page,
          limit: 12,
          sortBy,
          sortOrder,
        };
        if (selectedCategoryId) params.categoryId = selectedCategoryId;
        if (searchKeyword) params.keyword = searchKeyword;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;

        const res = await productService.getProducts(params);
        if (res.success) {
          setProducts(res.data?.products || []);
          setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
        } else {
          setProducts([]);
          setError(res.message || 'Không thể tải sản phẩm.');
        }
      } catch (err) {
        console.error('Không thể tải sản phẩm:', err);
        setProducts([]);
        setError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, [selectedCategoryId, searchKeyword, page, sortBy, sortOrder, searchParams]);

  const handlePriceFilterSubmit = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (minPrice) newParams.set('minPrice', minPrice);
    else newParams.delete('minPrice');
    if (maxPrice) newParams.set('maxPrice', maxPrice);
    else newParams.delete('maxPrice');
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleCategorySelect = (catId) => {
    const newParams = new URLSearchParams(searchParams);
    if (catId) newParams.set('categoryId', catId);
    else newParams.delete('categoryId');
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleSortChange = (e) => {
    const value = e.target.value;
    const newParams = new URLSearchParams(searchParams);
    if (value === 'price_asc') {
      setSortBy('price'); setSortOrder('ASC');
      newParams.set('sortBy', 'price'); newParams.set('sortOrder', 'ASC');
    } else if (value === 'price_desc') {
      setSortBy('price'); setSortOrder('DESC');
      newParams.set('sortBy', 'price'); newParams.set('sortOrder', 'DESC');
    } else {
      setSortBy('createdAt'); setSortOrder('DESC');
      newParams.set('sortBy', 'createdAt'); newParams.set('sortOrder', 'DESC');
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handlePageChange = (newPage) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', newPage.toString());
    setSearchParams(newParams);
  };

  const clearAllFilters = () => {
    setMinPrice(''); setMaxPrice('');
    setSortBy('createdAt'); setSortOrder('DESC');
    setSearchParams({});
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const renderProductsArea = () => {
    if (loading) {
      return (
        <div className="flex-center" style={{ minHeight: '300px' }}>
          <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ color: 'var(--primary)' }}></i>
        </div>
      );
    }

    if (error) {
      return (
        <div className="no-data-msg" style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ color: 'var(--warning)' }}></i>
          <p>{error}</p>
        </div>
      );
    }

    if (products.length === 0) {
      return (
        <div className="no-data-msg" style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
          <i className="fa-solid fa-box-open"></i>
          <p>Không tìm thấy sản phẩm nào{searchKeyword ? ` cho "${searchKeyword}"` : ''} phù hợp bộ lọc.</p>
          {(selectedCategoryId || searchKeyword || minPrice || maxPrice) && (
            <button onClick={clearAllFilters} className="btn btn-outline" style={{ marginTop: '1rem' }}>
              Xoá bộ lọc
            </button>
          )}
        </div>
      );
    }

    return (
      <>
        <div className="products-grid">
          {products.map((prod) => {
            const discountPercent = prod.salePrice
              ? Math.round(((prod.price - prod.salePrice) / prod.price) * 100)
              : 0;
            const activePrice = prod.salePrice || prod.price;
            const defaultImg = prod.images && prod.images.length > 0 ? prod.images[0] : null;

            return (
              <div key={prod.id} className="product-card">
                <Link to={`/products/${prod.slug}`} className="product-image-container">
                  {defaultImg ? (
                    <img src={defaultImg} alt={prod.name} onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }} />
                  ) : (
                    <div className="flex-center" style={{ height: '100%', color: 'var(--text-muted)' }}>
                      <i className="fa-solid fa-image fa-2x"></i>
                    </div>
                  )}
                  {discountPercent > 0 && (
                    <div className="product-sale-tag">Giảm {discountPercent}%</div>
                  )}
                </Link>
                <div className="product-info">
                  <span className="product-category">{prod.category?.name || '—'}</span>
                  <Link to={`/products/${prod.slug}`} className="product-name">{prod.name}</Link>
                  <div className="product-rating">
                    <i className="fa-solid fa-star"></i>
                    <span>{prod.avgRating || '0.0'} ({prod.reviewCount || 0})</span>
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

        {pagination.totalPages > 1 && (
          <div className="pagination-row">
            <button className="page-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>
              <i className="fa-solid fa-chevron-left"></i>
            </button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
              <button key={pNum} className={`page-btn ${page === pNum ? 'active' : ''}`} onClick={() => handlePageChange(pNum)}>
                {pNum}
              </button>
            ))}
            <button className="page-btn" disabled={page === pagination.totalPages} onClick={() => handlePageChange(page + 1)}>
              <i className="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <Layout>
      <div className="container" style={{ paddingBottom: '4rem' }}>
        <div className="product-list-layout">
          {/* Bộ lọc Sidebar */}
          <aside className="filter-sidebar">
            <div className="filter-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0 }}><i className="fa-solid fa-filter"></i> Bộ lọc</h4>
                <button
                  onClick={clearAllFilters}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  Xoá lọc
                </button>
              </div>
            </div>

            <div className="filter-section">
              <h4>Danh mục</h4>
              {categories.length > 0 ? (
                <div className="filter-categories-list">
                  <span
                    className={`filter-category-item ${!selectedCategoryId ? 'active' : ''}`}
                    onClick={() => handleCategorySelect('')}
                  >
                    Tất cả danh mục
                  </span>
                  {categories.map((cat) => (
                    <span
                      key={cat.id}
                      className={`filter-category-item ${selectedCategoryId === cat.id ? 'active' : ''}`}
                      onClick={() => handleCategorySelect(cat.id)}
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Chưa có danh mục.</p>
              )}
            </div>

            <div className="filter-section">
              <h4>Khoảng giá (VND)</h4>
              <form onSubmit={handlePriceFilterSubmit} className="price-range-inputs">
                <input
                  type="number"
                  placeholder="Từ"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="Đến"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" style={{ gridColumn: 'span 3', padding: '0.5rem', marginTop: '0.75rem', fontSize: '0.85rem' }}>
                  Áp dụng
                </button>
              </form>
            </div>
          </aside>

          {/* Danh sách sản phẩm */}
          <section>
            <div className="list-header-row">
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                  {searchKeyword ? `Kết quả cho "${searchKeyword}"` : 'Tất cả sản phẩm'}
                </h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  {loading ? 'Đang tải...' : `Tìm thấy ${pagination.total || products.length} sản phẩm`}
                </span>
              </div>
              <div>
                <select value={`${sortBy}_${sortOrder.toLowerCase()}`} onChange={handleSortChange}>
                  <option value="createdAt_desc">Mới nhất</option>
                  <option value="price_asc">Giá: Thấp đến Cao</option>
                  <option value="price_desc">Giá: Cao đến Thấp</option>
                </select>
              </div>
            </div>

            {renderProductsArea()}
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default ProductListPage;
