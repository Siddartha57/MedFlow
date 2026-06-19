import React, { useState, useEffect } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { Users, Calendar, FileText, Pill, ArrowRight, Clock, ActivitySquare, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { doctorAPI, followupAPI, reportAPI } from '@/api/client';
import { formatDateTime, getAppointmentDate } from '@/lib/dates';

const StatCard = ({ title, value, icon: Icon }) => (
  <div className="bg-white p-6 rounded-2xl flex items-center gap-5 shadow-sm border border-slate-200">
    <div className="p-4 rounded-xl bg-slate-50 text-slate-600 border border-slate-100">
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
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);
  const [reports, setReports] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQueue();
  }, []);

  const fetchQueue = async () => {
    try {
      const [queueRes, reportsRes, followUpsRes] = await Promise.all([
        doctorAPI.getQueue(),
        reportAPI.list(),
        followupAPI.list(),
      ]);
      setQueue(queueRes.data);
      setReports(reportsRes.data);
      setFollowUps(followUpsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const todayAppointments = queue.filter(a => a.status === 'scheduled');
  const pendingReports = reports.filter(report => !report.doctor_summary);
  const totalPatients = new Set(queue.map(item => item.patient_id)).size;
  const patientName = (item) => item.patient_name || `Patient #${item.patient_id}`;
  const patientInitial = (item) => (item.patient_name || String(item.patient_id || 'P')).trim().charAt(0).toUpperCase();

  return (
    <DoctorLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Good morning, {user?.name}</h1>
          <p className="text-slate-500">Here's your schedule and patient updates for today.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/doctor/availability" className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-xl font-medium transition-colors shadow-sm text-sm flex items-center gap-2">
            <Calendar size={16} /> Manage Availability
          </Link>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard title="Today's Appointments" value={todayAppointments.length} icon={Users} />
        <StatCard title="Pending Reports" value={pendingReports.length} icon={FileText} />
        <StatCard title="Total Patients" value={totalPatients} icon={ActivitySquare} />
        <StatCard title="Active Follow-Ups" value={followUps.length} icon={CheckCircle2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Patient Queue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Today's Appointments</h2>
            <Link to="/doctor/appointments" className="text-sm text-blue-600 font-medium hover:underline">View All</Link>
          </div>
          
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-8 animate-pulse flex gap-4">
                <div className="w-12 h-12 bg-slate-200 rounded-full"></div>
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                </div>
              </div>
            ) : todayAppointments.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {todayAppointments.map((appt, i) => {
                  const reason = appt.reason || '';
                  const isHighPriority = i === 0 || reason.toLowerCase().includes('pain') || reason.toLowerCase().includes('severe');
                  return (
                    <div key={appt.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-5">
                        <div className="w-12 h-12 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-lg border border-slate-200">
                          {patientInitial(appt)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-900 text-lg">{patientName(appt)}</h4>
                            {isHighPriority && (
                              <span className="flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-full text-xs font-semibold">
                                <AlertTriangle size={12} /> High Priority
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                            <span className="flex items-center gap-1 font-medium text-slate-700">
                              <Clock size={14} className="text-slate-400" /> {formatDateTime(getAppointmentDate(appt), 'hh:mm a')}
                            </span>
                            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                            <span className="capitalize px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-xs font-medium">Scheduled</span>
                          </div>
                        </div>
                      </div>
                      
                      <button 
                        onClick={() => navigate(`/doctor/appointments/${appt.id}`)}
                        className="px-5 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors flex items-center gap-2"
                      >
                        View Case <ArrowRight size={16} />
                      </button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-12 text-center text-slate-500">
                <Users size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-lg font-medium text-slate-900 mb-1">Queue is empty</p>
                <p>You have no appointments scheduled for today.</p>
              </div>
            )}
          </div>

          {/* Pending Reports */}
          <div className="flex items-center justify-between pt-4">
            <h2 className="text-xl font-bold text-slate-900">Pending Reports</h2>
            <Link to="/doctor/reports" className="text-sm text-blue-600 font-medium hover:underline">Go to Reports</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pendingReports.slice(0, 4).map((report) => (
              <div key={report.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-300 cursor-pointer transition-colors" onClick={() => navigate('/doctor/reports')}>
                <div className="flex justify-between items-start mb-3">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                    <FileText size={20} />
                  </div>
                  <span className="px-2 py-1 bg-amber-50 text-amber-700 text-xs font-medium rounded-md border border-amber-200">Awaiting Review</span>
                </div>
                <h4 className="font-bold text-slate-900">Report #{report.id}</h4>
                <p className="text-sm text-slate-500 mt-1">{patientName(report)} - Uploaded {formatDateTime(report.created_at, 'MMM d', 'Recently')}</p>
              </div>
            ))}
            {pendingReports.length === 0 && (
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 text-sm text-slate-500">
                No pending reports.
              </div>
            )}
          </div>

        </div>

        {/* Right Column */}
        <div className="space-y-8">
          
          {/* Follow-Ups */}
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">Follow-Up Patients</h2>
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
              <div className="space-y-4">
                {followUps.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 cursor-pointer" onClick={() => navigate('/doctor/follow-ups')}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center font-bold">
                        {patientInitial(item)}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">{patientName(item)}</h4>
                        <p className="text-xs text-slate-500 font-medium">{item.status} follow-up</p>
                      </div>
                    </div>
                    <ArrowRight size={16} className="text-slate-400" />
                  </div>
                ))}
                {followUps.length === 0 && <p className="text-sm text-slate-500">No active follow-ups.</p>}
                <Link to="/doctor/follow-ups" className="block text-center text-sm font-medium text-blue-600 hover:underline pt-2 border-t border-slate-100">
                  View All Follow-Ups
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Insights */}
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">System Insights</h2>
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="mt-1 w-2 h-2 rounded-full bg-blue-500 shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">AI Triage Active</h4>
                    <p className="text-xs text-slate-500 mt-1">MedFlow AI is currently pre-screening patients before they appear in your queue.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="mt-1 w-2 h-2 rounded-full bg-teal-500 shrink-0 shadow-[0_0_8px_rgba(20,184,166,0.8)]"></div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Report Analysis Ready</h4>
                    <p className="text-xs text-slate-500 mt-1">All new patient lab reports will be automatically summarized by the AI.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </DoctorLayout>
  );
}
