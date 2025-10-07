import React, { useState } from 'react';

// Message Modal Component
const MessageModal = ({ onClose }) => {
  const [view, setView] = useState('list'); // 'list' or 'compose'
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const dummyMessages = [
    { id: 1, sender: 'Principal', subject: 'Important Notice', content: 'This is a sample message from the principal regarding upcoming events.', date: '2024-05-20' },
    { id: 2, sender: 'HOD', subject: 'Project Deadlines', content: 'Please ensure all project submissions are completed by Friday.', date: '2024-05-18' },
  ];

  const handleSendMessage = (e) => {
    e.preventDefault();
    console.log('Sending message:', { recipient, subject, message });
    setRecipient('');
    setSubject('');
    setMessage('');
    setView('list'); // Go back to the message list
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50 p-4">
      <div className="relative bg-white p-4 lg:p-8 rounded-lg shadow-xl w-full max-w-2xl h-3/4 lg:h-4/5 flex flex-col">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-lg lg:text-xl font-semibold">Messages</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 lg:h-6 lg:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {view === 'list' && (
          <div className="flex-1 overflow-y-auto">
            <button onClick={() => setView('compose')} className="mb-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
              New Message
            </button>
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
        )}

        {view === 'compose' && (
          <form onSubmit={handleSendMessage} className="flex-1 flex flex-col overflow-y-auto">
            <div className="mb-4">
              <label htmlFor="recipient" className="block text-sm font-medium text-gray-700">To</label>
              <select
                id="recipient"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="">Select a class</option>
                <option value="First Year">First Year</option>
                <option value="Second Year">Second Year</option>
                <option value="Third Year">Third Year</option>
                <option value="Fourth Year">Fourth Year</option>
              </select>
            </div>
            <div className="mb-4">
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700">Subject</label>
              <input
                type="text"
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="mt-1 block w-full border-none shadow-sm rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="mb-4 flex-1">
              <label htmlFor="message" className="block text-sm font-medium text-gray-700">Message</label>
              <textarea
                id="message"
                rows="5"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                className="mt-1 block w-full border-none rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1"
              ></textarea>
            </div>
            <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-4 mt-auto pt-4 border-t">
              <button
                type="button"
                onClick={() => { setView('list'); setSubject(''); setMessage(''); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                Send
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default MessageModal;