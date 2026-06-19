import React, { useEffect, useState } from 'react';
import { PatientLayout } from '@/components/layout/PatientLayout';
import { AlertTriangle, Pill, Download, CalendarCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { prescriptionAPI } from '@/api/client';
import { formatDateTime } from '@/lib/dates';

export default function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState({});

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      const res = await prescriptionAPI.list();
      setPrescriptions(res.data);
    } catch (err) {
      console.error('Failed to fetch prescriptions', err);
    } finally {
      setLoading(false);
    }
  };

  const getMedicationItems = (prescription) => {
    if (Array.isArray(prescription.medication_items) && prescription.medication_items.length > 0) {
      return prescription.medication_items;
    }
    if (!prescription.medications) return ['Prescribed medications'];
    try {
      const parsed = JSON.parse(prescription.medications);
      const meds = Array.isArray(parsed?.medications) ? parsed.medications : [];
      const items = meds.map((med) => {
        if (typeof med === 'string') return med;
        if (med.raw_text) return med.raw_text;
        const title = [med.name, med.dosage].filter(Boolean).join(' ');
        const detail = [med.frequency || med.timing, med.duration].filter(Boolean).join(', ');
        return [title, detail, med.notes].filter(Boolean).join(' - ');
      }).filter(Boolean);
      if (items.length > 0) return items;
    } catch {
      // Stored value is plain text from an older row.
    }
    return String(prescription.medications).split(';').map(item => item.trim()).filter(Boolean);
  };

  const handleDownload = async (id) => {
    setDownloading(prev => ({...prev, [id]: true}));
    try {
      const res = await prescriptionAPI.downloadPDF(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `prescription-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error(err);
      alert('Failed to download PDF');
    } finally {
      setDownloading(prev => ({...prev, [id]: false}));
    }
  };

  return (
    <PatientLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Prescriptions</h1>
        <p className="text-slate-500">View and download your digital prescriptions.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full py-16 text-center border-2 border-dashed border-slate-200 rounded-3xl text-slate-500">
            Loading prescriptions...
          </div>
        ) : prescriptions.length > 0 ? prescriptions.map((prescription, i) => (
          <motion.div 
            key={prescription.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-6 rounded-3xl relative overflow-hidden"
          >
            {/* MedFlow Watermark */}
            <div className="absolute -right-6 -top-6 text-slate-100 opacity-50 rotate-12">
              <Pill size={120} />
            </div>
            
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{prescription.doctor_name || 'Your doctor'}</h3>
                  <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-1">
                    <CalendarCheck size={14} />
                    {formatDateTime(prescription.created_at || new Date(), 'MMMM d, yyyy', 'Recently')}
                  </div>
                </div>
                <button 
                  onClick={() => handleDownload(prescription.id)}
                  disabled={downloading[prescription.id]}
                  className="p-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors disabled:opacity-50"
                  title="Download PDF"
                >
                  {downloading[prescription.id] ? <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div> : <Download size={20} />}
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Medications</h4>
                  <ul className="space-y-2">
                    {getMedicationItems(prescription).map((item, index) => (
                      <li key={index} className="flex gap-2 text-sm text-slate-800 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <span className="mt-0.5 text-blue-500"><Pill size={14} /></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {prescription.llm_status === 'fallback' && (
                  <div className="flex gap-2 text-sm text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-100">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <p>{prescription.llm_message || 'AI response was unavailable, so saved prescription data is shown.'}</p>
                  </div>
                )}
                
                {prescription.instructions && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Instructions</h4>
                    <p className="text-sm text-slate-700 bg-amber-50 p-3 rounded-xl border border-amber-100">
                      {prescription.instructions}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )) : (
          <div className="col-span-full py-16 text-center border-2 border-dashed border-slate-200 rounded-3xl">
             <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
               <Pill size={40} />
             </div>
             <h3 className="text-lg font-medium text-slate-900 mb-1">No Prescriptions Found</h3>
             <p className="text-slate-500">Your doctor hasn't prescribed any medications yet.</p>
          </div>
        )}
      </div>
    </PatientLayout>
  );
}
