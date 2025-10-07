import { create } from 'zustand';
import { API_ENDPOINTS, api } from '../utils/api';

export const useDashboardStore = create((set, get) => ({
  // State
  dashboardData: null,
  analytics: null,
  loading: false,
  error: null,

  // Actions
  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      const data = await api.get(API_ENDPOINTS.DASHBOARD.BASE);
      set({ dashboardData: data, loading: false });
      return data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  fetchAnalytics: async () => {
    set({ loading: true, error: null });
    try {
      const data = await api.get(API_ENDPOINTS.DASHBOARD.ANALYTICS);
      set({ analytics: data, loading: false });
      return data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
  
  reset: () => set({ dashboardData: null, analytics: null, loading: false, error: null }),
}));