import React, { useState } from 'react';

// Message Modal Component
const MessageModal = ({ onClose }) => {
  const [selectedMessage, setSelectedMessage] = useState(null);

  const dummyMessages = [
    { id: 1, sender: 'Principal', subject: 'Important Notice', content: 'This is a sample message from the principal regarding upcoming events.', date: '2024-05-20' },
    { id: 2, sender: 'HOD', subject: 'Project Deadlines', content: 'Please ensure all project submissions are completed by Friday.', date: '2024-05-18' },
  ];

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="relative bg-white p-8 rounded-lg shadow-xl w-full max-w-2xl h-3/4 flex flex-col">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-xl font-semibold">Messages</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          <ul>
            {dummyMessages.map(msg => (
              <li
                key={msg.id}
                onClick={() => setSelectedMessage(msg)}
                className="p-3 border-b border-gray-200 cursor-pointer hover:bg-gray-100 rounded-md"
              >
                <div className="flex justify-between">
                  <span className="font-semibold">{msg.sender}</span>
                  <span className="text-sm text-gray-500">{msg.date}</span>
                </div>
                <p className="text-sm text-gray-700 truncate">{msg.subject}</p>
              </li>
            ))}
          </ul>
          {selectedMessage && (
            <div className="mt-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h4 className="text-lg font-semibold mb-2">{selectedMessage.subject}</h4>
              <p className="text-sm text-gray-800">{selectedMessage.content}</p>
              <button onClick={() => setSelectedMessage(null)} className="mt-4 text-blue-600 hover:underline">Back to messages</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageModal;