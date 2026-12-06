import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { NotificationProvider } from './contexts/NotificationContext';


import HomePage from './components/pages/HomePage';
import ProductListPage from './components/pages/product/ProductListPage';
import ProductDetailPage from './components/pages/product/ProductDetailPage';
import CartPage from './components/pages/cart/CartPage';
import OrderListPage from './components/pages/order/OrderListPage';
import ProfilePage from './components/pages/user/ProfilePage';
import SellerDashboard from './components/pages/seller/SellerDashboard';
import AdminDashboard from './components/pages/admin/AdminDashboard';
import ShopPage from './components/pages/shop/ShopPage';
import ResetPasswordPage from './components/pages/user/ResetPasswordPage';

const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return (
    <div className="flex-center" style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <i className="fa-solid fa-spinner fa-spin fa-3x" style={{ color: 'var(--primary)' }}></i>
    </div>
  );

  if (!isAuthenticated) return <Navigate to="/?auth=login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <CartProvider>
          <Router>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<Navigate to="/?auth=login" replace />} />
            <Route path="/register" element={<Navigate to="/?auth=register" replace />} />
            <Route path="/products" element={<ProductListPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/shop/:id" element={<ShopPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            {/* Customer routes */}
            <Route path="/cart" element={
              <ProtectedRoute roles={['customer']}>
                <CartPage />
              </ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute roles={['customer']}>
                <OrderListPage />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute roles={['customer', 'seller', 'admin']}>
                <ProfilePage />
              </ProtectedRoute>
            } />

            {/* Seller routes */}
            <Route path="/seller/*" element={
              <ProtectedRoute roles={['seller']}>
                <SellerDashboard />
              </ProtectedRoute>
            } />

            {/* Admin routes */}
            <Route path="/admin/*" element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer position="top-right" autoClose={3000} />
        </Router>
      </CartProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
export default App;
