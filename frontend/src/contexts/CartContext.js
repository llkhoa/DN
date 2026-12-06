import React, { createContext, useContext, useState, useEffect } from 'react';
import cartService from '../services/cartService';
import { useAuth } from './AuthContext';
import { toast } from 'react-toastify';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchCart = async () => {
    if (!isAuthenticated || user?.role !== 'customer') {
      setCart(null);
      return;
    }
    setLoading(true);
    try {
      const res = await cartService.getCart();
      if (res.success) {
        setCart(res.data);
      }
    } catch (err) {
      console.error('Không thể lấy giỏ hàng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [isAuthenticated, user]);

  const addToCart = async (product, quantity = 1) => {
    if (!isAuthenticated) {
      toast.warning('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng');
      return false;
    }
    if (user?.role !== 'customer') {
      toast.error('Chỉ tài khoản khách hàng mới có thể mua hàng');
      return false;
    }
    try {
      const res = await cartService.addToCart(product.id, quantity);
      if (res.success) {
        toast.success('Đã thêm sản phẩm vào giỏ hàng!');
        await fetchCart();
        return true;
      }
    } catch (err) {
      toast.error(err.message || 'Thêm vào giỏ hàng thất bại');
      return false;
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      const res = await cartService.removeFromCart(itemId);
      if (res.success) {
        toast.success('Đã xoá sản phẩm khỏi giỏ hàng');
        await fetchCart();
      }
    } catch (err) {
      toast.error(err.message || 'Xoá sản phẩm thất bại');
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity <= 0) {
      await removeFromCart(itemId);
      return;
    }
    try {
      const res = await cartService.updateQuantity(itemId, quantity);
      if (res.success) {
        await fetchCart();
      }
    } catch (err) {
      toast.error(err.message || 'Cập nhật số lượng thất bại');
    }
  };

  const clearCart = () => {
    setCart(null);
  };

  const cartCount = cart?.items?.reduce((total, item) => total + item.quantity, 0) || 0;

  return (
    <CartContext.Provider value={{
      cart,
      loading,
      cartCount,
      fetchCart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart phải được dùng trong CartProvider');
  return ctx;
};
