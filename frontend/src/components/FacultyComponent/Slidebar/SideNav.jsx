
import React, { useEffect, useState } from 'react';
import API_ENDPOINTS, { api } from '@/utils/api';

// Reusable SVG icon for the navigation menu
const Icon = ({ path, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

// Sidebar component
const SideNav = ({ activePage, setActivePage, onClose, user }) => {
  const [uniName, setUniName] = useState('University');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (user?.universityId) {
          const data = await api.get(API_ENDPOINTS.UNIVERSITIES.BY_ID(user.universityId));
          const name = data?.name || data?.university?.name || data?.data?.name;
          if (mounted && name) setUniName(name);
        }
      } catch {
        // keep default
      }
    })();
    return () => { mounted = false; };
  }, [user?.universityId]);

  // Build items based on role
  let facultyNavItems = ['Home', 'Students', 'Attendance', 'Exam', 'Applications', 'My Profile'];
  if (user?.facultyRole && user.facultyRole !== 'principal') {
    // For HOD and regular faculty, keep My Classes; hide Assignments for principal only
    facultyNavItems = ['Home', 'My Classes', 'Students', 'Attendance', 'Exam', 'Assignments', 'Applications', 'My Profile'];
  }
  // For principals and HOD, add Faculty section to view faculty details
  if (user?.facultyRole === 'principal' || user?.facultyRole === 'hod') {
    // Insert after Home if not already present
    if (!facultyNavItems.includes('Faculty')) {
      facultyNavItems.splice(1, 0, 'Faculty');
    }
  }
  
  const handleItemClick = (item) => {
    setActivePage(item.toLowerCase().replace(' ', ''));
    // Close sidebar on mobile after selection
    if (onClose) {
      onClose();
    }
  };

  return (
    <aside className="w-full h-screen bg-gray-800 text-white p-4 lg:p-6 flex flex-col items-start">
      {/* Mobile close button */}
      <div className="lg:hidden flex justify-between items-center w-full mb-6">
        <div>
          <h1 className="text-lg font-bold">{uniName}</h1>
          <p className="text-xs font-light">Portal</p>
        </div>
        <button 
          onClick={onClose}
          className="p-2 rounded-md text-gray-300 hover:text-white hover:bg-gray-700"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Desktop header */}
      <div className="hidden lg:block mb-8">
        <h1 className="text-xl font-bold">{uniName}</h1>
        <p className="text-sm font-light">Portal</p>
      </div>

      <nav className="w-full flex-1">
        <ul className="flex flex-col space-y-2 lg:space-y-4">
          {facultyNavItems.map(item => (
            <li
              key={item}
              className={`flex items-center space-x-3 p-2 lg:p-3 rounded-lg cursor-pointer transition-colors duration-200 ${activePage === item.toLowerCase().replace(' ', '') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
              onClick={() => handleItemClick(item)}
            >
              <Icon path={
                item === 'Home' ? 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h4' :
                item === 'My Classes' ? 'M8 14l-2 2-2-2m0 0l2-2-2-2m2-2h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2v-4a2 2 0 012-2z' :
                item === 'Students' ? 'M17 20h-4a2 2 0 01-2-2v-2h-2a2 2 0 01-2-2v-2a2 2 0 012-2h2v-2h2a2 2 0 012 2v2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2v2h-2' :
                item === 'Attendance' ? 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' :
                item === 'Exam' ? 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h.01M16 16h.01' :
                item === 'Assignments' ? 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h.01M16 16h.01' :
                item === 'Applications' ? 'M9.663 17h4.674M12 3v12m0 0-3-3m3 3 3-3m-6-11h-3.663a2 2 0 00-1.95 1.586L5 5m-1 8h-2m-1 0h1.5a.5.5 0 000-1H2m1 1l-1 1.5M15.5 13H17m-1 0h2.5a.5.5 0 000-1H17m-1 1l1 1.5' :
                'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
              } />
              <span className="text-sm lg:text-base">{item}</span>
            </li>
          ))}
        </ul>
      </nav>
       <div className="mt-auto pt-4 border-t border-gray-700 w-full">
        <button 
          onClick={() => handleItemClick('Faculty Tools')} 
          className="w-full text-left px-2 py-2 rounded-md hover:bg-gray-700 transition-colors text-sm lg:text-base"
        >
          Faculty Tools
        </button>
      </div>
    </aside>
  );
};

export default SideNav; 