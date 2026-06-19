import React, { useEffect, useState } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { AlertCircle, ArrowRight, CheckCircle2, RefreshCw, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { followupAPI } from '@/api/client';
import { formatDateTime } from '@/lib/dates';

export default function FollowUps() {
  const navigate = useNavigate();
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const fetchFollowUps = async () => {
    try {
      const res = await followupAPI.list();
      setFollowUps(res.data);
    } catch (err) {
      console.error('Failed to load follow-ups', err);
    } finally {
      setLoading(false);
    }
  };

  const statusLabel = (item) => {
    if (item.status === 'completed') return 'Completed';
    return item.medication_completed ? 'On Track' : 'Needs Review';
  };

  const patientName = (item) => item.patient_name || `Patient #${item.patient_id}`;

  return (
    <DoctorLayout>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Follow-Up Management</h1>
          <p className="text-slate-500">Monitor recovery progress and medication compliance from patient submissions.</p>
        </div>
      </div>

      <div className="grid gap-6">
        {loading ? (
          <div className="bg-white p-8 rounded-3xl border border-slate-200 text-slate-500">Loading follow-ups...</div>
        ) : followUps.length > 0 ? followUps.map(item => {
          const label = statusLabel(item);
          const good = label === 'On Track' || label === 'Completed';
          return (
            <div key={item.id} className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex flex-col lg:flex-row gap-8">
                <div className="lg:w-1/3 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-xl border border-slate-200">
                        {item.patient_name ? item.patient_name.trim().charAt(0).toUpperCase() : <User size={22} />}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-lg">{patientName(item)}</h3>
                        <p className="text-sm text-slate-500">
                          {item.appointment_id ? `Appointment #${item.appointment_id}` : 'No appointment linked'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border ${
                      good ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {good ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Medication</p>
                      <p className={`text-lg font-bold ${item.medication_completed ? 'text-green-600' : 'text-amber-600'}`}>
                        {item.medication_completed ? 'Completed' : 'Pending'}
                      </p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Submitted</p>
                      <p className="text-sm font-bold text-slate-900">{formatDateTime(item.created_at, 'MMM d, h:mm a', 'Recently')}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-900 mb-2">Latest Patient Update:</p>
                    <p className="text-sm text-slate-600 italic bg-slate-50 p-3 rounded-xl border border-slate-100 border-l-4 border-l-indigo-400">
                      "{item.recovery_feedback || 'No feedback provided.'}"
                    </p>
                  </div>
                </div>

                <div className="lg:w-2/3 lg:border-l border-slate-100 lg:pl-8 flex flex-col justify-center">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="font-bold text-slate-900">Recovery Status</h4>
                    <span className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-lg capitalize">{item.status}</span>
                  </div>
                  
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-xs text-slate-500 font-semibold uppercase">Feedback</p>
                      <p className="mt-2 text-sm text-slate-800 line-clamp-3">{item.recovery_feedback || 'No feedback yet.'}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-xs text-slate-500 font-semibold uppercase">Medication</p>
                      <p className="mt-2 text-sm text-slate-800">{item.medication_completed ? 'Patient marked completed' : 'Patient has not completed medication'}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-xs text-slate-500 font-semibold uppercase">Action</p>
                      <p className="mt-2 text-sm text-slate-800">{good ? 'Continue monitoring' : 'Review recommended'}</p>
                    </div>
                  </div>
                  
                  <div className="mt-8 flex justify-end">
                    <button
                      onClick={() => item.appointment_id ? navigate(`/doctor/appointments/${item.appointment_id}`) : alert('This follow-up is not linked to an appointment.')}
                      className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors flex items-center gap-2"
                    >
                      Review Case <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        }) : (
          <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-200 text-center text-slate-500">
            <RefreshCw size={48} className="mx-auto text-slate-300 mb-4" />
            No patient follow-ups are linked to your appointments yet.
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
