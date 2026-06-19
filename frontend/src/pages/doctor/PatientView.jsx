import React, { useEffect, useState } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { FileText, Pill, AlertTriangle, Clock, ArrowLeft, Brain, History, TestTube2, X, User, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { agentAPI, appointmentAPI, diagnosticAPI, reportAPI } from '@/api/client';
import { AgentPane } from '@/components/consultation/AgentPane';
import { formatDateTime } from '@/lib/dates';

export default function PatientView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('summary');
  const [showTestModal, setShowTestModal] = useState(false);
  const [testRequest, setTestRequest] = useState('');
  const [appointment, setAppointment] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingTest, setSubmittingTest] = useState(false);

  useEffect(() => {
    fetchCase();
  }, [id]);

  const fetchCase = async () => {
    setLoading(true);
    try {
      const [appointmentRes, logsRes] = await Promise.all([
        appointmentAPI.get(id),
        agentAPI.getLogs(id).catch(() => ({ data: [] })),
      ]);
      setAppointment(appointmentRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      console.error('Failed to load patient case', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestRequest = async (e) => {
    e.preventDefault();
    if (!testRequest) return;
    setSubmittingTest(true);
    try {
      await diagnosticAPI.order({ appointment_id: Number(id), test_name: testRequest });
      setShowTestModal(false);
      setTestRequest('');
      await fetchCase();
    } catch (err) {
      console.error('Failed to request diagnostic test', err);
      alert('Failed to request diagnostic test.');
    } finally {
      setSubmittingTest(false);
    }
  };

  const handleAnalyzeReport = async (reportId) => {
    try {
      await reportAPI.analyze(reportId);
      await fetchCase();
    } catch (err) {
      console.error('Failed to analyze report', err);
      alert('Failed to analyze report.');
    }
  };

  const patient = appointment?.patient;
  const history = appointment?.patient_history;
  const reports = appointment?.reports || [];
  const diagnosticTests = appointment?.diagnostic_tests || [];
  const highPriority = (appointment?.reason || '').toLowerCase().includes('pain') || (appointment?.reason || '').toLowerCase().includes('severe');

  if (loading) {
    return (
      <DoctorLayout>
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-slate-500">Loading patient case...</div>
      </DoctorLayout>
    );
  }

  if (!appointment) {
    return (
      <DoctorLayout>
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Appointment not found</h1>
          <button onClick={() => navigate('/doctor/appointments')} className="text-blue-600 font-medium">Back to appointments</button>
        </div>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-200 rounded-xl transition-colors bg-slate-100 text-slate-600">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Patient Case #{appointment.id}</h1>
            <p className="text-sm text-slate-500">{formatDateTime(appointment.scheduled_at, 'PPp')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={() => setShowTestModal(true)}
            className="flex-1 sm:flex-none px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-xl font-medium transition-colors text-sm flex items-center justify-center gap-2"
          >
            <TestTube2 size={16} /> Request Lab Test
          </button>
          <button 
            onClick={() => navigate(`/doctor/prescriptions/create?appointmentId=${appointment.id}`)}
            className="flex-1 sm:flex-none px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl font-medium transition-colors text-sm flex items-center justify-center gap-2"
          >
            <Pill size={16} /> Prescribe
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-2xl border border-slate-200">
                {(patient?.name || patient?.email || 'P').charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{patient?.name || `Patient #${appointment.patient_id}`}</h2>
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 mt-1">
                  <span>ID: {patient?.patient_id || appointment.patient_id}</span>
                  <span>-</span>
                  <span>{patient?.email || 'No email'}</span>
                  {patient?.phone && <><span>-</span><span>{patient.phone}</span></>}
                </div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
              {appointment.status}
            </span>
          </div>

          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
            <Brain className="absolute -bottom-4 -right-4 text-white/5" size={120} />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold flex items-center gap-2"><Brain size={20} className="text-indigo-400" /> Case Summary</h2>
                {highPriority && (
                  <span className="px-3 py-1 bg-red-500/20 text-red-200 border border-red-400/30 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle size={14} /> High Priority
                  </span>
                )}
              </div>
              <p className="text-lg font-medium mb-2">{appointment.reason || 'No reason provided.'}</p>
              <p className="text-indigo-200 text-sm">Reports: {reports.length} - Tests: {diagnosticTests.length} - Agent Logs: {logs.length}</p>
            </div>
          </div>

          <div className="flex border-b border-slate-200 gap-6">
            {[
              ['summary', 'Medical History'],
              ['reports', 'Lab Reports'],
              ['tests', 'Diagnostic Tests'],
              ['agent', 'Agent Execution Logs'],
            ].map(([key, label]) => (
              <button key={key} onClick={() => setActiveTab(key)} className={`pb-3 font-medium text-sm transition-colors relative ${activeTab === key ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}>
                {label}
                {activeTab === key && <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 min-h-[300px]">
            <AnimatePresence mode="wait">
              {activeTab === 'summary' && (
                <motion.div key="summary" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    ['Past Diseases', history?.past_diseases],
                    ['Current Medications', history?.medications],
                    ['Allergies', history?.allergies],
                    ['Surgeries', history?.surgeries],
                    ['Family History', history?.family_history],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1"><History size={14}/> {label}</h4>
                      <div className="bg-slate-50 p-3 rounded-xl text-sm font-medium text-slate-800 border border-slate-100">{value || 'Not provided'}</div>
                    </div>
                  ))}
                </motion.div>
              )}
              
              {activeTab === 'reports' && (
                <motion.div key="reports" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} className="space-y-4">
                  {reports.length > 0 ? reports.map(report => (
                    <div key={report.id} className="border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-slate-900">Report #{report.id}</h4>
                        <p className="text-sm text-slate-500">{report.doctor_summary ? report.doctor_summary : 'Awaiting AI analysis'}</p>
                      </div>
                      {!report.doctor_summary && (
                        <button onClick={() => handleAnalyzeReport(report.id)} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm">Analyze</button>
                      )}
                    </div>
                  )) : (
                    <div className="text-center p-8 text-slate-500">
                      <FileText size={48} className="mx-auto text-slate-300 mb-4" />
                      <p>No lab reports uploaded for this appointment.</p>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'tests' && (
                <motion.div key="tests" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} className="space-y-4">
                  {diagnosticTests.length > 0 ? diagnosticTests.map(test => (
                    <div key={test.id} className="border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900">{test.test_name}</h4>
                        <p className="text-sm text-slate-500 capitalize">{test.status}</p>
                      </div>
                      <CheckCircle2 className="text-slate-300" />
                    </div>
                  )) : (
                    <div className="text-center p-8 text-slate-500">No diagnostic tests requested yet.</div>
                  )}
                </motion.div>
              )}

              {activeTab === 'agent' && (
                <motion.div key="agent" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}}>
                  <p className="text-sm text-slate-500 mb-4">Agent logs linked to this appointment.</p>
                  <div className="h-[400px] border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
                    <AgentPane
                      activeAgent={logs[0]?.agent_name || 'Manager Agent'}
                      agentStatus={logs.length ? 'completed' : 'idle'}
                      lastAction={logs.length ? `Loaded ${logs.length} agent log(s)` : 'No agent logs found for this appointment'}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2"><Clock size={20} className="text-indigo-500" /> Consultation Timeline</h3>
            <div className="relative pl-4 border-l-2 border-slate-100 space-y-6">
              {[
                ['Appointment Booked', formatDateTime(appointment.scheduled_at, 'MMM d, h:mm a'), 'completed'],
                ['Diagnostic Tests', `${diagnosticTests.length} requested`, diagnosticTests.length ? 'completed' : 'pending'],
                ['Reports', `${reports.length} uploaded`, reports.length ? 'completed' : 'pending'],
                ['Prescription', 'Create when ready', 'current'],
              ].map(([event, time, status]) => (
                <div key={event} className="relative">
                  <div className={`absolute -left-[25px] w-4 h-4 rounded-full border-2 border-white ${status === 'completed' ? 'bg-green-500' : status === 'current' ? 'bg-blue-500 ring-4 ring-blue-50' : 'bg-slate-200'}`}></div>
                  <h4 className={`text-sm font-bold ${status === 'pending' ? 'text-slate-400' : 'text-slate-900'}`}>{event}</h4>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">{time}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showTestModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center gap-2"><TestTube2 className="text-indigo-500"/> Request Diagnostic Test</h3>
                <button onClick={() => setShowTestModal(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
              </div>
              <form onSubmit={handleTestRequest} className="p-6 space-y-4">
                <select value={testRequest} onChange={(e) => setTestRequest(e.target.value)} required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                  <option value="" disabled>Select a test...</option>
                  <option value="CBC (Complete Blood Count)">CBC (Complete Blood Count)</option>
                  <option value="Lipid Profile">Lipid Profile</option>
                  <option value="ECG">ECG</option>
                  <option value="Chest X-Ray">Chest X-Ray</option>
                  <option value="MRI Brain">MRI Brain</option>
                  <option value="Custom Test">Custom / Other</option>
                </select>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setShowTestModal(false)} className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 font-medium rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
                  <button type="submit" disabled={submittingTest} className="flex-1 px-4 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-60">
                    {submittingTest ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DoctorLayout>
  );
}
