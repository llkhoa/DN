import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Layout from '../../layout/Layout';
import productService from '../../../services/productService';
import reviewService from '../../../services/reviewService';
import { useCart } from '../../../contexts/CartContext';
import { useAuth } from '../../../contexts/AuthContext';
import { toast } from 'react-toastify';
import ImageUploader from '../../common/ImageUploader';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const { addToCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');
  const [activeTab, setActiveTab] = useState('desc'); // 'desc' | 'reviews'

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true); setError('');
      try {
        const res = await productService.getProduct(slug);
        if (res.success && res.data) {
          setProduct(res.data);
          setActiveImage(res.data.images?.[0] || '');
          const rev = await reviewService.getProductReviews(res.data.id);
          if (rev.success) setReviews(rev.data);
        } else { setError('Không tìm thấy sản phẩm.'); }
      } catch (err) { setError('Không thể tải sản phẩm.'); }
      finally { setLoading(false); }
    };
    loadProduct();
  }, [slug]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    if (!product) return;
    await addToCart(product, quantity);
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

  const renderStars = (rating) => {
    return [1, 2, 3, 4, 5].map(i => (
      <i key={i} className={`fa-${i <= rating ? 'solid' : 'regular'} fa-star`}
        style={{ color: i <= rating ? '#f59e0b' : '#d1d5db', fontSize: '0.85rem' }}></i>
    ));
  };

  if (loading) return (
    <Layout><div className="flex-center" style={{ minHeight: '400px' }}>
      <i className="fa-solid fa-spinner fa-spin fa-3x" style={{ color: 'var(--primary)' }}></i>
    </div></Layout>
  );
  if (error || !product) return (
    <Layout><div className="container" style={{ margin: '4rem auto', textAlign: 'center' }}>
      <i className="fa-solid fa-box-open" style={{ fontSize: '3rem', color: 'var(--text-muted)', display: 'block', marginBottom: '1rem' }}></i>
      <h2 style={{ marginBottom: '0.75rem' }}>Không tìm thấy sản phẩm</h2>
      <Link to="/products" className="btn btn-primary">Quay lại danh sách</Link>
    </div></Layout>
  );

  const discountPercent = product.salePrice
    ? Math.round(((product.price - product.salePrice) / product.price) * 100) : 0;
  const activePrice = product.salePrice || product.price;

  return (
    <Layout>
      <div className="container" style={{ paddingBottom: '4rem' }}>
        {/* Breadcrumb */}
        <div style={{ marginTop: '1.5rem', marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          <Link to="/" style={{ color: 'var(--text-muted)' }}>Trang chủ</Link>
          <span style={{ margin: '0 0.5rem' }}>/</span>
          <Link to="/products" style={{ color: 'var(--text-muted)' }}>Sản phẩm</Link>
          <span style={{ margin: '0 0.5rem' }}>/</span>
          <span style={{ color: 'var(--text-main)' }}>{product.name}</span>
        </div>

        <div className="detail-layout">
          {/* Gallery */}
          <div className="detail-gallery">
            <div className="detail-main-img">
              {activeImage
                ? <img src={activeImage} alt={product.name} onError={e => { e.target.onerror = null; e.target.style.display = 'none'; }} />
                : <div className="flex-center" style={{ height: '100%', color: 'var(--text-muted)', flexDirection: 'column', gap: '0.5rem' }}>
                    <i className="fa-solid fa-image fa-3x"></i><span>Chưa có ảnh</span>
                  </div>
              }
            </div>
            {product.images && product.images.length > 1 && (
              <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto' }}>
                {product.images.map((img, i) => (
                  <div key={i} onClick={() => setActiveImage(img)} style={{
                    width: '80px', height: '80px', borderRadius: '8px', flexShrink: 0, cursor: 'pointer', overflow: 'hidden',
                    border: `2px solid ${activeImage === img ? 'var(--primary)' : 'var(--border-color)'}`,
                  }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Thông tin sản phẩm */}
          <div className="detail-info">
            <span className="detail-category-tag">{product.category?.name || 'Danh mục'}</span>
            <h1 className="detail-name">{product.name}</h1>

            <div className="detail-meta">
              <span className="detail-rating">
                {renderStars(Math.round(product.avgRating || 0))}
                <span style={{ marginLeft: '6px', fontWeight: 600 }}>{product.avgRating || '0.0'}</span>
              </span>
              <span>•</span>
              <span>{reviews.length} đánh giá</span>
              <span>•</span>
              <span>Đã bán: <strong>{product.soldCount || 0}</strong></span>
              <span>•</span>
              <span>Người bán: <strong>
                {product.seller?.id ? (
                  <Link to={`/shop/${product.seller.id}`} style={{ color: 'var(--primary)' }}>
                    {product.seller.name}
                  </Link>
                ) : '—'}
              </strong></span>
            </div>

            <div className="detail-prices">
              <span className="detail-price">{formatPrice(activePrice)}</span>
              {product.salePrice && <span className="detail-old-price">{formatPrice(product.price)}</span>}
              {discountPercent > 0 && (
                <span className="badge badge-danger" style={{ fontSize: '0.85rem' }}>Giảm {discountPercent}%</span>
              )}
            </div>

            <div className="purchase-section">
              <div className="quantity-input">
                <button onClick={() => setQuantity(p => Math.max(1, p - 1))} disabled={quantity <= 1}>-</button>
                <input type="text" value={quantity} readOnly />
                <button onClick={() => setQuantity(p => Math.min(product.stock, p + 1))} disabled={quantity >= product.stock}>+</button>
              </div>
              <div className="stock-status">
                <span>Tình trạng: </span>
                {product.stock > 0
                  ? <span style={{ color: 'var(--success)' }}>Còn {product.stock} sản phẩm</span>
                  : <span style={{ color: 'var(--danger)' }}>Hết hàng</span>}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                onClick={handleAddToCart}
                className="btn btn-primary"
                disabled={product.stock === 0}
                style={{ flex: 1, minWidth: '160px', height: '48px', fontSize: '1rem' }}
              >
                <i className="fa-solid fa-cart-plus"></i> Thêm vào giỏ hàng
              </button>
              <button
                onClick={async () => { await handleAddToCart(); if (isAuthenticated) navigate('/cart'); }}
                className="btn btn-secondary"
                disabled={product.stock === 0}
                style={{ flex: 1, minWidth: '160px', height: '48px', fontSize: '1rem' }}
              >
                <i className="fa-solid fa-bolt"></i> Mua ngay
              </button>
            </div>

            {/* Cam kết */}
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px', flexWrap: 'wrap' }}>
              {[
                { icon: 'fa-shield-halved', text: 'Hàng chính hãng' },
                { icon: 'fa-rotate-left', text: 'Đổi trả 7 ngày' },
                { icon: 'fa-truck-fast', text: 'Giao hàng nhanh' },
              ].map(item => (
                <div key={item.icon} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  <i className={`fa-solid ${item.icon}`} style={{ color: 'var(--primary)' }}></i>
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tabs: Mô tả / Đánh giá */}
        <div style={{ marginTop: '3rem' }}>
          <div style={{ display: 'flex', borderBottom: '2px solid var(--border-color)', marginBottom: '2rem' }}>
            {[
              { key: 'desc', label: 'Mô tả sản phẩm' },
              { key: 'reviews', label: `Đánh giá (${reviews.length})` },
            ].map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
                padding: '0.75rem 1.5rem', border: 'none', background: 'none', cursor: 'pointer',
                fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-muted)',
                borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
                marginBottom: '-2px', fontSize: '0.95rem',
              }}>{tab.label}</button>
            ))}
          </div>

          {activeTab === 'desc' && (
            <div style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', padding: '2rem' }}>
              {product.description
                ? <p style={{ whiteSpace: 'pre-line', lineHeight: 1.8, color: 'var(--text-main)' }}>{product.description}</p>
                : <p style={{ color: 'var(--text-muted)' }}>Sản phẩm chưa có mô tả chi tiết.</p>
              }
            </div>
          )}

          {activeTab === 'reviews' && (
            <ReviewSection
              productId={product.id}
              reviews={reviews}
              setReviews={setReviews}
              isAuthenticated={isAuthenticated}
              user={user}
              renderStars={renderStars}
            />
          )}
        </div>
      </div>
    </Layout>
  );
};

/* ─── Component đánh giá tách riêng ─────────────────────────────────────── */
const ReviewSection = ({ productId, reviews, setReviews, isAuthenticated, user, renderStars }) => {
  const [form, setForm] = useState({ rating: 5, comment: '' });
  const [reviewImages, setReviewImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'customer') return;
    // Lấy các đơn hàng đã giao để chọn khi đánh giá
    import('../../../services/orderService').then(m => {
      m.default.getOrders().then(res => {
        if (res.success) {
          const delivered = res.data.filter(o =>
            o.status === 'delivered' && o.items?.some(i => i.productId === productId)
          );
          setEligibleOrders(delivered);
          if (delivered.length > 0) setSelectedOrderId(delivered[0].id);
        }
      });
    });
  }, [isAuthenticated, user, productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrderId) { toast.error('Vui lòng chọn đơn hàng'); return; }
    setSubmitting(true);
    try {
      const images = reviewImages.map(img => img.url);
      const rev = await reviewService.createReview({ productId, orderId: selectedOrderId, ...form, images });
      if (rev.success) {
        toast.success('Đã gửi đánh giá!');
        setReviews(prev => [rev.data, ...prev]);
        setForm({ rating: 5, comment: '' });
        setReviewImages([]);
      }
    } catch (err) { toast.error(err.message || 'Không thể gửi đánh giá'); }
    finally { setSubmitting(false); }
  };

  return (
    <div>
      {isAuthenticated && user?.role === 'customer' && eligibleOrders.length > 0 && (
        <div style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '2rem' }}>
          <h4 style={{ marginBottom: '1rem', fontWeight: 700 }}>Viết đánh giá của bạn</h4>
          <form onSubmit={handleSubmit}>
            {eligibleOrders.length > 1 && (
              <div className="form-group">
                <label>Chọn đơn hàng</label>
                <select className="form-control" value={selectedOrderId} onChange={e => setSelectedOrderId(e.target.value)}>
                  {eligibleOrders.map(o => <option key={o.id} value={o.id}>#{o.orderCode}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label>Đánh giá</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[1,2,3,4,5].map(star => (
                  <button key={star} type="button" onClick={() => setForm(f => ({ ...f, rating: star }))}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: star <= form.rating ? '#f59e0b' : '#d1d5db' }}>
                    ★
                  </button>
                ))}
                <span style={{ alignSelf: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {['', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Rất tốt'][form.rating]}
                </span>
              </div>
            </div>
            <div className="form-group">
              <label>Nhận xét</label>
              <textarea className="form-control" rows="3" value={form.comment}
                onChange={e => setForm(f => ({ ...f, comment: e.target.value }))}
                placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm..."></textarea>
            </div>
            <div className="form-group">
              <label>Ảnh đính kèm <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.85rem' }}>(Tối đa 5 ảnh)</span></label>
              <ImageUploader
                images={reviewImages}
                onChange={setReviewImages}
                maxImages={5}
                hint={false}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang gửi...</> : 'Gửi đánh giá'}
            </button>
          </form>
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="no-data-msg" style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', padding: '3rem' }}>
          <i className="fa-regular fa-star"></i>
          <p>Chưa có đánh giá nào cho sản phẩm này.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {reviews.map(r => (
            <div key={r.id} style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                  {r.customer?.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.customer?.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div>{renderStars(r.rating)}</div>
                    {r.isVerifiedPurchase && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                        <i className="fa-solid fa-circle-check"></i> Đã mua hàng
                      </span>
                    )}
                  </div>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(r.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
              {r.comment && <p style={{ color: 'var(--text-main)', lineHeight: 1.7, margin: 0 }}>{r.comment}</p>}
              {(() => {
                const imgs = Array.isArray(r.images)
                  ? r.images
                  : (typeof r.images === 'string' ? (() => { try { return JSON.parse(r.images); } catch { return []; } })() : []);
                return imgs.length > 0 ? (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                    {imgs.map((img, idx) => (
                      <a key={idx} href={img} target="_blank" rel="noreferrer">
                        <img
                          src={img}
                          alt={`Ảnh review ${idx + 1}`}
                          style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-color)', cursor: 'zoom-in' }}
                        />
                      </a>
                    ))}
                  </div>
                ) : null;
              })()}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;
