import api from './api';

const orderService = {
  getQuote: (promotionCode) => api.post('/orders/quote', { promotionCode }),
  createOrder: (data) => api.post('/orders', data),
  getOrders: (params) => api.get('/orders', { params }),
  getOrder: (id) => api.get(`/orders/${id}`),
  updateOrderStatus: (id, statusData) => api.put(`/orders/${id}/status`, statusData),
  cancelOrder: (id) => api.post(`/orders/${id}/cancel`),
};

export default orderService;
