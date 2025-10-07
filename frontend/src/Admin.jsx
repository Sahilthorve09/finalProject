import React, { useState, useCallback, useMemo, memo, lazy, Suspense } from 'react';
import Header from './components/AdminComponent/Header/Header';
import Icon from './components/AdminComponent/Header/Icon';

// Lazy load admin dashboard components
const AdmissionDashboard = lazy(() => import('./pages/Admin/AdmissionDashboard'));
const FacultyAdmission = lazy(() => import('./pages/Admin/FacultyAdmission'));
const AccountantDashboard = lazy(() => import('./pages/Admin/AccountantDashboard'));
const ExamDashboard = lazy(() => import('./pages/Admin/ExamDashboard'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));
const PlacementDashboard = lazy(() => import('./pages/Admin/PlacementDashboard'));

// Navigation items constant
const NAV_ITEMS = [
  { name: 'Home', role: 'admin' }, 
  { name: 'Admit Student', role: 'admission' }, 
  { name: 'Admit Faculty', role: 'admit-faculty' }, 
  { name: 'Placement Management', role: 'placement' }, 
  { name: 'Fee Management', role: 'accountant' }, 
  { name: 'Exam Management', role: 'exam' },
  { name: 'Student Queries', role: 'admin' }
];

const Admin = memo(({ onLogout, user }) => {
  const [userRole, setUserRole] = useState('admin');
  const [activePage, setActivePage] = useState('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const profilePic = useMemo(() => 
    'https://placehold.co/100x100/A088F2/white?text=AD', []
  );
  const profileName = useMemo(() => user?.email || 'Admin', [user?.email]);

  const handleLogout = useCallback(() => {
    if (onLogout) {
      onLogout();
    }
  }, [onLogout]);

  const renderContent = useMemo(() => {
    const LoadingSpinner = () => (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );

    const content = (() => {
      switch (userRole) {
        case 'admission':
          return <AdmissionDashboard />;
        case 'admit-faculty':
          return <FacultyAdmission />;
        case 'placement':
          return <PlacementDashboard user={user} />;
        case 'accountant':
          return <AccountantDashboard />;
        case 'exam':
          return <ExamDashboard />;
        case 'admin':
          return <AdminDashboard />;
        default:
          return <div className="p-6">Select a role from the sidebar.</div>;
      }
    })();

    return (
      <Suspense fallback={<LoadingSpinner />}>
        {content}
      </Suspense>
    );
  }, [userRole, user]);
  
  const handleNavClick = useCallback((itemName, itemRole) => {
    setActivePage(itemName.toLowerCase().replace(/ &| /g, ''));
    setUserRole(itemRole);
    // Close sidebar on mobile after selection
    setSidebarOpen(false);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen(prev => !prev);
  }, []);

  const getIconPath = (itemName) => {
    switch (itemName) {
      case 'Home':
        return 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h4';
      case 'Admit Student':
        return 'M18 10h-1v-4a1 1 0 00-1-1H6a1 1 0 00-1 1v4H4a2 2 0 00-2 2v2a2 2 0 002 2h14a2 2 0 002-2v-2a2 2 0 00-2-2zm-12 0h12v-4h-12v4zm11 7H5a1 1 0 01-1-1v-2a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1zm-4-3H8v-2h4v2z';
      case 'Placement Management':
        return 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 00-2 2h-4a2 2 0 00-2-2V6m8 0h2a2 2 0 012 2v6a2 2 0 01-2 2h-2M8 6H6a2 2 0 00-2 2v6a2 2 0 002 2h2';
      case 'Fee Management':
        return 'M12 8c1.657 0 3-1.343 3-3s-1.343-3-3-3S9 3.343 9 5s1.343 3 3 3zm-7 6c0-1.657 1.343-3 3-3h8c1.657 0 3 1.343 3 3v2H5v-2zm-3-2v2a2 2 0 002 2h16a2 2 0 002-2v-2c0-1.105-.895-2-2-2H4c-1.105 0-2 .895-2 2z';
      case 'Exam Management':
        return 'M19 14l-6 6m0 0l-6-6m6 6V4';
      case 'Student Queries':
        return 'M18 10h-1v-4a1 1 0 00-1-1H6a1 1 0 00-1 1v4H4a2 2 0 00-2 2v2a2 2 0 002 2h14a2 2 0 002-2v-2a2 2 0 00-2-2zm-12 0h12v-4h-12v4zm11 7H5a1 1 0 01-1-1v-2a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1zm-4-3H8v-2h4v2z';
      default:
        return '';
    }
  };
  
  return (
    <div className="flex bg-gray-100 min-h-screen relative">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" 
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 lg:w-1/4 min-h-screen bg-gray-800 text-white p-6 flex flex-col items-start
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="mb-8 w-full">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">UniSpider Admin</h1>
              <p className="text-sm font-light">Portal</p>
            </div>
            {/* Close button for mobile */}
            <button 
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 text-gray-300 hover:text-white"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        <nav className="w-full flex-1">
          <ul className="flex flex-col space-y-4">
            {NAV_ITEMS.map(item => (
              <li
                key={item.name}
                className={`flex items-center space-x-3 p-2 rounded-lg cursor-pointer transition-colors duration-200 ${
                  userRole === item.role ? 'bg-gray-700' : 'hover:bg-gray-700'
                }`}
                onClick={() => handleNavClick(item.name, item.role)}
              >
                <Icon path={getIconPath(item.name)} />
                <span className="text-sm lg:text-base">{item.name}</span>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      
      <main className="flex-1 flex flex-col lg:ml-0">
        <Header 
          profilePic={profilePic} 
          onLogout={handleLogout} 
          onToggleSidebar={toggleSidebar}
          sidebarOpen={sidebarOpen}
        />
        <div className="flex-1 overflow-y-auto">
          {renderContent}
        </div>
      </main>
    </div>
  );
});

export default Admin;
