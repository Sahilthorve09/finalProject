import React, { useState } from 'react';
import Header from './components/FacultyComponent/Header/Header';
import SideNav from './components/FacultyComponent/Slidebar/SideNav';
import Dashboard from './pages/Faculty/Dashboard';
import Assignments from './pages/Faculty/Assignments';
import Students from './pages/Faculty/Students';
import MyClasses from './pages/Faculty/Myclasses';
import Applications from './pages/Faculty/Applications';
import MyProfile from './pages/Faculty/MyProfile';
import Exams from './pages/Faculty/Exams';
import FacultyList from './pages/Faculty/FacultyList';
import Attendance from './pages/Faculty/Attendance';

// Main App component
const Faculty = ({ onLogout, user }) => {
  const [activePage, setActivePage] = useState('home');
  const [profilePic, setProfilePic] = useState('https://placehold.co/100x100/A088F2/white?text=DM');
  const [selectedYear, setSelectedYear] = useState('First Year');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderContent = () => {
    switch (activePage) {
      case 'home':
        return <Dashboard profilePic={profilePic} selectedYear={selectedYear} setSelectedYear={setSelectedYear} />;
      case 'myclasses':
        return <MyClasses />;
      case 'students':
        return <Students selectedYear={selectedYear} setSelectedYear={setSelectedYear} />;
      case 'exam':
        return <Exams selectedYear={selectedYear} setSelectedYear={setSelectedYear} />;
      case 'assignments':
        return <Assignments selectedYear={selectedYear} setSelectedYear={setSelectedYear} />;
      case 'applications':
        return <Applications />;
      case 'faculty':
        return <FacultyList />;
      case 'attendance':
        return <Attendance />;
      case 'myprofile':
        return <MyProfile setProfilePic={setProfilePic} profilePic={profilePic} />;
      default:
        return <div className="p-6">Content for {activePage}</div>;
    }
  };

  return (
    <div className="flex bg-gray-100 h-screen">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 h-full transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <SideNav 
          activePage={activePage} 
          setActivePage={setActivePage}
          onClose={() => setSidebarOpen(false)}
          user={user}
        />
      </div>
      
      <main className="flex-1 flex flex-col lg:ml-0">
        <Header 
          profilePic={profilePic} 
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          onLogout={onLogout}
          user={user}
        />
        <div className="flex-1 overflow-y-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Faculty;
