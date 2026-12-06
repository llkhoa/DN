import api from './api';

const adminService = {
  getStats: () => api.get('/admin/stats'),
  getPendingProducts: () => api.get('/admin/products/pending'),
  updateProductStatus: (id, status) => api.put(`/admin/products/${id}/status`, { status }),
  getUsers: () => api.get('/admin/users'),
  toggleUserActive: (id) => api.put(`/admin/users/${id}/toggle-active`),
  getOrders: (params) => api.get('/admin/orders', { params }),
  getMonthlyRevenue: () => api.get('/admin/revenue/monthly'),
  exportRevenueCsv: () => api.get('/admin/revenue/export', { responseType: 'blob' }),
};

export default adminService;
