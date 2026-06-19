import React, { useState, useEffect } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { Calendar as CalendarIcon, List, AlertTriangle, ArrowRight, Filter } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { doctorAPI } from '@/api/client';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDateTime, getAppointmentDate, toDate } from '@/lib/dates';

export default function Appointments() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const [filter, setFilter] = useState('All');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await doctorAPI.getQueue();
      setAppointments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAppointments = () => {
    if (filter === 'Today') return appointments.filter(a => {
      const date = toDate(getAppointmentDate(a));
      return date && date.toDateString() === new Date().toDateString();
    });
    if (filter === 'Upcoming') return appointments.filter(a => {
      const date = toDate(getAppointmentDate(a));
      return date && date > new Date();
    });
    if (filter === 'Completed') return appointments.filter(a => a.status === 'completed');
    if (filter === 'Cancelled') return appointments.filter(a => a.status === 'cancelled');
    if (filter === 'High Priority') return appointments.filter(a => a.reason.toLowerCase().includes('pain') || a.reason.toLowerCase().includes('severe'));
    return appointments;
  };

  const filteredData = getFilteredAppointments();

  const isHighPriority = (reason) => {
    return (reason || '').toLowerCase().includes('pain') || (reason || '').toLowerCase().includes('severe');
  };

  const getPatientName = (appt) => appt.patient_name || `Patient #${appt.patient_id}`;
  const getPatientInitial = (appt) => (appt.patient_name || String(appt.patient_id || 'P')).trim().charAt(0).toUpperCase();

  return (
    <DoctorLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Appointments</h1>
          <p className="text-slate-500">Manage your patient appointments and schedules.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-white border border-slate-200 p-1 rounded-xl flex shadow-sm">
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors ${viewMode === 'list' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <List size={16} /> <span className="hidden sm:inline">List</span>
            </button>
            <button 
              onClick={() => setViewMode('calendar')}
              className={`p-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors ${viewMode === 'calendar' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <CalendarIcon size={16} /> <span className="hidden sm:inline">Calendar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex overflow-x-auto pb-4 mb-4 gap-2 scrollbar-hide">
        <div className="flex items-center text-slate-400 mr-2"><Filter size={18} /></div>
        {['All', 'Today', 'Upcoming', 'Completed', 'Cancelled', 'High Priority'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors border ${
              filter === f 
                ? 'bg-slate-900 text-white border-slate-900 shadow-md' 
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'list' ? (
          <motion.div key="list" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}}>
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-slate-500">Loading appointments...</div>
              ) : filteredData.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {filteredData.map((appt) => {
                    const priority = isHighPriority(appt.reason);
                    return (
                      <div key={appt.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-slate-50 transition-colors">
                        <div className="flex items-start md:items-center gap-5">
                          <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg border ${priority ? 'bg-red-50 text-red-600 border-red-100' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                            {getPatientInitial(appt)}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-3 mb-1">
                              <h4 className="font-bold text-slate-900 text-lg">{getPatientName(appt)}</h4>
                              {appt.patient_name && <span className="text-xs text-slate-500">ID #{appt.patient_id}</span>}
                              <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold uppercase tracking-wider border ${
                                appt.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' : 
                                appt.status === 'cancelled' ? 'bg-slate-100 text-slate-500 border-slate-200' : 
                                'bg-blue-50 text-blue-700 border-blue-200'
                              }`}>
                                {appt.status}
                              </span>
                              {priority && (
                                <span className="flex items-center gap-1 px-2.5 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-semibold uppercase tracking-wider">
                                  <AlertTriangle size={12} /> High Priority
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-slate-500 mb-2">
                              {formatDateTime(getAppointmentDate(appt), 'EEEE, MMMM d, yyyy - h:mm a')}
                            </div>
                            <div className="bg-slate-100/50 p-3 rounded-lg border border-slate-100 text-sm text-slate-700 max-w-2xl">
                              <span className="font-semibold text-slate-900">Symptoms:</span> {appt.reason}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3 md:flex-col md:items-end w-full md:w-auto mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                           <button 
                            onClick={() => navigate(`/doctor/appointments/${appt.id}`)}
                            className="flex-1 md:flex-none px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                          >
                            View Case <ArrowRight size={16} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-16 text-center text-slate-500">
                  <CalendarIcon size={48} className="mx-auto text-slate-300 mb-4 opacity-50" />
                  <p className="text-lg font-medium text-slate-900 mb-1">No appointments found</p>
                  <p>Try changing your filter criteria.</p>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div key="calendar" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}}>
             {/* Mock Calendar View for visual demonstration */}
             <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
               <h3 className="text-lg font-bold mb-6 text-center">{format(new Date(), 'MMMM yyyy')}</h3>
               <div className="grid grid-cols-7 gap-4 mb-4 text-center font-medium text-slate-500 text-sm">
                 <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
               </div>
               <div className="grid grid-cols-7 gap-4 text-center">
                 {/* Empty days padding */}
                 <div className="p-4 rounded-xl border border-transparent"></div>
                 <div className="p-4 rounded-xl border border-transparent"></div>
                 
                 {/* Real days mock */}
                 {[...Array(30)].map((_, i) => {
                   const day = i + 1;
                   const hasAppt = filteredData.some(a => toDate(getAppointmentDate(a))?.getDate() === day);
                   return (
                     <div key={day} className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                       day === new Date().getDate() ? 'bg-slate-900 text-white border-slate-900' : 
                       hasAppt ? 'bg-blue-50 border-blue-100 text-blue-900 font-bold hover:bg-blue-100' : 
                       'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                     }`}>
                       {day}
                       {hasAppt && <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mx-auto mt-1"></div>}
                     </div>
                   )
                 })}
               </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </DoctorLayout>
  );
}
