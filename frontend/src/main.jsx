import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Initialize performance monitoring in development
if (process.env.NODE_ENV === 'development') {
  import('./utils/performance').then(({ checkBundleSize, trackMemoryUsage }) => {
    checkBundleSize();
    trackMemoryUsage();
  });
}

const root = createRoot(document.getElementById('root'));

// Use StrictMode only in development for better production performance
const AppWrapper = process.env.NODE_ENV === 'development' ? 
  ({ children }) => <StrictMode>{children}</StrictMode> : 
  ({ children }) => children;

root.render(
  <AppWrapper>
    <App />
  </AppWrapper>
);
