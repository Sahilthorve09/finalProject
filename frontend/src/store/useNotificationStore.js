import { create } from 'zustand';
import { API_ENDPOINTS, api } from '../utils/api';

export const useNotificationStore = create((set, get) => ({
  // State
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,

  // Actions
  fetchNotifications: async () => {
    set({ loading: true, error: null });
    try {
      const data = await api.get(API_ENDPOINTS.NOTIFICATIONS.BASE);
      set({ 
        notifications: data.notifications || data.data || [], 
        loading: false 
      });
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  fetchUnreadCount: async () => {
    try {
      const data = await api.get(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
      set({ unreadCount: data.count || 0 });
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  },

  markAsRead: async (notificationId) => {
    try {
      await api.put(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId));
      
      // Update local state
      const { notifications, unreadCount } = get();
      const updatedNotifications = notifications.map(notification =>
        notification.id === notificationId
          ? { ...notification, isRead: true }
          : notification
      );
      
      const wasUnread = notifications.find(n => n.id === notificationId && !n.isRead);
      const newUnreadCount = wasUnread ? Math.max(0, unreadCount - 1) : unreadCount;
      
      set({ 
        notifications: updatedNotifications,
        unreadCount: newUnreadCount
      });
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  markAllAsRead: async () => {
    try {
      await api.put(API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
      
      // Update local state
      const { notifications } = get();
      const updatedNotifications = notifications.map(notification => ({
        ...notification,
        isRead: true
      }));
      
      set({ 
        notifications: updatedNotifications,
        unreadCount: 0
      });
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  createNotification: async (notificationData) => {
    set({ loading: true, error: null });
    try {
      const newNotification = await api.post(API_ENDPOINTS.NOTIFICATIONS.BASE, notificationData);
      const { notifications } = get();
      set({ 
        notifications: [newNotification, ...notifications],
        loading: false 
      });
      return newNotification;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deleteNotification: async (notificationId) => {
    try {
      await api.delete(API_ENDPOINTS.NOTIFICATIONS.BY_ID(notificationId));
      
      // Update local state
      const { notifications, unreadCount } = get();
      const notificationToDelete = notifications.find(n => n.id === notificationId);
      const updatedNotifications = notifications.filter(n => n.id !== notificationId);
      const newUnreadCount = notificationToDelete && !notificationToDelete.isRead 
        ? Math.max(0, unreadCount - 1) 
        : unreadCount;
      
      set({ 
        notifications: updatedNotifications,
        unreadCount: newUnreadCount
      });
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  clearError: () => set({ error: null }),

  // Utility actions
  addNotification: (notification) => {
    const { notifications, unreadCount } = get();
    const isUnread = notification && notification.isRead === false;
    set({
      notifications: [notification, ...notifications],
      unreadCount: isUnread ? unreadCount + 1 : unreadCount
    });
  },

  // For real-time updates
  startPolling: () => {
    const poll = async () => {
      try {
        await get().fetchUnreadCount();
      } catch (error) {
        console.error('Polling error:', error);
      }
    };

    // Poll every 30 seconds
    const interval = setInterval(poll, 30000);
    
    // Return cleanup function
    return () => clearInterval(interval);
  }
}));