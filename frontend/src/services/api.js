import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: tự động gắn token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: tự động refresh token khi hết hạn
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const original = error.config;
    const refreshToken = localStorage.getItem('refreshToken');

    // Chỉ thử refresh khi: lỗi 401, chưa retry, và đang CÓ refreshToken (tức đã đăng nhập)
    if (error.response?.status === 401 && !original._retry && refreshToken) {
      original._retry = true;
      try {
        const res = await axios.post(`${API_URL}/auth/refresh-token`, { refreshToken });
        const { accessToken } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch {
        // Refresh thất bại → xóa token, redirect nhẹ nhàng (không reload toàn trang)
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.replace('/?auth=login');
      }
    }

    // Các lỗi khác (bao gồm đăng nhập sai mật khẩu) → chỉ reject, không redirect
    return Promise.reject(error.response?.data || error);
  }
);

export default api;
