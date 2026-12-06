import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../layout/Layout';
import userService from '../../../services/userService';
import orderService from '../../../services/orderService';
import { useAuth } from '../../../contexts/AuthContext';
import { toast } from 'react-toastify';
import ImageUploader from '../../common/ImageUploader';

const ProfilePage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  // avatarImages lưu dạng [{url, publicId}] để dùng ImageUploader (tối đa 1 ảnh)
  const [profile, setProfile] = useState({ name: '', phone: '', avatar: '' });
  const [avatarImages, setAvatarImages] = useState([]);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name || '', phone: user.phone || '', avatar: user.avatar || '' });
      // Chuyển URL avatar hiện tại sang định dạng [{url, publicId}] cho ImageUploader
      setAvatarImages(user.avatar ? [{ url: user.avatar, publicId: null }] : []);
    }
  }, [user]);

  useEffect(() => {
    if (activeTab !== 'orders') return;
    setLoading(true);
    orderService.getOrders()
      .then(res => { if (res.success) setOrders(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeTab]);

  const handleSaveProfile = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      // Lấy URL từ ảnh đầu tiên trong mảng avatarImages (nếu có)
      const avatarUrl = avatarImages.length > 0 ? avatarImages[0].url : '';
      const res = await userService.updateProfile({ ...profile, avatar: avatarUrl });
      if (res.success) toast.success('Cập nhật thông tin thành công!');
    } catch (err) { toast.error(err.message || 'Cập nhật thất bại'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) { toast.error('Mật khẩu xác nhận không khớp'); return; }
    if (pwForm.newPassword.length < 6) { toast.error('Mật khẩu mới phải có ít nhất 6 ký tự'); return; }
    setSaving(true);
    try {
      const res = await userService.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      if (res.success) { toast.success('Đổi mật khẩu thành công!'); setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); }
    } catch (err) { toast.error(err.message || 'Đổi mật khẩu thất bại'); }
    finally { setSaving(false); }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    try {
      const res = await orderService.cancelOrder(orderId);
      if (res.success) {
        toast.success('Đã hủy đơn hàng');
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
      }
    } catch (err) { toast.error(err.message || 'Không thể hủy đơn hàng'); }
  };

  const formatPrice = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

  const STATUS = {
    pending:    { bg: '#fef9c3', color: '#854d0e', label: 'Chờ xác nhận' },
    confirmed:  { bg: '#dbeafe', color: '#1e40af', label: 'Đã xác nhận' },
    processing: { bg: '#e0e7ff', color: '#3730a3', label: 'Đang xử lý' },
    shipped:    { bg: '#dbeafe', color: '#075985', label: 'Đang giao' },
    delivered:  { bg: '#dcfce7', color: '#166534', label: 'Đã giao' },
    cancelled:  { bg: '#fee2e2', color: '#991b1b', label: 'Đã hủy' },
  };

  const tabs = [
    { key: 'profile', icon: 'fa-user', label: 'Thông tin cá nhân' },
    { key: 'password', icon: 'fa-key', label: 'Đổi mật khẩu' },
    { key: 'orders', icon: 'fa-clipboard-list', label: 'Đơn hàng của tôi' },
  ];

  return (
    <Layout>
      <div className="container" style={{ paddingBottom: '4rem', paddingTop: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '2rem', alignItems: 'start' }}>
          <aside>
            <div style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', textAlign: 'center', marginBottom: '1rem' }}>
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt="Avatar"
                  style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover', margin: '0 auto 0.75rem', display: 'block' }}
                />
              ) : (
                <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '1.5rem', margin: '0 auto 0.75rem' }}>
                  {user?.name?.[0]?.toUpperCase() || '?'}
                </div>
              )}
              <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{user?.name}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{user?.email}</div>
            </div>
            <div style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              {tabs.map(tab => (
                <div key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1.25rem', cursor: 'pointer',
                  fontWeight: activeTab === tab.key ? 600 : 400, color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-main)',
                  background: activeTab === tab.key ? 'rgba(228,0,43,0.05)' : 'transparent',
                  borderLeft: activeTab === tab.key ? '3px solid var(--primary)' : '3px solid transparent', fontSize: '0.9rem',
                }}>
                  <i className={`fa-solid ${tab.icon}`} style={{ width: '18px', textAlign: 'center' }}></i>{tab.label}
                </div>
              ))}
            </div>
          </aside>

          <main>
            {activeTab === 'profile' && (
              <div style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '2rem' }}>
                <h3 style={{ fontWeight: 800, marginBottom: '1.5rem' }}>Thông tin cá nhân</h3>
                <form onSubmit={handleSaveProfile}>
                  <div className="form-group"><label>Họ và tên</label>
                    <input type="text" className="form-control" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div className="form-group"><label>Email <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>(Không thể thay đổi)</span></label>
                    <input type="email" className="form-control" value={user?.email || ''} disabled style={{ background: '#f8fafc' }} />
                  </div>
                  <div className="form-group"><label>Số điện thoại</label>
                    <input type="tel" className="form-control" value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="0912345678" />
                  </div>
                  <div className="form-group">
                    <label>Ảnh đại diện</label>
                    <ImageUploader
                      images={avatarImages}
                      onChange={(imgs) => {
                        // Chỉ giữ ảnh mới nhất (1 ảnh duy nhất)
                        const latest = imgs.length > 1 ? [imgs[imgs.length - 1]] : imgs;
                        setAvatarImages(latest);
                      }}
                      maxImages={1}
                      hint={false}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang lưu...</> : 'Lưu thay đổi'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'password' && (
              <div style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '2rem' }}>
                <h3 style={{ fontWeight: 800, marginBottom: '1.5rem' }}>Đổi mật khẩu</h3>
                <form onSubmit={handleChangePassword} style={{ maxWidth: '480px' }}>
                  <div className="form-group"><label>Mật khẩu hiện tại</label>
                    <input type="password" className="form-control" value={pwForm.currentPassword} onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} required />
                  </div>
                  <div className="form-group"><label>Mật khẩu mới</label>
                    <input type="password" className="form-control" value={pwForm.newPassword} onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="Ít nhất 6 ký tự" required />
                  </div>
                  <div className="form-group"><label>Xác nhận mật khẩu mới</label>
                    <input type="password" className="form-control" value={pwForm.confirmPassword} onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))} required />
                    {pwForm.confirmPassword && pwForm.newPassword !== pwForm.confirmPassword && (
                      <span style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>Mật khẩu không khớp</span>
                    )}
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <><i className="fa-solid fa-spinner fa-spin"></i> Đang lưu...</> : 'Đổi mật khẩu'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'orders' && (
              loading ? (
                <div className="flex-center" style={{ minHeight: '200px' }}>
                  <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ color: 'var(--primary)' }}></i>
                </div>
              ) : orders.length === 0 ? (
                <div className="no-data-msg" style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', padding: '4rem' }}>
                  <i className="fa-solid fa-clipboard-list"></i>
                  <p>Bạn chưa có đơn hàng nào.</p>
                  <Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>Mua sắm ngay</Link>
                </div>
              ) : orders.map(order => {
                const s = STATUS[order.status] || { bg: '#f1f5f9', color: '#64748b', label: order.status };
                return (
                  <div key={order.id} style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', marginBottom: '1rem', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1.25rem', borderBottom: '1px solid var(--border-color)', background: '#f8fafc' }}>
                      <span style={{ fontSize: '0.9rem' }}>
                        <strong>#{order.orderCode}</strong>
                        <span style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>{new Date(order.createdAt).toLocaleDateString('vi-VN')}</span>
                      </span>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, padding: '3px 10px', borderRadius: '999px', background: s.bg, color: s.color }}>{s.label}</span>
                        {order.status === 'pending' && (
                          <button onClick={() => handleCancelOrder(order.id)} className="btn btn-outline"
                            style={{ padding: '0.2rem 0.6rem', fontSize: '0.78rem', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.3)' }}>Hủy</button>
                        )}
                      </div>
                    </div>
                    <div style={{ padding: '1rem 1.25rem' }}>
                      {order.items?.slice(0, 2).map(item => (
                        <div key={item.id} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <img src={item.productImage || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200'} alt={item.productName}
                            style={{ width: '48px', height: '48px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{item.productName}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>x{item.quantity}</div>
                          </div>
                          <div style={{ fontWeight: 600, color: 'var(--primary)' }}>{formatPrice(item.price * item.quantity)}</div>
                        </div>
                      ))}
                      {order.items?.length > 2 && <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>+ {order.items.length - 2} sản phẩm khác</div>}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                        <span>Tổng: <strong style={{ color: 'var(--primary)', fontSize: '1rem', marginLeft: '0.5rem' }}>{formatPrice(order.finalAmount)}</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </main>
        </div>
      </div>
    </Layout>
  );
};

export default ProfilePage;
