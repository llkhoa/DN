import api from './api';

const cartService = {
  getCart: () => api.get('/cart'),
  addToCart: (productId, quantity) => api.post('/cart/items', { productId, quantity }),
  removeFromCart: (itemId) => api.delete(`/cart/items/${itemId}`),
  updateQuantity: (itemId, quantity) => api.put(`/cart/items/${itemId}`, { quantity }),
};

export default cartService;
