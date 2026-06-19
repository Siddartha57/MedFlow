import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PatientLayout } from '@/components/layout/PatientLayout';
import { FileText, UploadCloud, ChevronDown, CheckCircle2, ShieldAlert, TestTube2, Clock, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { diagnosticAPI, reportAPI } from '@/api/client';
import { format } from 'date-fns';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadingTestId, setUploadingTestId] = useState(null);
  const [analyzing, setAnalyzing] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const testFileInputs = useRef({});

  useEffect(() => {
    fetchReportsAndTests();
  }, []);

  const reportsByTestId = useMemo(() => {
    return reports.reduce((acc, report) => {
      if (report.diagnostic_test_id) {
        acc[report.diagnostic_test_id] = report;
      }
      return acc;
    }, {});
  }, [reports]);

  const fetchReportsAndTests = async () => {
    setLoading(true);
    try {
      const [reportsRes, testsRes] = await Promise.all([
        reportAPI.list(),
        diagnosticAPI.list(),
      ]);
      setReports(reportsRes.data);
      setTests(testsRes.data);
    } catch (err) {
      console.error('Failed to load reports and diagnostic tests', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await reportAPI.upload(formData);
      setReports([res.data, ...reports]);
    } catch (err) {
      console.error(err);
      alert('Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleTestReportUpload = async (test, e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingTestId(test.id);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('diagnostic_test_id', test.id);
    if (test.appointment_id) {
      formData.append('appointment_id', test.appointment_id);
    }

    try {
      const res = await reportAPI.upload(formData);
      setReports(prev => [res.data, ...prev.filter(report => report.id !== res.data.id)]);
      setTests(prev => prev.map(item => item.id === test.id ? { ...item, status: res.data.diagnostic_test_status || 'completed' } : item));
      setExpandedId(res.data.id);
    } catch (err) {
      console.error(err);
      alert('Upload failed');
    } finally {
      setUploadingTestId(null);
      e.target.value = '';
    }
  };

  const handleAnalyze = async (id, e) => {
    e.stopPropagation();
    setAnalyzing(prev => ({...prev, [id]: true}));
    try {
      const res = await reportAPI.analyze(id);
      setReports(reports.map(r => r.id === id ? { ...r, ...res.data } : r));
      setExpandedId(id);
    } catch (err) {
      console.error(err);
      alert('Analysis failed');
    } finally {
      setAnalyzing(prev => ({...prev, [id]: false}));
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

  return (
    <PatientLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Medical Reports</h1>
        <p className="text-slate-500">View doctor-requested tests and upload lab results or scans for AI analysis.</p>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 border border-slate-200 text-slate-500 mb-8">Loading reports and requested tests...</div>
      ) : (
        <div className="glass-card rounded-3xl p-6 mb-8 border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <TestTube2 className="text-indigo-600" size={22} /> Requested Tests
              </h2>
              <p className="text-sm text-slate-500 mt-1">Tests ordered by your doctor will appear here.</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
              {tests.length} total
            </span>
          </div>

          <div className="space-y-3">
            {tests.length > 0 ? tests.map(test => {
              const linkedReport = reportsByTestId[test.id];
              const isCompleted = test.status === 'completed' || Boolean(linkedReport);
              return (
                <div key={test.id} className="border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCompleted ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>
                      {isCompleted ? <CheckCircle2 size={20} /> : <Clock size={20} />}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{test.test_name}</h3>
                      <p className="text-sm text-slate-500">
                        Requested by {test.ordered_by_doctor_name || 'your doctor'}
                        {test.created_at ? ` on ${format(new Date(test.created_at), 'PP')}` : ''}
                      </p>
                      <p className={`text-xs font-bold uppercase tracking-wide mt-1 ${isCompleted ? 'text-green-700' : 'text-amber-700'}`}>
                        {isCompleted ? 'Report uploaded' : 'Awaiting report upload'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {linkedReport ? (
                      <button
                        onClick={(event) => handleViewReportFile(linkedReport, event)}
                        className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors"
                      >
                        View Report <ExternalLink size={15} className="inline ml-1" />
                      </button>
                    ) : (
                      <>
                        <input
                          ref={node => {
                            if (node) testFileInputs.current[test.id] = node;
                          }}
                          type="file"
                          onChange={(e) => handleTestReportUpload(test, e)}
                          disabled={uploadingTestId === test.id}
                          className="hidden"
                          accept=".pdf,.png,.jpg,.jpeg,.txt"
                        />
                        <button
                          onClick={() => testFileInputs.current[test.id]?.click()}
                          disabled={uploadingTestId === test.id}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                        >
                          {uploadingTestId === test.id ? 'Uploading...' : 'Upload Result'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-10 text-slate-500 border border-dashed border-slate-200 rounded-2xl">
                <TestTube2 size={42} className="mx-auto text-slate-300 mb-3" />
                <p>No diagnostic tests requested by your doctor yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Zone */}
      <div className="glass-card rounded-3xl p-10 mb-8 border-2 border-dashed border-blue-200 bg-blue-50/30 text-center relative hover:bg-blue-50/50 transition-colors">
        <input 
          type="file" 
          onChange={handleFileUpload} 
          disabled={uploading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          accept=".pdf,.png,.jpg,.jpeg,.txt"
        />
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
          {uploading ? <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div> : <UploadCloud size={32} />}
        </div>
        <h3 className="text-lg font-semibold text-slate-800 mb-1">
          {uploading ? 'Uploading Document...' : 'Upload General Report'}
        </h3>
        <p className="text-slate-500 text-sm">
          {uploading ? 'Please wait while we securely process your file.' : 'Use this for reports not linked to a specific requested test. Supported formats: PDF, Images, Text.'}
        </p>
      </div>

      {/* Reports List */}
      <div className="space-y-4">
        {reports.map(report => (
          <div key={report.id} className="glass-card rounded-2xl overflow-hidden border border-slate-200">
            {/* Header */}
            <div 
              onClick={() => setExpandedId(expandedId === report.id ? null : report.id)}
              className="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Report #{report.id}</h4>
                  <p className="text-xs text-slate-500">
                    {report.diagnostic_test_name ? `${report.diagnostic_test_name} - ` : ''}
                    Uploaded on {report.created_at ? format(new Date(report.created_at), 'PP') : format(new Date(), 'PP')}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <button
                  onClick={(e) => handleViewReportFile(report, e)}
                  className="px-4 py-1.5 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200 transition-colors flex items-center gap-1.5"
                >
                  View Report <ExternalLink size={14} />
                </button>
                {report.patient_summary ? (
                  <span className="flex items-center gap-1.5 text-xs font-medium px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full">
                    <CheckCircle2 size={14} /> Analyzed
                  </span>
                ) : (
                  <button 
                    onClick={(e) => handleAnalyze(report.id, e)}
                    disabled={analyzing[report.id]}
                    className="px-4 py-1.5 bg-primary text-white text-sm font-medium rounded-lg shadow-sm hover:bg-blue-700 disabled:opacity-50"
                  >
                    {analyzing[report.id] ? 'Analyzing...' : 'Analyze with AI'}
                  </button>
                )}
                <ChevronDown size={20} className={`text-slate-400 transition-transform ${expandedId === report.id ? 'rotate-180' : ''}`} />
              </div>
            </div>

            {/* Expanded Content */}
            <AnimatePresence>
              {expandedId === report.id && report.patient_summary && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-slate-100 bg-slate-50"
                >
                  <div className="p-6">
                    <div className="flex items-start gap-3 mb-6">
                      <div className="mt-1 text-primary"><CheckCircle2 size={20} /></div>
                      <div>
                        <h5 className="font-medium text-slate-900 mb-1">AI Explanation</h5>
                        <p className="text-slate-600 text-sm leading-relaxed">{report.patient_summary}</p>
                      </div>
                    </div>
                    {/* Add visual risk indicators if abnormalities found (mocked logic here) */}
                    {report.patient_summary.toLowerCase().includes('abnormal') && (
                      <div className="flex items-start gap-3 bg-amber-50 p-4 rounded-xl border border-amber-200">
                        <div className="mt-0.5 text-amber-600"><ShieldAlert size={18} /></div>
                        <div>
                          <h5 className="font-medium text-amber-900 mb-1">Attention Needed</h5>
                          <p className="text-amber-700 text-sm">Some values appear outside normal ranges. Please discuss this with your doctor during your next visit.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
        {reports.length === 0 && !uploading && (
           <div className="text-center py-16 text-slate-500">
             <FileText size={48} className="mx-auto text-slate-300 mb-4 opacity-50" />
             <p>No reports uploaded yet.</p>
           </div>
        )}
      </div>
    </PatientLayout>
  );
}
