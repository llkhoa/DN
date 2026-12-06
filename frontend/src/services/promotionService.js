import api from './api';

const promotionService = {
  validateCode: (code, orderTotal) => api.post('/promotions/validate', { code, orderTotal }),
  getAll: () => api.get('/promotions'),
  create: (data) => api.post('/promotions', data),
  update: (id, data) => api.put(`/promotions/${id}`, data),
  remove: (id) => api.delete(`/promotions/${id}`),
};

export default promotionService;
