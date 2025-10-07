// Real backend API authentication utility
import { API_ENDPOINTS, api } from './api.js';

export const authUtils = {
  // Real login with backend API
  signIn: async (email, password) => {
    try {
      const data = await api.post(API_ENDPOINTS.AUTH.LOGIN, { email, password });

      // Store token in localStorage
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      return {
        ...data.user,
        uid: data.user.id
      };
    } catch (error) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Login failed');
    }
  },

  // Real signup with backend API
  signUp: async (email, password, additionalData = {}) => {
    try {
      const { universityCode, firstName, lastName } = additionalData;
      
      const data = await api.post(API_ENDPOINTS.AUTH.REGISTER, { 
        email, 
        password, 
        universityCode,
        firstName,
        lastName
      });

      // Store token in localStorage
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      return {
        ...data.user,
        uid: data.user.id
      };
    } catch (error) {
      console.error('Registration error:', error);
      throw new Error(error.message || 'Registration failed');
    }
  },

  // Get user profile from backend
  getProfile: async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token');
      }

      const data = await api.get(API_ENDPOINTS.AUTH.PROFILE);
      return data.user;
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  },

  // Logout
  logout: async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (token) {
        await api.post(API_ENDPOINTS.AUTH.LOGOUT);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always clear local storage
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    return !!(token && user);
  },

  // Get current user from localStorage
  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Error parsing user from localStorage:', error);
      return null;
    }
  }
};
