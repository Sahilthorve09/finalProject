import React, { useState } from 'react';
// Dropdown component
const YearDropdown = ({ selectedYear, setSelectedYear }) => {
  const [isOpen, setIsOpen] = useState(false);
  const years = ['All Year', 'First Year', 'Second Year', 'Third Year', 'Fourth Year'];

  return (
    <div className="relative w-full">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full space-x-2 py-2 px-3 lg:px-4 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors text-sm lg:text-base"
      >
        <span className="truncate">{selectedYear}</span>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isOpen && (
        <ul className="absolute z-10 top-full left-0 mt-2 w-full bg-white border border-gray-300 rounded-md shadow-lg">
          {years.map(year => (
            <li
              key={year}
              onClick={() => {
                setSelectedYear(year);
                setIsOpen(false);
              }}
              className="px-3 lg:px-4 py-2 cursor-pointer hover:bg-gray-100 text-sm lg:text-base"
            >
              {year}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default YearDropdown;