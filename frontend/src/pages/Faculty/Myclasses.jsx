// Reusable SVG icon for the status 'done'
const CheckmarkIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white bg-green-500 rounded-full" viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" d="M19.916 4.626a.75.75 0 0 1 .208 1.053l-9 13.5a.75.75 0 0 1-1.154.114l-6-6a.75.75 0 0 1 1.06-1.06l5.353 5.353 8.44-12.66a.75.75 0 0 1 1.054-.208Z" clipRule="evenodd" />
  </svg>
);

// Data for the 'My Classes' table - Realistic schedule with no overlapping times
const classData = [
  // Monday Classes
  { id: 1, subject: 'Mathematics I', time: '9:00 AM - 10:00 AM', year: 'First Year', status: 'done', room: 'A101', day: 'Monday' },
  { id: 2, subject: 'Physics I', time: '10:15 AM - 11:15 AM', year: 'First Year', status: 'pending', room: 'A102', day: 'Monday' },
  { id: 3, subject: 'Mathematics II', time: '11:30 AM - 12:30 PM', year: 'Second Year', status: 'pending', room: 'B201', day: 'Monday' },
  { id: 4, subject: 'Advanced Mathematics', time: '2:00 PM - 3:00 PM', year: 'Third Year', status: 'pending', room: 'C301', day: 'Monday' },
  
  // Tuesday Classes
  { id: 5, subject: 'Chemistry I', time: '9:00 AM - 10:00 AM', year: 'First Year', status: 'done', room: 'A103', day: 'Tuesday' },
  { id: 6, subject: 'Physics II', time: '10:15 AM - 11:15 AM', year: 'Second Year', status: 'pending', room: 'B202', day: 'Tuesday' },
  { id: 7, subject: 'Computer Programming', time: '11:30 AM - 12:30 PM', year: 'Second Year', status: 'pending', room: 'B203', day: 'Tuesday' },
  { id: 8, subject: 'Database Management', time: '2:00 PM - 3:00 PM', year: 'Third Year', status: 'pending', room: 'C302', day: 'Tuesday' },
  
  // Wednesday Classes
  { id: 9, subject: 'English Communication', time: '9:00 AM - 10:00 AM', year: 'First Year', status: 'done', room: 'A104', day: 'Wednesday' },
  { id: 10, subject: 'Data Structures', time: '10:15 AM - 11:15 AM', year: 'Second Year', status: 'pending', room: 'B204', day: 'Wednesday' },
  { id: 11, subject: 'Software Engineering', time: '11:30 AM - 12:30 PM', year: 'Third Year', status: 'pending', room: 'C303', day: 'Wednesday' },
  { id: 12, subject: 'Machine Learning', time: '2:00 PM - 3:00 PM', year: 'Fourth Year', status: 'pending', room: 'D401', day: 'Wednesday' },
  
  // Thursday Classes
  { id: 13, subject: 'Web Development', time: '9:00 AM - 10:00 AM', year: 'Third Year', status: 'done', room: 'C304', day: 'Thursday' },
  { id: 14, subject: 'Artificial Intelligence', time: '10:15 AM - 11:15 AM', year: 'Fourth Year', status: 'pending', room: 'D402', day: 'Thursday' },
  { id: 15, subject: 'Project Management', time: '11:30 AM - 12:30 PM', year: 'Fourth Year', status: 'pending', room: 'D403', day: 'Thursday' },
  { id: 16, subject: 'Final Year Project', time: '2:00 PM - 3:00 PM', year: 'Fourth Year', status: 'pending', room: 'D404', day: 'Thursday' },
];


// My Classes Content Component
const MyClasses = () => {
  // Group classes by day for realistic weekly schedule
  const groupedClasses = classData.reduce((acc, classItem) => {
    if (!acc[classItem.day]) {
      acc[classItem.day] = [];
    }
    acc[classItem.day].push(classItem);
    return acc;
  }, {});

  // Define day order for proper display
  const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  return (
    <div className="p-3 lg:p-6">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4 lg:mb-6">My Weekly Schedule</h2>
      
      {/* Mobile Card View */}
      <div className="lg:hidden space-y-6">
        {dayOrder.map((day) => {
          const classes = groupedClasses[day] || [];
          if (classes.length === 0) return null;
          
          return (
            <div key={day}>
              <h3 className="text-lg font-semibold text-gray-700 mb-3 px-2 bg-blue-50 py-2 rounded-lg">{day}</h3>
              <div className="space-y-3">
                {classes.map((row) => (
                  <div key={row.id} className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-800 text-sm">{row.subject}</h4>
                        <p className="text-xs text-gray-600 mt-1">{row.time}</p>
                        <p className="text-xs text-blue-600 mt-1">Room: {row.room}</p>
                        <p className="text-xs text-green-600 mt-1">{row.year}</p>
                      </div>
                      <div className="ml-3">
                        {row.status === 'done' ? (
                          <CheckmarkIcon />
                        ) : (
                          <button className="py-1 px-2 text-xs bg-white text-gray-500 border border-gray-300 rounded hover:bg-gray-100">
                            mark as done
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block space-y-6">
        {dayOrder.map((day) => {
          const classes = groupedClasses[day] || [];
          if (classes.length === 0) return null;
          
          return (
            <div key={day}>
              <h3 className="text-lg font-semibold text-gray-700 mb-3 bg-blue-50 py-2 px-4 rounded-lg">{day}</h3>
              <div className="overflow-x-auto bg-white rounded-lg shadow-md border border-gray-200">
                <table className="min-w-full text-left">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                      <th className="py-3 px-6">No.</th>
                      <th className="py-3 px-6">Subject Name</th>
                      <th className="py-3 px-6">Time</th>
                      <th className="py-3 px-6">Room</th>
                      <th className="py-3 px-6">Year</th>
                      <th className="py-3 px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-600 text-sm font-light">
                    {classes.map((row) => (
                      <tr key={row.id} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="py-3 px-6">{row.id}</td>
                        <td className="py-3 px-6">{row.subject}</td>
                        <td className="py-3 px-6">{row.time}</td>
                        <td className="py-3 px-6 text-blue-600">{row.room}</td>
                        <td className="py-3 px-6 text-green-600">{row.year}</td>
                        <td className="py-3 px-6">
                          {row.status === 'done' ? (
                            <CheckmarkIcon />
                          ) : (
                            <button className="py-1 px-3 text-xs bg-white text-gray-500 border border-gray-300 rounded hover:bg-gray-100">
                              mark as done
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyClasses;