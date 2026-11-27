import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Notification, OrderStatus } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { INITIAL_NOTIFICATIONS } from '../data/mockData';

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  notifyOrderStatusUpdate: (orderId: string, status: OrderStatus | string, note?: string) => void;
  isNotificationPanelOpen: boolean;
  setIsNotificationPanelOpen: (open: boolean) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Helper to deduce toast style & title from order status keywords
function getToastConfigForStatus(statusOrText: string): {
  type: 'success' | 'info' | 'warning' | 'error';
  defaultTitle: string;
} {
  const s = statusOrText.toLowerCase();
  if (s.includes('delivered') || s.includes('doorstep')) {
    return { type: 'success', defaultTitle: 'Package Delivered! 🎉' };
  }
  if (s.includes('out_for_delivery') || s.includes('out for delivery')) {
    return { type: 'info', defaultTitle: 'Out for Delivery 🛵' };
  }
  if (s.includes('shipped') || s.includes('in transit') || s.includes('dispatched') || s.includes('bluedart')) {
    return { type: 'info', defaultTitle: 'Order Shipped & In Transit 🚚' };
  }
  if (s.includes('packed') || s.includes('hub')) {
    return { type: 'info', defaultTitle: 'Order Packed at Hub 📦' };
  }
  if (s.includes('confirmed') || s.includes('placed')) {
    return { type: 'success', defaultTitle: 'Order Confirmed! ✅' };
  }
  if (s.includes('cancel') || s.includes('refund') || s.includes('returned')) {
    return { type: 'warning', defaultTitle: 'Order Cancelled ⚠️' };
  }
  return { type: 'info', defaultTitle: 'Order Status Update 📋' };
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);

  // Track notification IDs that have already been toasted
  const seenNotificationIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadRef = useRef<boolean>(true);

  // Reset seen notifications tracking when user or role changes
  useEffect(() => {
    isInitialLoadRef.current = true;
    seenNotificationIdsRef.current = new Set();
  }, [user?.id, role]);

  const refreshNotifications = useCallback(async () => {
    try {
      const recipientId = role === 'admin' ? 'admin' : user?.id;
      const data = await api.getNotifications(recipientId);

      if (data && Array.isArray(data)) {
        // If this is the initial fetch on mount/role switch, populate seen set without toasting
        if (isInitialLoadRef.current) {
          data.forEach((n) => seenNotificationIdsRef.current.add(n.id));
          isInitialLoadRef.current = false;
        } else {
          // Detect brand new notifications not yet toasted
          const newNotifications = data.filter((n) => !seenNotificationIdsRef.current.has(n.id));

          newNotifications.forEach((n) => {
            seenNotificationIdsRef.current.add(n.id);

            // Trigger toast alert for order status updates and shipping progress
            if (n.type === 'order' || /order|shipped|delivery|dispatch|packed|transit/i.test(n.title + ' ' + n.message)) {
              const { type, defaultTitle } = getToastConfigForStatus(n.title + ' ' + n.message);
              showToast(n.message, type, n.title || defaultTitle);
            } else {
              showToast(n.message, 'info', n.title);
            }
          });
        }

        setNotifications(data);
      }
    } catch (e) {
      console.warn('Notification fetch fallback:', e);
    }
  }, [user?.id, role, showToast]);

  // Initial fetch
  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  // Background polling every 7 seconds to catch real-time shipping/status updates
  useEffect(() => {
    const timer = setInterval(() => {
      refreshNotifications();
    }, 7000);

    return () => clearInterval(timer);
  }, [refreshNotifications]);

  const notifyOrderStatusUpdate = useCallback(
    (orderId: string, status: OrderStatus | string, note?: string) => {
      const { type, defaultTitle } = getToastConfigForStatus(status);
      const title = `Order #${orderId}: ${defaultTitle}`;
      const message = note || `Status updated to ${status.toString().toUpperCase().replace(/_/g, ' ')}`;

      showToast(message, type, title);

      // Immediately pull fresh state from database
      setTimeout(() => {
        refreshNotifications();
      }, 300);
    },
    [showToast, refreshNotifications]
  );

  const markAsRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
    } catch {}
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = async () => {
    try {
      const recipientId = role === 'admin' ? 'admin' : user?.id;
      await api.markNotificationRead(undefined, recipientId);
    } catch {}
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Filter notifications relevant to current persona
  const relevantNotifications = notifications.filter((n) => {
    if (role === 'admin') return n.recipientId === 'admin' || n.recipientId === 'all';
    if (role === 'seller') return n.recipientId === user?.id || n.recipientId === 'seller_audiohub' || n.recipientId === 'all';
    return n.recipientId === user?.id || n.recipientId === 'buyer_rahul' || n.recipientId === 'all';
  });

  const unreadCount = relevantNotifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications: relevantNotifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
        notifyOrderStatusUpdate,
        isNotificationPanelOpen,
        setIsNotificationPanelOpen,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
