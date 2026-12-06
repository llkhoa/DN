import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Layout from '../../layout/Layout';
import { useCart } from '../../../contexts/CartContext';
import orderService from '../../../services/orderService';
import promotionService from '../../../services/promotionService';
import { toast } from 'react-toastify';

const CartPage = () => {
  const { cart, loading, removeFromCart, updateQuantity, clearCart } = useCart();
  const navigate = useNavigate();

  // State thông tin nhận hàng
  const [shippingAddress, setShippingAddress] = useState({
    name: '',
    phone: '',
    address: '',
    ward: '',
    district: '',
    province: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [quote, setQuote] = useState(null);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const computeLocalQuote = useCallback(() => {
    const items = cart?.items || [];
    if (items.length === 0) {
      return { sellerCount: 0, subtotal: 0, shippingFee: 0, discountAmount: 0, finalAmount: 0 };
    }
    const sellerTotals = {};
    let subtotal = 0;
    for (const item of items) {
      const price = Number(item.Product?.salePrice || item.Product?.price || 0);
      const sellerId = item.Product?.sellerId || 'default';
      const line = price * item.quantity;
      sellerTotals[sellerId] = (sellerTotals[sellerId] || 0) + line;
      subtotal += line;
    }
    const sellerCount = Object.keys(sellerTotals).length;
    const shippingFee = Object.values(sellerTotals).reduce((sum, st) => sum + (st < 500000 ? 30000 : 0), 0);
    return {
      sellerCount,
      subtotal,
      shippingFee,
      discountAmount: discount,
      finalAmount: Math.max(0, subtotal + shippingFee - discount),
    };
  }, [cart?.items, discount]);

  const fetchQuote = useCallback(async (promoCode) => {
    if (!cart?.items || cart.items.length === 0) {
      setQuote(null);
      return;
    }
    try {
      const res = await orderService.getQuote(promoCode || null);
      if (res.success && res.data?.summary) {
        setQuote(res.data.summary);
        setDiscount(res.data.summary.discountAmount || 0);
      }
    } catch {
      // Fallback to local calculation if quote fails
    }
  }, [cart?.items]);

  useEffect(() => {
    fetchQuote(appliedVoucher?.code || null);
  }, [fetchQuote, appliedVoucher?.code]);

  const localSummary = computeLocalQuote();
  const summary = quote || localSummary;
  const subtotal = summary.subtotal;
  const shippingFee = summary.shippingFee;
  const sellerCount = summary.sellerCount;
  const total = summary.finalAmount;

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) { toast.error('Vui lòng nhập mã giảm giá'); return; }
    setVoucherLoading(true);
    try {
      const res = await promotionService.validateCode(voucherCode.trim(), subtotal);
      if (res.success) {
        setDiscount(res.data.discountAmount);
        setAppliedVoucher(res.data);
        toast.success(res.message);
      }
    } catch (err) { toast.error(err.message || 'Mã giảm giá không hợp lệ'); }
    finally { setVoucherLoading(false); }
  };

  const handleRemoveVoucher = () => {
    setDiscount(0); setAppliedVoucher(null); setVoucherCode('');
    toast.info('Đã bỏ mã giảm giá');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShippingAddress({
      ...shippingAddress,
      [name]: value
    });
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!cart?.items || cart.items.length === 0) {
      toast.error('Giỏ hàng trống');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        shippingAddress,
        paymentMethod,
        note,
        promotionCode: appliedVoucher?.code || null,
        expectedTotal: total,
      };
      const res = await orderService.createOrder(payload);
      if (res.success) {
        toast.success('Đặt hàng thành công!');
        clearCart();
        navigate('/orders');
      }
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.data?.summary) {
        setQuote(err.response.data.data.summary);
        toast.warning(err.response.data.message || 'Giá đã thay đổi, vui lòng kiểm tra lại tổng tiền mới');
      } else {
        toast.error(err.message || 'Đặt hàng thất bại');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="container" style={{ paddingBottom: '4rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '2rem 0 1rem 0' }}>Giỏ hàng & Thanh toán</h2>

        {loading ? (
          <div className="flex-center" style={{ minHeight: '300px' }}>
            <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ color: 'var(--primary)' }}></i>
          </div>
        ) : !cart?.items || cart.items.length === 0 ? (
          <div className="no-data-msg" style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', padding: '4rem 2rem' }}>
            <i className="fa-solid fa-cart-flat-bed-suitcases"></i>
            <h3 style={{ margin: '1rem 0' }}>Giỏ hàng của bạn đang trống</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Hãy chọn cho mình các sản phẩm chất lượng nhé!</p>
            <Link to="/products" className="btn btn-primary">Mua sắm ngay</Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Cột trái: Danh sách sản phẩm & Thông tin giao hàng */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              
              {/* Bảng giỏ hàng */}
              <div className="cart-table-card">
                <table className="cart-table">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>Giá</th>
                      <th>Số lượng</th>
                      <th>Tổng cộng</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.items.map((item) => {
                      const activePrice = item.Product?.salePrice || item.Product?.price || 0;
                      const productImg = item.Product?.images && item.Product.images.length > 0
                        ? item.Product.images[0]
                        : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop';
                      
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="cart-product">
                              <img src={productImg} alt={item.Product?.name} className="cart-product-img" />
                              <div className="cart-product-info">
                                <h5>
                                  <Link to={`/products/${item.Product?.slug}`} style={{ color: 'var(--text-main)' }}>
                                    {item.Product?.name}
                                  </Link>
                                </h5>
                                <p>Số lượng còn lại: {item.Product?.stock}</p>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="cart-price">{formatPrice(activePrice)}</span>
                          </td>
                          <td>
                            <div className="quantity-input" style={{ height: '36px' }}>
                              <button 
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                              >
                                -
                              </button>
                              <input type="text" value={item.quantity} readOnly />
                              <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
                            </div>
                          </td>
                          <td>
                            <span className="cart-price" style={{ color: 'var(--primary)' }}>
                              {formatPrice(activePrice * item.quantity)}
                            </span>
                          </td>
                          <td>
                            <button className="cart-remove-btn" onClick={() => removeFromCart(item.id)}>
                              <i className="fa-regular fa-trash-can"></i>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Thông tin giao hàng */}
              <div className="cart-table-card">
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  Thông tin nhận hàng
                </h3>
                <form id="checkoutForm" onSubmit={handleCheckout}>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Họ và tên người nhận</label>
                      <input 
                        type="text" 
                        name="name"
                        className="form-control"
                        value={shippingAddress.name}
                        onChange={handleInputChange}
                        placeholder="Nguyễn Văn A" 
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label>Số điện thoại</label>
                      <input 
                        type="tel" 
                        name="phone"
                        className="form-control"
                        value={shippingAddress.phone}
                        onChange={handleInputChange}
                        placeholder="0912345678" 
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Địa chỉ số nhà, đường</label>
                    <input 
                      type="text" 
                      name="address"
                      className="form-control"
                      value={shippingAddress.address}
                      onChange={handleInputChange}
                      placeholder="Số 123, đường 3/2" 
                      required 
                    />
                  </div>

                  <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Phường/Xã</label>
                      <input 
                        type="text" 
                        name="ward"
                        className="form-control"
                        value={shippingAddress.ward}
                        onChange={handleInputChange}
                        placeholder="Phường/Xã" 
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label>Quận/Huyện</label>
                      <input 
                        type="text" 
                        name="district"
                        className="form-control"
                        value={shippingAddress.district}
                        onChange={handleInputChange}
                        placeholder="Quận/Huyện" 
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label>Tỉnh/Thành phố</label>
                      <input 
                        type="text" 
                        name="province"
                        className="form-control"
                        value={shippingAddress.province}
                        onChange={handleInputChange}
                        placeholder="Tỉnh/Thành Phố" 
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Ghi chú đơn hàng (Không bắt buộc)</label>
                    <textarea 
                      className="form-control" 
                      rows="3" 
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Giao ngoài giờ hành chính, gọi trước khi giao..."
                    ></textarea>
                  </div>
                </form>
              </div>

            </div>

            {/* Cột phải: Thanh toán và Tóm tắt hoá đơn */}
            <aside className="checkout-card">
              <h3>Tóm tắt đơn hàng</h3>
              
              <div className="summary-row">
                <span>Tạm tính</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              
              <div className="summary-row">
                <span>Phí vận chuyển</span>
                <span>{shippingFee === 0 ? 'Miễn phí' : formatPrice(shippingFee)}</span>
              </div>

              {/* Mã giảm giá */}
              {!appliedVoucher ? (
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nhập mã giảm giá..."
                      value={voucherCode}
                      onChange={e => setVoucherCode(e.target.value.toUpperCase())}
                      style={{ flex: 1, height: '36px' }}
                    />
                    <button
                      onClick={handleApplyVoucher}
                      disabled={voucherLoading}
                      className="btn btn-outline"
                      style={{ padding: '0 0.75rem', height: '36px', whiteSpace: 'nowrap', fontSize: '0.85rem' }}
                    >
                      {voucherLoading ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Áp dụng'}
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ background: '#dcfce7', border: '1px solid #86efac', borderRadius: '8px', padding: '0.6rem 0.875rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: '#166534' }}>
                    <i className="fa-solid fa-tag"></i> <strong>{appliedVoucher.code}</strong> — Giảm {formatPrice(discount)}
                  </span>
                  <button onClick={handleRemoveVoucher} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#991b1b', fontSize: '0.8rem' }}>
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              )}

              {discount > 0 && (
                <div className="summary-row" style={{ color: 'var(--success)' }}>
                  <span>Giảm giá</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}

              {sellerCount > 0 && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  {sellerCount} cửa hàng · {sellerCount} đơn hàng
                </div>
              )}

              <div className="summary-row total">
                <span>Tổng cộng</span>
                <span>{formatPrice(total)}</span>
              </div>

              <div className="payment-methods">
                <h4>Phương thức thanh toán</h4>
                <div 
                  className={`payment-option ${paymentMethod === 'cod' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('cod')}
                >
                  <input 
                    type="radio" 
                    name="payment" 
                    checked={paymentMethod === 'cod'} 
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Thanh toán khi nhận hàng (COD)</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Giao hàng thu tiền mặt</span>
                  </div>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem', lineHeight: 1.4 }}>
                  Thu tiền khi giao hàng thành công. Phí vận chuyển tính riêng từng cửa hàng: 30.000đ, miễn phí từ 500.000đ.
                </p>
              </div>

              <button 
                type="submit" 
                form="checkoutForm"
                disabled={submitting} 
                className="btn btn-secondary" 
                style={{ width: '100%', height: '48px', fontSize: '1rem', marginTop: '1rem' }}
              >
                {submitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Đang xử lý...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-check"></i> Xác nhận Đặt hàng
                  </>
                )}
              </button>
            </aside>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default CartPage;
