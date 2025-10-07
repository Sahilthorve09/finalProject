# UniSpider Frontend - Lightweight React Application

A optimized React application for university management built with Vite, featuring lightweight architecture and performance optimizations.

## 🚀 Performance Optimizations

### Bundle Size Optimizations
- **Removed unused Firebase setup** - Replaced complex Firebase auth with lightweight local auth utility
- **Code splitting** - Lazy loading for Faculty and Student components
- **Manual chunk splitting** - Separate vendor and router bundles
- **Terser minification** - Aggressive compression with console/debugger removal
- **Optimized Tailwind** - Configured for efficient CSS purging

### React Performance Optimizations
- **React.memo** - Applied to AuthPage and Loading components
- **useCallback hooks** - Memoized functions to prevent unnecessary re-renders
- **Lazy imports** - Dynamic imports for route-based components
- **Suspense boundaries** - Loading states for better UX

### Build Configuration
- **Modern ES modules** - Using latest Vite configuration
- **Environment-specific builds** - Separate dev/production configs
- **Performance monitoring** - Built-in utilities for development

## 📊 Bundle Analysis

Current build sizes (gzipped):
- Vendor chunk: ~4KB (React, ReactDOM)
- Router chunk: ~11KB (React Router)
- Main bundle: ~57KB (Application code)
- CSS: ~5KB (Tailwind optimized)

## 🛠️ Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run build:analyze # Build with analysis
npm run preview      # Preview production build
npm run lint         # ESLint check
npm run clean        # Clean dist folder
```

## 🎯 Authentication

Simplified local authentication system:
- **Faculty:** `faculty@123` / `12345`
- **Student:** `student@123` / `12345`

## 📁 Project Structure

```
src/
├── components/
│   └── common/          # Shared components
├── pages/               # Page components
├── utils/               # Utility functions
│   ├── auth.js         # Lightweight auth
│   └── performance.js   # Performance monitoring
└── App.jsx             # Main app with lazy loading
```

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
