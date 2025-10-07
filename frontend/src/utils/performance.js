// Performance monitoring utilities
export const performanceMonitor = {
  // Measure component render time
  measureRender: (componentName, fn) => {
    if (process.env.NODE_ENV === 'development') {
      const start = performance.now();
      const result = fn();
      const end = performance.now();
      console.log(`${componentName} render time: ${end - start}ms`);
      return result;
    }
    return fn();
  },

  // Measure async operation time
  measureAsync: async (operationName, fn) => {
    if (process.env.NODE_ENV === 'development') {
      const start = performance.now();
      const result = await fn();
      const end = performance.now();
      console.log(`${operationName} execution time: ${end - start}ms`);
      return result;
    }
    return await fn();
  },

  // Log memory usage (development only)
  logMemoryUsage: (label = 'Memory usage') => {
    if (process.env.NODE_ENV === 'development' && 'memory' in performance) {
      const memInfo = performance.memory;
      console.log(`${label}:`, {
        used: `${Math.round(memInfo.usedJSHeapSize / 1024 / 1024)} MB`,
        total: `${Math.round(memInfo.totalJSHeapSize / 1024 / 1024)} MB`,
        limit: `${Math.round(memInfo.jsHeapSizeLimit / 1024 / 1024)} MB`
      });
    }
  },

  // Check bundle size in development
  checkBundleSize: () => {
    if (process.env.NODE_ENV === 'development') {
      // Simple bundle size estimation
      const scripts = document.querySelectorAll('script[src]');
      console.log(`Loaded ${scripts.length} script files`);
    }
  },

  // Track memory usage periodically
  trackMemoryUsage: () => {
    if (process.env.NODE_ENV === 'development') {
      setInterval(() => {
        performanceMonitor.logMemoryUsage('Periodic memory check');
      }, 30000); // Every 30 seconds
    }
  }
};

// Export specific functions for main.jsx
export const checkBundleSize = performanceMonitor.checkBundleSize;
export const trackMemoryUsage = performanceMonitor.trackMemoryUsage;
