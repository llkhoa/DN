import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { useAuth } from './AuthContext';
const NotificationContext = createContext();
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
const STATUS_ICONS = {
  confirmed: '✅',
  processing: '📦',
  shipped: '🚚',
  delivered: '🎉',
  cancelled: '❌',
  refunded: '💰',
};
export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);

  // Load từ localStorage khi có user
  useEffect(() => {
    if (user?.id) {
      const savedNotifs = localStorage.getItem(`notifications_${user.id}`);
      const savedCount = localStorage.getItem(`unreadCount_${user.id}`);
      if (savedNotifs) setNotifications(JSON.parse(savedNotifs));
      if (savedCount) setUnreadCount(parseInt(savedCount, 10));
    }
  }, [user?.id]);

  // Lưu vào localStorage mỗi khi thay đổi
  useEffect(() => {
    if (user?.id) {
      localStorage.setItem(`notifications_${user.id}`, JSON.stringify(notifications));
      localStorage.setItem(`unreadCount_${user.id}`, unreadCount.toString());
    }
  }, [notifications, unreadCount, user?.id]);
  const addNotification = useCallback((data) => {
    const newNotif = {
      id: `${data.orderId}-${Date.now()}`,
      orderId: data.orderId,
      orderCode: data.orderCode,
      status: data.status,
      message: data.message,
      updatedAt: data.updatedAt,
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev].slice(0, 50));
    setUnreadCount((prev) => prev + 1);
    // Hiển thị toast popup tức thì
    const icon = STATUS_ICONS[data.status] || '🔔';
    toast.info(
      <div>
        <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>{icon} Cập nhật đơn hàng</div>
        <div style={{ fontSize: '0.875rem' }}>{data.message}</div>
      </div>,
      {
        position: 'top-right',
        autoClose: 5000,
        icon: false,
      }
    );
  }, []);
  // Kết nối socket khi user đăng nhập
  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    if (socketRef.current?.connected) return;
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });
    socketRef.current = socket;
    socket.on('connect', () => {
      console.log('🔔 Socket kết nối thành công:', socket.id);
      socket.emit('join_room', user.id);
    });
    socket.on('order_status_updated', (data) => {
      addNotification(data);
    });
    socket.on('disconnect', () => {
      console.log('🔌 Socket ngắt kết nối');
    });
    return () => {
      socket.off('order_status_updated');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, user, addNotification]);
  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);
  const markAsRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);
  const clearAll = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);
  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllAsRead, clearAll }}>
      {children}
    </NotificationContext.Provider>
  );
};
export const useNotification = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotification phải dùng trong NotificationProvider');
  return ctx;
};
