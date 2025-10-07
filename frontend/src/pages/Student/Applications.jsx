
import React, { useState } from 'react';

// Applications Content Component
const Applications = () => {
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // Logic to submit the application
    console.log(`Submitting application to ${selectedRecipient}:`);
    console.log('Subject:', subject);
    console.log('Message:', message);
    setSelectedRecipient(null);
    setSubject('');
    setMessage('');
  };

  if (selectedRecipient) {
    return (
      <div className="p-3 lg:p-6">
        <div className="flex items-center mb-4 lg:mb-6">
          <button
            onClick={() => setSelectedRecipient(null)}
            className="mr-3 p-2 text-gray-500 hover:text-gray-700 lg:hidden"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Application to {selectedRecipient}</h2>
        </div>
        <form onSubmit={handleSubmit} className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200">
          <div className="mb-4">
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700">Subject</label>
            <input
              type="text"
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="mt-1 block w-full rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 p-2"
            />
          </div>
          <div className="mb-4">
            <label htmlFor="message" className="block text-sm font-medium text-gray-700">Message</label>
            <textarea
              id="message"
              rows="5"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className="mt-1 block w-full rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 p-2"
            ></textarea>
          </div>
          <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-4">
            <button
              type="button"
              onClick={() => setSelectedRecipient(null)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Submit
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="p-3 lg:p-6">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4 lg:mb-6">Applications</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        <div onClick={() => setSelectedRecipient('HOD')} className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200 text-center cursor-pointer hover:shadow-lg transition-shadow">
          <h3 className="text-base lg:text-lg font-medium text-gray-800">To HOD</h3>
          <p className="text-xs lg:text-sm text-gray-500 mt-2">Submit an application to the Head of Department.</p>
          <button className="mt-3 lg:mt-4 py-2 px-3 lg:px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base">
            Apply
          </button>
        </div>
        <div onClick={() => setSelectedRecipient('Principal')} className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200 text-center cursor-pointer hover:shadow-lg transition-shadow">
          <h3 className="text-base lg:text-lg font-medium text-gray-800">To Principal</h3>
          <p className="text-xs lg:text-sm text-gray-500 mt-2">Submit an application to the Principal.</p>
          <button className="mt-3 lg:mt-4 py-2 px-3 lg:px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base">
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};

export default Applications;