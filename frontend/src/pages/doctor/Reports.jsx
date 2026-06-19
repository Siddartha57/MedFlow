import React, { useEffect, useState } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { AlertTriangle, Brain, CheckCircle2, ChevronRight, ExternalLink, FileText, Pill } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { reportAPI } from '@/api/client';
import { formatDateTime } from '@/lib/dates';

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await reportAPI.list();
      setReports(res.data);
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (report) => {
    setSelectedReport(report);
    setSummary(null);
    if (report.doctor_summary) {
      await fetchClinicalSummary(report.id);
    }
  };

  const fetchClinicalSummary = async (reportId) => {
    try {
      const res = await reportAPI.clinicalSummary(reportId);
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to load clinical summary', err);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedReport) return;
    setAnalyzing(true);
    try {
      const res = await reportAPI.analyze(selectedReport.id);
      setSelectedReport(res.data);
      setReports(current => current.map(report => report.id === res.data.id ? res.data : report));
      await fetchClinicalSummary(res.data.id);
    } catch (err) {
      console.error('Failed to analyze report', err);
      alert('Failed to analyze report.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleViewReportFile = async (report, event) => {
    event?.stopPropagation();
    const popup = window.open('', '_blank');
    try {
      const res = await reportAPI.file(report.id);
      const fileUrl = window.URL.createObjectURL(res.data);
      if (popup) {
        popup.location.href = fileUrl;
      } else {
        window.open(fileUrl, '_blank');
      }
      setTimeout(() => window.URL.revokeObjectURL(fileUrl), 60000);
    } catch (err) {
      if (popup) popup.close();
      console.error('Failed to open report file', err);
      alert('Unable to open the report file.');
    }
  };

  const patientName = (report) => report.patient_name || `Patient #${report.patient_id}`;

  return (
    <DoctorLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Report Analysis</h1>
          <p className="text-slate-500">Review patient documents and AI-generated summaries from the database.</p>
        </div>
      </div>

      {!selectedReport ? (
        <div className="grid gap-4">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-slate-500">Loading reports...</div>
          ) : reports.length > 0 ? reports.map(report => (
            <div key={report.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:border-slate-300 transition-colors">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
                  <FileText size={24} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-3 mb-1">
                    <h3 className="font-bold text-slate-900 text-lg">Report #{report.id}</h3>
                    <span className={`px-2 py-0.5 rounded-md text-xs font-semibold uppercase tracking-wider border ${
                      report.doctor_summary ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {report.doctor_summary ? 'Analyzed' : 'Awaiting Review'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">
                    {patientName(report)}
                    {report.appointment_id ? ` - Appointment #${report.appointment_id}` : ''}
                    {' - '}Uploaded {formatDateTime(report.created_at, 'PPP', 'Recently')}
                  </p>
                </div>
              </div>
              <div className="flex w-full md:w-auto flex-col sm:flex-row gap-3">
                <button
                  onClick={(event) => handleViewReportFile(report, event)}
                  className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                >
                  View Report <ExternalLink size={16} />
                </button>
                <button
                  onClick={() => handleSelect(report)}
                  className="px-6 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  Review <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center text-slate-500">
              <FileText size={48} className="mx-auto text-slate-300 mb-4" />
              No reports are linked to your appointments yet.
            </div>
          )}
        </div>
      ) : (
        <div>
          <button onClick={() => setSelectedReport(null)} className="mb-6 text-sm font-medium text-slate-500 hover:text-slate-900 flex items-center gap-2 transition-colors">
            <ChevronRight className="rotate-180" size={16} /> Back to Reports
          </button>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 min-h-[600px]">
            <div className="bg-slate-100 rounded-3xl border border-slate-200 p-8 flex flex-col">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="text-indigo-600 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold text-slate-900">Report #{selectedReport.id}</h2>
                    <p className="text-sm text-slate-500 truncate">{selectedReport.file_name || selectedReport.file_path}</p>
                  </div>
                </div>
                <button
                  onClick={(event) => handleViewReportFile(selectedReport, event)}
                  className="shrink-0 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
                >
                  View Report <ExternalLink size={16} />
                </button>
              </div>
              <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-8 text-slate-500 flex flex-col items-center justify-center text-center gap-4">
                <FileText size={56} className="text-indigo-200" />
                <div>
                  <p className="font-medium text-slate-700 mb-1">Open the uploaded document</p>
                  <p className="text-sm text-slate-500">Use the button below to view the original report file in a new tab.</p>
                </div>
                <button
                  onClick={(event) => handleViewReportFile(selectedReport, event)}
                  className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors flex items-center gap-2"
                >
                  View Report <ExternalLink size={16} />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2"><Brain size={20} /> AI Analysis</h2>
                  <p className="text-blue-100 text-xs mt-0.5">MedFlow Report Analysis Agent</p>
                </div>
                {!selectedReport.doctor_summary && (
                  <span className="px-3 py-1 bg-amber-500/20 text-amber-100 border border-amber-400/30 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle size={14} /> Pending
                  </span>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {selectedReport.doctor_summary ? (
                  <>
                    <div>
                      <h3 className="text-slate-900 font-bold mb-3 flex items-center gap-2">
                        <CheckCircle2 size={18} className="text-indigo-500" /> Doctor Summary
                      </h3>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-slate-700 text-sm leading-relaxed">
                        {selectedReport.doctor_summary}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-slate-900 font-bold mb-3">Patient-Friendly Summary</h3>
                      <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 text-blue-900 text-sm leading-relaxed">
                        {selectedReport.patient_summary}
                      </div>
                    </div>
                    {summary && (
                      <div>
                        <h3 className="text-slate-900 font-bold mb-3">Clinical Summary</h3>
                        <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 text-indigo-900 text-sm leading-relaxed whitespace-pre-wrap">
                          {summary.doctor_ready_summary}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-12">
                    <Brain size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500 mb-6">This report has not been analyzed yet.</p>
                    <button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="px-6 py-3 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 disabled:opacity-60"
                    >
                      {analyzing ? 'Analyzing...' : 'Analyze Report'}
                    </button>
                  </div>
                )}
              </div>
              
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 shrink-0">
                <button
                  onClick={() => selectedReport.appointment_id ? navigate(`/doctor/prescriptions/create?appointmentId=${selectedReport.appointment_id}`) : alert('This report is not linked to an appointment.')}
                  className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors shadow-sm flex items-center gap-2"
                >
                  <Pill size={16} /> Create Prescription
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DoctorLayout>
  );
}
