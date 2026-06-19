import React, { useState, useEffect } from 'react';
import { PatientLayout } from '@/components/layout/PatientLayout';
import { Calendar, FileText, Pill, RefreshCw, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { patientAPI, appointmentAPI, reportAPI, prescriptionAPI, followupAPI } from '@/api/client';
import { formatDateTime, getAppointmentDate } from '@/lib/dates';

const StatCard = ({ title, value, icon: Icon, colorClass }) => (
  <div className="glass-card p-6 rounded-2xl flex items-center gap-5 hover:-translate-y-1 transition-transform">
    <div className={`p-4 rounded-2xl ${colorClass}`}>
      <Icon size={24} />
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [reports, setReports] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [followups, setFollowups] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptsRes, reportsRes, prescriptionsRes, followupsRes, notifsRes] = await Promise.all([
          appointmentAPI.list(),
          reportAPI.list(),
          prescriptionAPI.list(),
          followupAPI.list(),
          patientAPI.getNotifications()
        ]);
        setAppointments(apptsRes.data);
        setReports(reportsRes.data);
        setPrescriptions(prescriptionsRes.data);
        setFollowups(followupsRes.data);
        setNotifications(notifsRes.data);
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const upcomingAppointments = appointments.filter(a => a.status === 'scheduled');

  return (
    <PatientLayout>
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-teal-500 rounded-3xl p-8 text-white mb-8 shadow-lg shadow-blue-500/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="relative z-10">
          <div className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-sm font-medium mb-4 border border-white/20">
            Patient ID: {user?.patient_id}
          </div>
          <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name}</h1>
          <p className="text-blue-100 max-w-lg">How are you feeling today? You can start a new consultation or view your upcoming appointments below.</p>
          
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/consultation" className="px-6 py-3 bg-white text-blue-700 hover:bg-blue-50 rounded-xl font-medium transition-colors shadow-sm flex items-center gap-2">
              Start Consultation <ArrowRight size={18} />
            </Link>
            <Link to="/patient/appointments" className="px-6 py-3 bg-blue-700/50 hover:bg-blue-700/70 border border-white/20 rounded-xl font-medium transition-colors">
              Book Appointment
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard title="Appointments" value={appointments.length} icon={Calendar} colorClass="bg-blue-100 text-blue-600" />
        <StatCard title="Reports" value={reports.length} icon={FileText} colorClass="bg-teal-100 text-teal-600" />
        <StatCard title="Prescriptions" value={prescriptions.length} icon={Pill} colorClass="bg-purple-100 text-purple-600" />
        <StatCard title="Follow-Ups" value={followups.length} icon={RefreshCw} colorClass="bg-orange-100 text-orange-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upcoming Appointments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Upcoming Appointments</h2>
            <Link to="/patient/appointments" className="text-sm font-medium text-primary hover:underline">View All</Link>
          </div>
          
          {loading ? (
            <div className="glass-card p-6 rounded-2xl animate-pulse h-32"></div>
          ) : upcomingAppointments.length > 0 ? (
            <div className="space-y-4">
              {upcomingAppointments.map(appt => (
                <div key={appt.id} className="glass-card p-5 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                      <Clock size={24} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900">{appt.doctor_name || 'Assigned doctor'}</h4>
                      <p className="text-sm text-slate-500">{formatDateTime(getAppointmentDate(appt), 'PPp')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-medium border border-blue-100">Scheduled</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-card p-10 rounded-2xl text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                <Calendar size={32} />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-2">No upcoming appointments</h3>
              <p className="text-slate-500 mb-6">You don't have any appointments scheduled.</p>
              <Link to="/patient/appointments" className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors">
                Book Now
              </Link>
            </div>
          )}
        </div>

        {/* Recent Notifications */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900">Recent Activity</h2>
          <div className="glass-card p-6 rounded-2xl">
            {loading ? (
              <div className="space-y-4">
                {[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse"></div>)}
              </div>
            ) : notifications.length > 0 ? (
              <div className="space-y-5">
                {notifications.slice(0,5).map(notif => (
                  <div key={notif.id} className="flex gap-4 border-b border-slate-100 last:border-0 pb-4 last:pb-0">
                    <div className="mt-1 w-2 h-2 rounded-full bg-primary shrink-0"></div>
                    <div>
                      <p className="text-sm text-slate-800">{notif.message || notif.subject || notif.notification_type || 'Activity recorded'}</p>
                      <p className="text-xs text-slate-400 mt-1">{formatDateTime(notif.created_at, 'MMM d, h:mm a', 'Recently')}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500">
                <p>No recent activity.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
