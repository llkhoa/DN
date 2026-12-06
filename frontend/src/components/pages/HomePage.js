import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Layout from '../layout/Layout';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';



const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [authModalInit, setAuthModalInit] = useState(null);

  // Auto-open auth modal if redirected with ?auth=login or ?auth=register
  useEffect(() => {
    const authParam = searchParams.get('auth');
    if (authParam === 'login' || authParam === 'register') {
      setAuthModalInit(authParam);
      // Remove the param from URL without reloading
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          productService.getProducts({ limit: 8 }),
          categoryService.getCategories()
        ]);
        
        if (prodRes?.success && prodRes?.data?.products?.length > 0) {
          setProducts(prodRes.data.products);
        } else {
          setProducts([]);
        }
        
        if (catRes?.success && catRes?.data?.length > 0) {
          setCategories(catRes.data);
        } else {
          setCategories([]);
        }
      } catch (err) {
        console.error('Lỗi khi tải trang chủ:', err);
        setProducts([]);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <Layout defaultAuthTab={authModalInit} onAuthModalClosed={() => setAuthModalInit(null)}>
      <div className="container" style={{ paddingBottom: '4rem' }}>
        {/* Hero Banner Section */}
        <section className="hero-section">
          <div className="container hero-content">
            <h1>Mua Sắm Thông Minh <br />Trải Nghiệm Đỉnh Cao</h1>
            <p>ShopVN cung cấp hàng ngàn sản phẩm chính hãng với mức giá ưu đãi hấp dẫn cùng chế độ bảo hành chuyên nghiệp.</p>
            <Link to="/products" className="btn btn-secondary" style={{ padding: '0.8rem 2rem', fontSize: '1rem' }}>
              Mua sắm ngay <i className="fa-solid fa-arrow-right"></i>
            </Link>
          </div>
          {/* Decorative background element */}
          <div style={{
            position: 'absolute',
            right: '-10%',
            top: '-20%',
            width: '600px',
            height: '600px',
            background: 'rgba(255, 255, 255, 0.05)',
            borderRadius: '50%',
            pointerEvents: 'none'
          }}></div>
        </section>

        {/* Categories Grid */}
        <section>
          <div className="section-title">
            <span>Danh mục nổi bật</span>
            <Link to="/products" style={{ fontSize: '0.9rem', fontWeight: 600 }}>Xem tất cả</Link>
          </div>
          <div className="categories-grid">
            {categories.length > 0 ? (
              categories.map((cat) => (
                <div 
                  key={cat.id} 
                  className="category-card"
                  onClick={() => navigate(`/products?categoryId=${cat.id}`)}
                >
                  <div className="category-icon">
                    <i className={`fa-solid ${cat.icon || 'fa-tag'}`}></i>
                  </div>
                  <h4>{cat.name}</h4>
                </div>
              ))
            ) : (
              <div className="no-data-msg" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem 0' }}>
                <p style={{ color: 'var(--text-muted)' }}>Chưa có danh mục nào.</p>
              </div>
            )}
          </div>
        </section>

        {/* Products Grid */}
        <section style={{ marginTop: '2rem' }}>
          <div className="section-title">
            <span>Sản phẩm mới nhất</span>
            <Link to="/products" style={{ fontSize: '0.9rem', fontWeight: 600 }}>Khám phá thêm</Link>
          </div>
          
          {loading ? (
            <div className="flex-center" style={{ minHeight: '200px' }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)' }}></i>
            </div>
          ) : products.length > 0 ? (
            <div className="products-grid">
              {products.map((prod) => {
                const discountPercent = prod.salePrice 
                  ? Math.round(((prod.price - prod.salePrice) / prod.price) * 100) 
                  : 0;
                const activePrice = prod.salePrice || prod.price;
                const defaultImg =  prod.images[0] 
                
                return (
                  <div key={prod.id} className="product-card">
                    <Link to={`/products/${prod.slug}`} className="product-image-container">
                      <img src={defaultImg} alt={prod.name} onError={(e) => {
                        e.target.onerror = null;
                      }} />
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
          ) : (
            <div className="no-data-msg" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem 0', background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '1rem', display: 'block' }}></i>
              <p style={{ color: 'var(--text-muted)' }}>Chưa có sản phẩm nào.</p>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default HomePage;
