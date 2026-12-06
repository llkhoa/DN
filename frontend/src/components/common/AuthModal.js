import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import authService from '../../services/authService';
import { toast } from 'react-toastify';

const AuthModal = ({ isOpen, onClose, defaultTab = 'login' }) => {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();

  // Google OAuth credential callback
  const handleCredentialResponse = useCallback(async (response) => {
    try {
      setLoginLoading(true);
      const user = await googleLogin(response.credential);
      onClose();
      navigate(user.redirectUrl || '/');
      toast.success('Đăng nhập bằng Google thành công!');
    } catch (err) {
      toast.error(err.message || 'Đăng nhập bằng Google thất bại');
    } finally {
      setLoginLoading(false);
    }
  }, [googleLogin, onClose, navigate]);

  // Login form state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Register form state
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'customer',
  });
  const [registerError, setRegisterError] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegConfirmPwd, setShowRegConfirmPwd] = useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // Sync tab when prop changes
  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  // Reset errors on tab switch
  useEffect(() => {
    setLoginError('');
    setRegisterError('');
    setForgotError('');
    setForgotSuccess(false);
  }, [activeTab]);

  // Close on Escape key
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  useEffect(() => {
    if (isOpen && activeTab !== 'forgot-password') {
      const initGoogle = () => {
        if (window.google) {
          window.google.accounts.id.initialize({
            client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID || '1027110996160-c3dpl8f58oeb119q8ld49j0n292vblc3.apps.googleusercontent.com',
            callback: handleCredentialResponse,
          });

          const btnId = activeTab === 'login' ? 'google-login-btn' : 'google-register-btn';
          const element = document.getElementById(btnId);
          if (element) {
            window.google.accounts.id.renderButton(element, {
              theme: 'outline',
              size: 'large',
              width: element.offsetWidth || 396,
            });
          }
        }
      };

      if (window.google) {
        const timer = setTimeout(initGoogle, 100);
        return () => clearTimeout(timer);
      } else {
        const interval = setInterval(() => {
          if (window.google) {
            initGoogle();
            clearInterval(interval);
          }
        }, 200);
        return () => clearInterval(interval);
      }
    }
  }, [isOpen, activeTab, handleCredentialResponse]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const user = await login(loginForm.email, loginForm.password);
      onClose();
      navigate(user.redirectUrl || '/');
    } catch (err) {
      setLoginError(err.message || 'Đăng nhập thất bại');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegisterError('');

    if (registerForm.password !== registerForm.confirmPassword) {
      setRegisterError('Mật khẩu xác nhận không khớp');
      return;
    }

    setRegisterLoading(true);
    try {
      const payload = {
        name: registerForm.name,
        email: registerForm.email,
        password: registerForm.password,
        role: registerForm.role,
      };
      const res = await authService.register(payload);
      if (res.success) {
        toast.success('Đăng ký thành công! Vui lòng đăng nhập.');
        setRegisterForm({ name: '', email: '', password: '', confirmPassword: '', role: 'customer' });
        setActiveTab('login');
      }
    } catch (err) {
      setRegisterError(err.message || 'Đăng ký thất bại');
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess(false);
    setForgotLoading(true);
    try {
      const res = await authService.forgotPassword(forgotEmail);
      if (res.success) {
        setForgotSuccess(true);
      }
    } catch (err) {
      setForgotError(err.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button className="auth-modal-close" onClick={onClose} aria-label="Đóng">
          <i className="fa-solid fa-xmark"></i>
        </button>

        {/* Brand */}
        <div className="auth-modal-brand">
          <i className="fa-solid fa-cart-shopping"></i> ShopVN
        </div>

        {/* Tabs - chỉ hiện khi không ở forgot-password */}
        {activeTab !== 'forgot-password' && (
          <div className="auth-modal-tabs">
            <button
              className={`auth-tab-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => setActiveTab('login')}
            >
              Đăng nhập
            </button>
            <button
              className={`auth-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => setActiveTab('register')}
            >
              Đăng ký
            </button>
          </div>
        )}

        {/* ─── LOGIN FORM ─── */}
        {activeTab === 'login' && (
          <div className="auth-modal-body">
            <p className="auth-modal-subtitle">Chào mừng bạn trở lại!</p>
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label>Email</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-envelope"></i>
                  <input
                    type="email"
                    className="form-control"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    placeholder="email@example.com"
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Mật khẩu</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-lock"></i>
                  <input
                    type={showLoginPwd ? 'text' : 'password'}
                    className="form-control"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowLoginPwd(!showLoginPwd)}
                    tabIndex={-1}
                  >
                    <i className={`fa-solid ${showLoginPwd ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>
              <div className="forgot-password-link-wrapper">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => setActiveTab('forgot-password')}
                >
                  Quên mật khẩu?
                </button>
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="btn btn-primary auth-modal-submit"
              >
                {loginLoading ? (
                  <><i className="fa-solid fa-spinner fa-spin"></i> Đang đăng nhập...</>
                ) : (
                  'Đăng nhập'
                )}
              </button>
              {loginError && <div className="error-box">{loginError}</div>}
            </form>

            <div className="auth-divider">
              <span>Hoặc đăng nhập bằng</span>
            </div>
            <div className="google-btn-wrapper">
              <div id="google-login-btn"></div>
            </div>

            <p className="auth-modal-footer-text">
              Chưa có tài khoản?{' '}
              <button className="auth-link-btn" onClick={() => setActiveTab('register')}>
                Đăng ký ngay
              </button>
            </p>
          </div>
        )}

        {/* ─── REGISTER FORM ─── */}
        {activeTab === 'register' && (
          <div className="auth-modal-body">
            <p className="auth-modal-subtitle">Tham gia ShopVN ngay hôm nay</p>


            <form onSubmit={handleRegisterSubmit}>
              {/* Role selector */}
              <div className="form-group">
                <label>Bạn muốn tham gia với vai trò</label>
                <div className="role-selector">
                  <div
                    className={`role-option ${registerForm.role === 'customer' ? 'active' : ''}`}
                    onClick={() => setRegisterForm({ ...registerForm, role: 'customer' })}
                  >
                    <i className="fa-solid fa-user-tie"></i> Mua sắm
                  </div>
                  <div
                    className={`role-option ${registerForm.role === 'seller' ? 'active' : ''}`}
                    onClick={() => setRegisterForm({ ...registerForm, role: 'seller' })}
                  >
                    <i className="fa-solid fa-store"></i> Bán hàng
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>Họ và tên</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-user"></i>
                  <input
                    type="text"
                    className="form-control"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-envelope"></i>
                  <input
                    type="email"
                    className="form-control"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    placeholder="email@example.com"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mật khẩu</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-lock"></i>
                  <input
                    type={showRegPwd ? 'text' : 'password'}
                    className="form-control"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowRegPwd(!showRegPwd)}
                    tabIndex={-1}
                  >
                    <i className={`fa-solid ${showRegPwd ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Xác nhận mật khẩu</label>
                <div className="input-icon-wrapper">
                  <i className="fa-solid fa-lock"></i>
                  <input
                    type={showRegConfirmPwd ? 'text' : 'password'}
                    className="form-control"
                    value={registerForm.confirmPassword}
                    onChange={(e) =>
                      setRegisterForm({ ...registerForm, confirmPassword: e.target.value })
                    }
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowRegConfirmPwd(!showRegConfirmPwd)}
                    tabIndex={-1}
                  >
                    <i className={`fa-solid ${showRegConfirmPwd ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={registerLoading}
                className="btn btn-primary auth-modal-submit"
              >
                {registerLoading ? (
                  <><i className="fa-solid fa-spinner fa-spin"></i> Đang tạo tài khoản...</>
                ) : (
                  'Đăng ký'
                )}
              </button>
              {registerError && <div className="error-box">{registerError}</div>}
            </form>

            <div className="auth-divider">
              <span>Hoặc đăng ký bằng</span>
            </div>
            <div className="google-btn-wrapper">
              <div id="google-register-btn"></div>
            </div>

            <p className="auth-modal-footer-text">
              Đã có tài khoản?{' '}
              <button className="auth-link-btn" onClick={() => setActiveTab('login')}>
                Đăng nhập
              </button>
            </p>
          </div>
        )}

        {/* ─── FORGOT PASSWORD FORM ─── */}
        {activeTab === 'forgot-password' && (
          <div className="auth-modal-body">
            <button
              className="forgot-back-btn"
              onClick={() => setActiveTab('login')}
              type="button"
            >
              <i className="fa-solid fa-arrow-left"></i> Quay lại đăng nhập
            </button>

            <div className="forgot-icon-wrapper">
              <i className="fa-solid fa-key"></i>
            </div>
            <h3 className="forgot-title">Quên mật khẩu?</h3>
            <p className="auth-modal-subtitle" style={{ textAlign: 'center' }}>
              Nhập email đã đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu cho bạn.
            </p>

            {forgotSuccess ? (
              <div className="forgot-success-box">
                <div className="forgot-success-icon">
                  <i className="fa-solid fa-circle-check"></i>
                </div>
                <h4>Đã gửi email!</h4>
                <p>
                  Nếu email <strong>{forgotEmail}</strong> tồn tại trong hệ thống,
                  bạn sẽ nhận được link đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (bao gồm thư rác).
                </p>
                <button
                  className="btn btn-primary auth-modal-submit"
                  onClick={() => {
                    setActiveTab('login');
                    setForgotEmail('');
                    setForgotSuccess(false);
                  }}
                >
                  Quay lại đăng nhập
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit}>
                <div className="form-group">
                  <label>Email</label>
                  <div className="input-icon-wrapper">
                    <i className="fa-solid fa-envelope"></i>
                    <input
                      type="email"
                      className="form-control"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="email@example.com"
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="btn btn-primary auth-modal-submit"
                >
                  {forgotLoading ? (
                    <><i className="fa-solid fa-spinner fa-spin"></i> Đang gửi...</>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane"></i> Gửi link đặt lại mật khẩu
                    </>
                  )}
                </button>
                {forgotError && <div className="error-box">{forgotError}</div>}
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthModal;

