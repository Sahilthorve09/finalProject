import React, { useEffect, useState } from 'react';
import Header from './components/StudentComponent/Header/Header';
import SideNav from './components/StudentComponent/Slidebar/SideNav'
import StudentDashboard from './pages/Student/Dashboard';
import MyClasses from './pages/Student/Myclasses';
import Assignments from './pages/Student/Assignments';
import StudyMaterial from './pages/Student/StudyMaterial';
import OnlineFees from './pages/Student/OnlineFees';
import Exams from './pages/Student/Exams';
import PlacementTests from './pages/Student/PlacementTests';
import MyProfile from './pages/Student/MyProfile';
import ContactAdmin from './pages/Student/ContactAdmin';
import JobPortal from './pages/Student/JobPortal';
import Attendance from './pages/Student/Attendance';
import Grades from './pages/Student/Grades';




const Student = ({ onLogout, user }) => {
  const [activePage, setActivePage] = useState('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Generate profile picture and name from user data
  const getProfilePic = () => {
    if (user?.firstName && user?.lastName) {
      const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;
      return `https://placehold.co/100x100/A088F2/white?text=${initials}`;
    }
    return 'https://placehold.co/100x100/A088F2/white?text=ST';
  };
  
  const getProfileName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user?.email?.split('@')[0] || 'Student';
  };
  
  const profilePic = getProfilePic();
  const profileName = getProfileName();

  useEffect(() => {
    const openExams = () => setActivePage('exam');
    const openPlacement = () => setActivePage('placementtests');
    window.addEventListener('open-exams', openExams);
    window.addEventListener('open-placement-tests', openPlacement);
    return () => {
      window.removeEventListener('open-exams', openExams);
      window.removeEventListener('open-placement-tests', openPlacement);
    };
  }, []);

  const renderContent = () => {
    switch (activePage) {
      case 'home':
        return <StudentDashboard profilePic={profilePic} profileName={profileName} user={user} />;
      case 'myclasses':
        return <MyClasses user={user} />;
      case 'studymaterial':
        return <StudyMaterial user={user} />;
      case 'assignments':
        return <Assignments user={user} />;
      case 'onlinefees':
        return <OnlineFees user={user} />;
      case 'placementtests':
        return <PlacementTests user={user} />;
      case 'exam':
        return <Exams user={user} />;
      case 'myprofile':
        return <MyProfile setProfilePic={null} profilePic={profilePic} setProfileName={null} profileName={profileName} user={user} />;
      case 'contactadmin':
        return <ContactAdmin />;
      case 'jobportal':
        return <JobPortal user={user} />;
      case 'attendance':
        return <Attendance user={user} />;
      case 'grades':
        return <Grades user={user} />;
      default:
        return <div className="p-6">Content for {activePage}</div>;
    }
  };

  return (
    <div className="flex bg-gray-100 min-h-screen">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <SideNav 
          activePage={activePage} 
          setActivePage={setActivePage}
          onClose={() => setSidebarOpen(false)}
        />
      </div>
      
      <main className="flex-1 flex flex-col lg:ml-0 anim-fade-in">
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

export default Student;
