import React, { useState } from 'react';
import MessageModal from './MessageModal';
const Header = ({ profilePic, onMenuClick, onLogout, user }) => {
  const [showMessages, setShowMessages] = useState(false);

  return (
    <>
      <header className="flex justify-between lg:justify-end items-center p-4 lg:p-6 bg-white border-b border-gray-200">
        {/* Mobile menu button */}
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
          aria-label="Toggle sidebar"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Right side buttons */}
        <div className="flex items-center space-x-2 lg:space-x-4">
          <img src={profilePic} alt={`${user?.firstName || user?.name || 'Faculty'} profile photo`} className="w-8 h-8 lg:w-10 lg:h-10 rounded-full" />
          <div className="relative">
            <button onClick={() => setShowMessages(true)} className="flex items-center space-x-1 lg:space-x-2 text-gray-700 bg-gray-100 py-1.5 lg:py-2 px-2 lg:px-4 rounded-full hover:bg-gray-200 transition-colors text-sm lg:text-base">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="hidden sm:inline">Messages</span>
            </button>
            <span className="absolute top-0 right-0 transform -translate-y-1/2 translate-x-1/2 w-3 h-3 lg:w-4 lg:h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">2</span>
          </div>
          <button 
            onClick={onLogout}
            className="flex items-center space-x-1 lg:space-x-2 text-white bg-blue-600 py-1.5 lg:py-2 px-2 lg:px-4 rounded-full hover:bg-blue-700 transition-colors text-sm lg:text-base"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:inline">Log Out</span>
          </button>
        </div>
      </header>
      {showMessages && <MessageModal onClose={() => setShowMessages(false)} />}
    </>
  );
};

export default Header;