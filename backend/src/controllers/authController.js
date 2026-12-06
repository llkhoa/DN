const crypto = require('crypto');
const { Op } = require('sequelize');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { Cart } = require('../models/Cart');
const { generateAccessToken, generateRefreshToken } = require('../utils/generateToken');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');

// Helper function to get redirect URL based on role
const getRedirectUrl = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'seller') return '/seller';
  return '/';
};

// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email đã được sử dụng' });
    }
    const allowedRoles = ['customer', 'seller'];
    const userRole = allowedRoles.includes(role) ? role : 'customer';
    const user = await User.create({ name, email, password, role: userRole });
    // Tạo giỏ hàng rỗng cho customer
    if (userRole === 'customer') {
      await Cart.create({ customerId: user.id });
    }
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    await user.update({ refreshToken });
    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công!',
      data: {
        user: {
          id: user.id, name: user.name, email: user.email,
          role: user.role, avatar: user.avatar,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (error) { next(error); }
};

// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !user.password) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
    }
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    await user.update({ refreshToken });
    res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
        accessToken,
        refreshToken,
        redirectUrl: getRedirectUrl(user.role),
      },
    });
  } catch (error) { next(error); }
};

// @desc    Đăng nhập bằng Google
// @route   POST /api/auth/google
// @access  Public
exports.googleLogin = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'ID Token không được để trống' });
    }

    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    let ticket;
    try {
      ticket = await client.verifyIdToken({
        idToken: token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch (err) {
      console.error('❌ Xác thực Google Token thất bại:', err.message);
      return res.status(400).json({ success: false, message: 'Google Token không hợp lệ hoặc đã hết hạn' });
    }

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture: avatar } = payload;

    // Tìm user theo email hoặc googleId
    let user = await User.findOne({
      where: {
        [Op.or]: [{ email }, { googleId }]
      }
    });

    if (user) {
      // Cập nhật thông tin Google nếu chưa có
      const updates = {};
      if (!user.googleId) updates.googleId = googleId;
      if (!user.avatar) updates.avatar = avatar;
      if (!user.isEmailVerified) updates.isEmailVerified = true;
      
      if (Object.keys(updates).length > 0) {
        await user.update(updates);
      }
    } else {
      // Tạo user mới
      user = await User.create({
        name,
        email,
        googleId,
        avatar,
        isEmailVerified: true,
        role: 'customer',
      });

      // Tạo giỏ hàng cho user mới
      await Cart.create({ customerId: user.id });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
    }

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    await user.update({ refreshToken });

    res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
        accessToken,
        refreshToken,
        redirectUrl: getRedirectUrl(user.role),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy thông tin user hiện tại
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.user.id, name: req.user.name, email: req.user.email,
      role: req.user.role, avatar: req.user.avatar, phone: req.user.phone,
    },
  });
};

// @desc    Refresh token
// @route   POST /api/auth/refresh-token
// @access  Public
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Không có refresh token' });
    }
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token không hợp lệ' });
    }
    const newAccessToken = generateAccessToken(user.id);
    res.json({ success: true, data: { accessToken: newAccessToken } });
  } catch (error) { next(error); }
};

// @desc    Đăng xuất
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res, next) => {
  try {
    await req.user.update({ refreshToken: null });
    res.json({ success: true, message: 'Đăng xuất thành công' });
  } catch (error) { next(error); }
};

// @desc    Quên mật khẩu – gửi link reset về email
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Trả về thành công ngay cả khi không tìm thấy user (bảo mật)
      return res.json({
        success: true,
        message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu.',
      });
    }

    // Tạo token ngẫu nhiên
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Lưu hash token & thời hạn (15 phút) vào DB
    await user.update({
      resetPasswordToken: resetTokenHash,
      resetPasswordExpire: new Date(Date.now() + 15 * 60 * 1000),
    });

    // Tạo link reset (token gốc, chưa hash)
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    const html = `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="text-align:center;margin-bottom:24px;">
          <h2 style="color:#2563eb;margin:0;">🛒 ShopVN</h2>
        </div>
        <h3 style="color:#0f172a;margin-bottom:8px;">Đặt lại mật khẩu</h3>
        <p style="color:#64748b;font-size:15px;line-height:1.6;">
          Xin chào <strong>${user.name}</strong>,<br/>
          Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.
          Nhấn vào nút bên dưới để tạo mật khẩu mới:
        </p>
        <div style="text-align:center;margin:28px 0;">
          <a href="${resetUrl}" 
             style="background:#2563eb;color:#fff;padding:14px 32px;text-decoration:none;border-radius:10px;font-weight:700;font-size:15px;display:inline-block;">
            Đặt lại mật khẩu
          </a>
        </div>
        <p style="color:#94a3b8;font-size:13px;line-height:1.5;">
          Link này sẽ hết hạn sau <strong>15 phút</strong>.<br/>
          Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
        </p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
        <p style="color:#cbd5e1;font-size:12px;text-align:center;">© ShopVN – Nền tảng mua sắm trực tuyến</p>
      </div>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: 'ShopVN – Đặt lại mật khẩu',
        html,
      });

      res.json({
        success: true,
        message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu.',
      });
    } catch (emailError) {
      console.error('❌ Gửi email thất bại:', emailError.message);
      console.log('🔗 Link đặt lại mật khẩu (để test/development):', resetUrl);

      // Nếu đang ở dev mode, giả lập thành công để tiếp tục test giao diện đặt lại mật khẩu
      if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
        return res.json({
          success: true,
          message: '[DEV MODE] Đã tạo link khôi phục. Vui lòng kiểm tra LOG của terminal backend để lấy link!',
        });
      }
      return res.status(500).json({
        success: false,
        message: 'Không thể gửi email đặt lại mật khẩu. Vui lòng liên hệ quản trị viên.',
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Đặt lại mật khẩu bằng token
// @route   POST /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 6 ký tự',
      });
    }

    // Hash token từ URL để so sánh với DB
    const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      where: {
        resetPasswordToken: resetTokenHash,
        resetPasswordExpire: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu đặt lại mật khẩu mới.',
      });
    }

    // Cập nhật mật khẩu mới & xóa token
    await user.update({
      password,
      resetPasswordToken: null,
      resetPasswordExpire: null,
    });

    res.json({
      success: true,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.',
    });
  } catch (error) {
    next(error);
  }
};
