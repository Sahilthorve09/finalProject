import React, { Suspense, lazy, memo, useEffect } from 'react';
import AuthPage from "./AuthPage";
import Loading from "./components/common/Loading";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { useAuthStore, useNotificationStore } from './store';

// Lazy load components with better error boundaries
const Faculty = lazy(() => 
  import("./Faculty").catch(() => ({ default: () => <div>Error loading Faculty</div> }))
);
const Student = lazy(() => 
  import("./Student").catch(() => ({ default: () => <div>Error loading Student</div> }))
);
const Admin = lazy(() => 
  import("./Admin").catch(() => ({ default: () => <div>Error loading Admin</div> }))
);

// Memoized Loading component
const MemoizedLoading = memo(Loading);

// Main App component
const App = memo(() => {
  const { user, isAuthenticated, loading, initialize, logout } = useAuthStore();
  const { startPolling } = useNotificationStore();

  // Initialize authentication and start notification polling
  useEffect(() => {
    const initializeApp = async () => {
      const user = await initialize();
      if (user) {
        console.log('Session restored for:', user.email);
        // Start polling for notifications when user is authenticated
        const stopPolling = startPolling();
        return stopPolling;
      }
    };

    const cleanup = initializeApp();
    return () => {
      if (cleanup && typeof cleanup.then === 'function') {
        cleanup.then(stopFn => stopFn && stopFn());
      }
    };
  }, [initialize, startPolling]);

  // Show loading while initializing
  if (loading) {
    return <MemoizedLoading />;
  }

  // If user is not logged in, show auth page
  if (!isAuthenticated || !user) {
    return <AuthPage />;
  }

  // Render appropriate component based on user type with loading fallback
  return (
    <ErrorBoundary>
      <Suspense fallback={<MemoizedLoading />}>
        {user.userType === 'faculty' ? (
          <Faculty onLogout={logout} user={user} />
        ) : user.userType === 'admin' ? (
          <Admin onLogout={logout} user={user} />
        ) : (
          <Student onLogout={logout} user={user} />
        )}
      </Suspense>
    </ErrorBoundary>
  );
});

export default App;
