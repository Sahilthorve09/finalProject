import React, { useEffect, useMemo, useState } from "react";
import YearDropdown from "../../components/FacultyComponent/Dropdown/YearDropdown";
import { useAuthStore } from "../../store";
import { useDashboardStore } from "../../store/useDashboardStore";
import { API_ENDPOINTS, api } from '../../utils/api.js';

// Dashboard Content Component (real-time)
const Dashboard = ({ profilePic, selectedYear, setSelectedYear }) => {
  const { user } = useAuthStore();
  const { dashboardData, fetchDashboard, loading } = useDashboardStore();
  const [initialized, setInitialized] = useState(false);
  const [principalStats, setPrincipalStats] = useState({ students: null, faculty: null, applications: null });
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    // Load dashboard data once
    if (!initialized) {
      fetchDashboard().finally(() => setInitialized(true));
    }
  }, [initialized, fetchDashboard]);

  // Principal: fetch faculty/student/applications summaries
  useEffect(() => {
    const load = async () => {
      if (user?.facultyRole !== 'principal') return;
      setStatsLoading(true);
      setStatsError("");
      try {
        const userStats = await api.get(API_ENDPOINTS.USERS.STATS);
        // Use notifications (type=query) as "applications" to principal
        const notif = await api.get(`${API_ENDPOINTS.NOTIFICATIONS.BASE}?type=query&limit=1`);
        const totalApplications = notif?.pagination?.total ?? notif?.total ?? (Array.isArray(notif?.data) ? notif.data.length : 0);
        const students = userStats?.stats?.totalStudents ?? 0;
        const faculty = userStats?.stats?.totalFaculty ?? 0;
        const applications = totalApplications;
        setPrincipalStats({ students, faculty, applications });
      } catch (e) {
        setStatsError(e.message || 'Failed to load principal stats');
      } finally {
        setStatsLoading(false);
      }
    };
    load();
  }, [user?.facultyRole]);

  const cards = useMemo(() => {
    const overview = dashboardData?.data?.overview || dashboardData?.overview || {};
    // Principal sees summarized cards
    if (user?.facultyRole === 'principal') {
      return [
        { title: 'Student Summary', value: principalStats.students ?? '…', color: 'text-blue-600' },
        { title: 'Faculty Summary', value: principalStats.faculty ?? '…', color: 'text-emerald-600' },
        { title: 'Applications', value: principalStats.applications ?? '…', color: 'text-indigo-600' },
      ];
    }
    // Others see generic overview (fallbacks)
    return [
      { title: 'Students', value: overview.totalStudents ?? overview.activeEnrollments ?? 0, color: 'text-blue-500' },
      { title: 'Courses', value: overview.totalCourses ?? 0, color: 'text-amber-500' },
      { title: 'Subjects', value: overview.totalSubjects ?? 0, color: 'text-rose-500' },
    ];
  }, [dashboardData, user?.facultyRole, principalStats]);

  return (
    <div className="p-3 lg:p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 space-y-4 lg:space-y-0">
        <div className="flex items-center space-x-3 lg:space-x-4">
          <img src={profilePic} alt="Profile" className="w-12 h-12 lg:w-16 lg:h-16 rounded-full" />
          <div>
            <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">{`Welcome back, ${user?.firstName || 'Faculty'}`}</h2>
            {user?.department && (
              <p className="text-sm lg:text-base text-gray-500">{user.department}</p>
            )}
          </div>
        </div>
        <div className="w-full lg:w-auto">
          {user?.facultyRole !== 'principal' && (
            <YearDropdown selectedYear={selectedYear} setSelectedYear={setSelectedYear} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {((loading || (user?.facultyRole === 'principal' && statsLoading)) ? [
          { title: user?.facultyRole === 'principal' ? 'Student Summary' : 'Students', value: '…', color: 'text-blue-500' },
          { title: user?.facultyRole === 'principal' ? 'Faculty Summary' : 'Courses', value: '…', color: 'text-emerald-500' },
          { title: user?.facultyRole === 'principal' ? 'Applications' : 'Subjects', value: '…', color: 'text-indigo-500' },
        ] : cards).map((item, index) => (
          <div key={index} className="bg-white p-4 lg:p-6 rounded-xl lg:rounded-2xl shadow-md border border-gray-200 text-center anim-slide-up card-hover" style={{ animationDelay: `${index*80}ms` }}>
            <h3 className="text-base lg:text-lg font-medium text-gray-700">Summary</h3>
            <p className={`text-3xl lg:text-5xl font-bold mt-2 ${item.color}`}>{item.value}</p>
            <p className="text-sm lg:text-lg font-light text-gray-500">{item.title}</p>
          </div>
        ))}
      </div>
      {statsError && user?.facultyRole === 'principal' && (
        <div className="mt-3 text-sm text-red-600">{statsError}</div>
      )}
    </div>
  );
};

export default Dashboard;
