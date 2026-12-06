import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import authService from '../../../services/authService';
import { toast } from 'react-toastify';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword(token, password);
      if (res.success) {
        setSuccess(true);
        toast.success('Đặt lại mật khẩu thành công!');
      }
    } catch (err) {
      setError(err.message || 'Token không hợp lệ hoặc đã hết hạn');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reset-password-page">
      <div className="reset-password-card">
        {/* Brand */}
        <div className="reset-brand">
          <i className="fa-solid fa-cart-shopping"></i> ShopVN
        </div>

        {success ? (
          <div className="reset-success-container">
            <div className="reset-success-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <h2>Đặt lại mật khẩu thành công!</h2>
            <p>Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.</p>
            <button
              className="btn btn-primary reset-submit-btn"
              onClick={() => navigate('/?auth=login')}
            >
              <i className="fa-solid fa-right-to-bracket"></i> Đăng nhập ngay
            </button>
          </div>
        ) : (
          <>
            <div className="reset-icon-wrapper">
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <h2 className="reset-title">Đặt lại mật khẩu</h2>
            <p className="reset-subtitle">Nhập mật khẩu mới cho tài khoản của bạn</p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Mật khẩu mới</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-lock"></i>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)"
                    required
                    minLength={6}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPwd(!showPwd)}
                    tabIndex={-1}
                  >
                    <i className={`fa-solid ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Xác nhận mật khẩu mới</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-lock"></i>
                  <input
                    type={showConfirmPwd ? 'text' : 'password'}
                    className="form-control"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                    tabIndex={-1}
                  >
                    <i className={`fa-solid ${showConfirmPwd ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              {error && <div className="error-box">{error}</div>}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary reset-submit-btn"
              >
                {loading ? (
                  <><i className="fa-solid fa-spinner fa-spin"></i> Đang xử lý...</>
                ) : (
                  <><i className="fa-solid fa-check"></i> Đặt lại mật khẩu</>
                )}
              </button>
            </form>

            <p className="reset-footer-text">
              <button
                className="auth-link-btn"
                onClick={() => navigate('/?auth=login')}
                type="button"
              >
                <i className="fa-solid fa-arrow-left"></i> Quay lại đăng nhập
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
