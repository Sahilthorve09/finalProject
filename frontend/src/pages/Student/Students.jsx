import YearDropdown from "../../components/Dropdown/YearDropdown";
import React, { useState } from 'react';
// Data for the 'My Students' table with more details
const studentData = {
  'First Year': [
    { rollNo: 1, name: 'John Doe', contact: 'XXXXXXXXXX', address: '123 Main St, City 1', parentContact: 'YYYYYYYYYY', email: 'john.d@university.edu' },
    { rollNo: 2, name: 'Jane Smith', contact: 'XXXXXXXXXX', address: '456 Oak Ave, City 1', parentContact: 'YYYYYYYYYY', email: 'jane.s@university.edu' },
    { rollNo: 3, name: 'Peter Jones', contact: 'XXXXXXXXXX', address: '789 Pine Ln, City 1', parentContact: 'YYYYYYYYYY', email: 'peter.j@university.edu' },
  ],
  'Second Year': [
    { rollNo: 4, name: 'Mary Brown', contact: 'XXXXXXXXXX', address: '101 Elm St, City 2', parentContact: 'YYYYYYYYYY', email: 'mary.b@university.edu' },
    { rollNo: 5, name: 'David Wilson', contact: 'XXXXXXXXXX', address: '202 Maple Dr, City 2', parentContact: 'YYYYYYYYYY', email: 'david.w@university.edu' },
  ],
  'Third Year': [
    { rollNo: 6, name: 'Emily Davis', contact: 'XXXXXXXXXX', address: '303 Cedar Rd, City 3', parentContact: 'YYYYYYYYYY', email: 'emily.d@university.edu' },
  ],
  'Fourth Year': [
    { rollNo: 7, name: 'Sarah Miller', contact: 'XXXXXXXXXX', address: '404 Birch Blv, City 4', parentContact: 'YYYYYYYYYY', email: 'sarah.m@university.edu' },
  ],
};

// Students Content Component
const Students = ({ selectedYear, setSelectedYear }) => {
  const [expandedRow, setExpandedRow] = useState(null);
  
  const currentStudents = studentData[selectedYear] || [];

  const toggleRow = (rollNo) => {
    setExpandedRow(expandedRow === rollNo ? null : rollNo);
  };

  return (
    <div className="p-3 lg:p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 lg:mb-6 space-y-4 lg:space-y-0">
        <h2 className="text-lg lg:text-xl xl:text-2xl font-semibold text-gray-800">My Students :</h2>
        <div className="w-full lg:w-auto">
          <YearDropdown selectedYear={selectedYear} setSelectedYear={setSelectedYear} />
        </div>
      </div>
      
      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4">
        {currentStudents.map((student) => (
          <div key={student.rollNo} className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-semibold text-gray-800">{student.name}</h3>
                <p className="text-sm text-gray-600">Roll No: {student.rollNo}</p>
                <p className="text-sm text-gray-600">Contact: {student.contact}</p>
              </div>
              <button 
                onClick={() => toggleRow(student.rollNo)}
                className="p-2 text-gray-500 hover:text-gray-700"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-5 w-5 transition-transform duration-200 ${expandedRow === student.rollNo ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
            {expandedRow === student.rollNo && (
              <div className="border-t border-gray-200 pt-3 space-y-2 text-sm text-gray-700">
                <p><strong>Address:</strong> {student.address}</p>
                <p><strong>Parent Contact:</strong> {student.parentContact}</p>
                <p><strong>Email:</strong> {student.email}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block overflow-x-auto bg-white rounded-lg shadow-md border border-gray-200">
        <table className="min-w-full text-left">
          <thead>
            <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
              <th className="py-3 px-6">Roll No.</th>
              <th className="py-3 px-6">Student Name</th>
              <th className="py-3 px-6">Contact Number</th>
              <th className="py-3 px-6">more details</th>
            </tr>
          </thead>
          <tbody className="text-gray-600 text-sm font-light">
            {currentStudents.map((student, index) => (
              <React.Fragment key={student.rollNo}>
                <tr className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="py-3 px-6">{student.rollNo}</td>
                  <td className="py-3 px-6">{student.name}</td>
                  <td className="py-3 px-6">{student.contact}</td>
                  <td className="py-3 px-6 text-right">
                    <button onClick={() => toggleRow(student.rollNo)}>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={`h-5 w-5 mx-auto transition-transform duration-200 ${expandedRow === student.rollNo ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </td>
                </tr>
                {expandedRow === student.rollNo && (
                  <tr className="bg-gray-50">
                    <td colSpan="4" className="p-4 border-t border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700">
                        <div>
                          <p><strong>Address:</strong> {student.address}</p>
                          <p><strong>Parent Contact:</strong> {student.parentContact}</p>
                        </div>
                        <div>
                          <p><strong>Email:</strong> {student.email}</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
 export default Students;