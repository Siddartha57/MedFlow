import React, { useState, useEffect } from 'react';
import { PatientLayout } from '@/components/layout/PatientLayout';
import { ActivitySquare, RefreshCw, Send, CheckCircle2 } from 'lucide-react';
import { appointmentAPI, followupAPI } from '@/api/client';
import { formatDateTime } from '@/lib/dates';

export default function FollowUps() {
  const [followups, setFollowups] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [medicationCompleted, setMedicationCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const fetchFollowUps = async () => {
    try {
      const [followupsRes, appointmentsRes] = await Promise.all([
        followupAPI.list(),
        appointmentAPI.list()
      ]);
      setFollowups(followupsRes.data);
      setAppointments(appointmentsRes.data);
      if (!selectedAppointmentId && appointmentsRes.data.length > 0) {
        setSelectedAppointmentId(String(appointmentsRes.data[0].id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!feedback) return;
    setSubmitting(true);
    try {
      await followupAPI.create({
        appointment_id: selectedAppointmentId ? Number(selectedAppointmentId) : null,
        recovery_feedback: feedback,
        medication_completed: medicationCompleted
      });
      setFeedback('');
      setMedicationCompleted(false);
      fetchFollowUps(); // Refresh list
    } catch (err) {
      console.error(err);
      alert('Failed to submit follow-up');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PatientLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Recovery Tracker</h1>
        <p className="text-slate-500">Track your progress and submit daily updates to your doctor.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* New Follow-Up Form */}
        <div className="lg:col-span-1">
          <div className="glass-card p-6 rounded-3xl sticky top-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-orange-100 text-orange-600 p-2.5 rounded-xl"><RefreshCw size={20} /></div>
              <h2 className="text-xl font-bold">Daily Update</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Related appointment</label>
                <select
                  value={selectedAppointmentId}
                  onChange={e => setSelectedAppointmentId(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none bg-white"
                >
                  <option value="">Latest appointment</option>
                  {appointments.map(appt => (
                    <option key={appt.id} value={appt.id}>
                      {appt.doctor_name || 'Assigned doctor'} - {formatDateTime(appt.scheduled_at, 'MMM d, h:mm a')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">How are you feeling today?</label>
                <textarea 
                  required
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  rows="4"
                  placeholder="Describe your current symptoms or improvements..."
                  className="w-full p-4 rounded-xl border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none resize-none"
                ></textarea>
              </div>
              
              <label className="flex items-start gap-3 p-4 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                <input 
                  type="checkbox" 
                  checked={medicationCompleted}
                  onChange={e => setMedicationCompleted(e.target.checked)}
                  className="mt-1 w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                />
                <div>
                  <span className="block text-sm font-medium text-slate-900">Medication Completed</span>
                  <span className="block text-xs text-slate-500 mt-0.5">I have taken all prescribed medicines for today.</span>
                </div>
              </label>

              <button 
                type="submit" 
                disabled={submitting || !feedback}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3.5 rounded-xl font-medium transition-all shadow-md shadow-orange-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? 'Submitting...' : 'Send Update'} 
                {!submitting && <Send size={18} />}
              </button>
            </form>
          </div>
        </div>

        {/* Timeline */}
        <div className="lg:col-span-2">
          <h3 className="text-xl font-bold text-slate-900 mb-6">Recovery Timeline</h3>
          
          <div className="glass-card p-8 rounded-3xl relative">
            {!loading && followups.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <ActivitySquare size={48} className="mx-auto text-slate-300 mb-4 opacity-50" />
                <p>No follow-up updates recorded yet.</p>
                <p className="text-sm mt-1">Submit your first update using the form.</p>
              </div>
            ) : (
              <div className="relative border-l-2 border-slate-200 ml-4 space-y-10 py-4">
                {followups.map((item, i) => (
                  <div key={item.id} className="relative pl-8">
                    {/* Timeline Dot */}
                    <div className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full border-4 border-white ${item.status === 'completed' ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2 gap-2">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        Day {followups.length - i}
                        {item.medication_completed && (
                          <span className="flex items-center text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                            <CheckCircle2 size={12} className="mr-1" /> Meds Taken
                          </span>
                        )}
                      </div>
                      <span className="text-sm text-slate-500">{formatDateTime(item.created_at || new Date(), 'PPp', 'Recently')}</span>
                    </div>
                    
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-slate-700 text-sm">
                      "{item.recovery_feedback}"
                    </div>
                    
                    {item.doctor_notes && (
                      <div className="mt-3 bg-blue-50/50 p-3 rounded-lg border border-blue-100 text-blue-800 text-sm flex gap-2">
                        <span className="font-semibold shrink-0">Dr. Note:</span>
                        <span>{item.doctor_notes}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </PatientLayout>
  );
}
