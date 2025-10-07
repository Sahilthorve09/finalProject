import { create } from 'zustand';
import { authUtils } from '../utils/auth';

export const useAuthStore = create((set, get) => ({
  // State
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,

  // Actions
  initialize: async () => {
    set({ loading: true, error: null });
    try {
      if (authUtils.isAuthenticated()) {
        const user = authUtils.getCurrentUser();
        if (user) {
          set({ user, isAuthenticated: true });
          return user;
        }
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
      authUtils.logout();
      set({ error: error.message });
    } finally {
      set({ loading: false });
    }
    return null;
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const user = await authUtils.signIn(email, password);
      set({ user, isAuthenticated: true, loading: false });
      return user;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  register: async (email, password, additionalData) => {
    set({ loading: true, error: null });
    try {
      const user = await authUtils.signUp(email, password, additionalData);
      set({ user, isAuthenticated: true, loading: false });
      return user;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await authUtils.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      set({ user: null, isAuthenticated: false, loading: false, error: null });
    }
  },

  updateProfile: async (profileData) => {
    set({ loading: true, error: null });
    try {
      const updatedUser = await authUtils.getProfile();
      set({ user: updatedUser, loading: false });
      return updatedUser;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));