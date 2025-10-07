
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
const studentNavItems = ['Home', 'My Classes', 'Job Portal', 'Placement Tests', 'Attendance', 'Grades', 'Study Material', 'Assignments', 'Online Fees', 'Exam', 'My Profile'];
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
      } catch {}
    })();
    return () => { mounted = false; };
  }, [user?.universityId]);
  
  const handleItemClick = (item) => {
    setActivePage(item.toLowerCase().replace(' ', ''));
    // Close sidebar on mobile after selection
    if (onClose) {
      onClose();
    }
  };

  return (
    <aside className="w-full min-h-screen bg-gray-800 text-white p-4 lg:p-6 flex flex-col items-start">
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
          {studentNavItems.map(item => (
            <li
              key={item}
              className={`flex items-center space-x-3 p-2 lg:p-3 rounded-lg cursor-pointer transition-colors duration-200 ${activePage === item.toLowerCase().replace(' ', '') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
              onClick={() => handleItemClick(item)}
            >
              <Icon path={
                item === 'Home' ? 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h4' :
                item === 'My Classes' ? 'M8 14l-2 2-2-2m0 0l2-2-2-2m2-2h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2v-4a2 2 0 012-2z' :
                item === 'Job Portal' ? 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 00-2 2h-4a2 2 0 00-2-2V6m8 0h2a2 2 0 012 2v6a2 2 0 01-2 2h-2M8 6H6a2 2 0 00-2 2v6a2 2 0 002 2h2' :
                item === 'Attendance' ? 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' :
                item === 'Grades' ? 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' :
                item === 'Study Material' ? 'M12 6.253v13m0-13C10.835 5.577 9.53 5.309 8.243 5.175c-.99-.107-1.992-.175-3.004-.175a2.25 2.25 0 00-2.25 2.25c0 1.01.07 2.012.175 3.004.134 1.287.402 2.582 1.17 3.65L12 20.25l6.825-10.925a6.671 6.671 0 001.17-3.65 2.25 2.25 0 00-2.25-2.25c-1.01 0-2.012.07-3.004.175a9.66 9.66 0 00-1.287.402z' :
                item === 'Assignments' ? 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h.01M16 16h.01' :
                item === 'Online Fees' ? 'M9 8h6m-5 0v4m0-4h-2m2 4h-2m-2-4h2m-2 4h2' :
                item === 'Exam' ? 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h.01M16 16h.01' :
                'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
              } />
              <span className="text-sm lg:text-base">{item}</span>
            </li>
          ))}
        </ul>
      </nav>
       <div className="mt-auto pt-4 border-t border-gray-700 w-full">
        <button 
          onClick={() => handleItemClick('Contact Admin')} 
          className="w-full text-left px-2 py-2 rounded-md hover:bg-gray-700 transition-colors text-sm lg:text-base"
        >
          Contact Admin
        </button>
      </div>
    </aside>
  );
};

export default SideNav; 