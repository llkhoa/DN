import api from './api';

const sellerService = {
  getProducts: () => api.get('/seller/products'),
  getOrders: () => api.get('/seller/orders'),
  getStats: () => api.get('/seller/stats'),
  getMonthlyRevenue: () => api.get('/seller/revenue/monthly'),
  updateOrderStatus: (orderId, status) => api.put(`/seller/orders/${orderId}/status`, { status }),
};

export default sellerService;
