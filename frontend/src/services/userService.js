import api from './api';

const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/change-password', data),
  getShopInfo: (id) => api.get(`/users/${id}/shop-info`),
};

export default userService;
