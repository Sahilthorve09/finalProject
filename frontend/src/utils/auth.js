// Real backend API authentication utility
import { API_ENDPOINTS, api } from './api.js';
const isDemo = import.meta.env.VITE_DEMO_MODE === 'true';

export const authUtils = {
  // Real login with backend API
  signIn: async (email, password) => {
    try {
      if (isDemo) {
        let role = null;
        if (email.toLowerCase() === 'admin@unispider.com') role = 'admin';
        if (email.toLowerCase() === 'faculty@unispider.com') role = 'faculty';
        if (email.toLowerCase() === 'student@unispider.com') role = 'student';
        if (!role) throw new Error('Invalid demo credentials');
        const user = { id: 1, email, role, userType: role, name: role.charAt(0).toUpperCase() + role.slice(1) };
        localStorage.setItem('authToken', 'demo-token');
        localStorage.setItem('user', JSON.stringify(user));
        return { ...user, uid: user.id };
      }
      const data = await api.post(API_ENDPOINTS.AUTH.LOGIN, { email, password });

      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      return { ...data.user, uid: data.user.id };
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
      if (isDemo) {
        const userStr = localStorage.getItem('user');
        if (!userStr) throw new Error('No user');
        return JSON.parse(userStr);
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
        if (!isDemo) {
          await api.post(API_ENDPOINTS.AUTH.LOGOUT);
        }
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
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
