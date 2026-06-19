import React, { useEffect, useState } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Pill, Plus, X, FileSignature } from 'lucide-react';
import { doctorAPI, prescriptionAPI } from '@/api/client';
import { formatDateTime } from '@/lib/dates';

export default function PrescriptionCreate() {
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get('appointmentId');
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(appointmentId || '');
  const [meds, setMeds] = useState([{ name: '', dosage: '', timing: '', duration: '' }]);
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    if (appointmentId) setSelectedAppointmentId(appointmentId);
  }, [appointmentId]);

  const fetchAppointments = async () => {
    try {
      const res = await doctorAPI.getQueue();
      setAppointments(res.data.filter(item => item.status !== 'cancelled'));
    } catch (err) {
      console.error('Failed to load appointments', err);
    }
  };

  const getAppointmentLabel = (appt) => {
    const patient = appt.patient_name || `Patient ${appt.patient_id}`;
    const time = formatDateTime(appt.scheduled_at, 'MMM d, h:mm a');
    const reason = appt.reason ? ` - ${appt.reason}` : '';
    return `${patient} - ${time}${reason}`;
  };

  const handleAddMed = () => setMeds([...meds, { name: '', dosage: '', timing: '', duration: '' }]);
  
  const handleRemoveMed = (index) => {
    if (meds.length > 1) {
      setMeds(meds.filter((_, i) => i !== index));
    }
  };

  const handleChange = (index, field, value) => {
    const newMeds = [...meds];
    newMeds[index][field] = value;
    setMeds(newMeds);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAppointmentId) return;
    
    // Serialize meds to string as per current backend requirement
    const serializedMeds = meds.map(m => `${m.name} ${m.dosage}, ${m.timing} for ${m.duration}`).join('; ');
    
    setSubmitting(true);
    try {
      const res = await prescriptionAPI.create({
        appointment_id: parseInt(selectedAppointmentId),
        medication_details: serializedMeds,
        instructions
      });
      // Offer download
      const downloadRes = await prescriptionAPI.downloadPDF(res.data.id);
      const url = window.URL.createObjectURL(new Blob([downloadRes.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `prescription-${res.data.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      navigate(`/doctor/appointments/${selectedAppointmentId}`);
    } catch (err) {
      console.error(err);
      alert('Failed to generate prescription');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DoctorLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Create Prescription</h1>
        <p className="text-slate-500">{selectedAppointmentId ? 'Review the appointment and medication details before generating.' : 'Select an appointment to continue'}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Editor */}
        <div>
          <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <div className="mb-8">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Appointment</label>
              <select
                value={selectedAppointmentId}
                onChange={(e) => setSelectedAppointmentId(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800/20 focus:border-slate-800 outline-none"
              >
                <option value="">Select appointment...</option>
                {appointments.map(appt => (
                  <option key={appt.id} value={appt.id}>
                    {getAppointmentLabel(appt)}
                  </option>
                ))}
              </select>
              {appointments.length === 0 && (
                <p className="text-xs text-amber-600 mt-2">No active appointments found. Book or seed appointments first.</p>
              )}
            </div>
            <h2 className="text-lg font-bold mb-6 flex items-center gap-2"><Pill size={20} /> Medications</h2>
            
            <div className="space-y-6 mb-6">
              {meds.map((med, index) => (
                <div key={index} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 relative group">
                  <button type="button" onClick={() => handleRemoveMed(index)} className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-500 bg-white rounded-lg border border-slate-200 opacity-0 group-hover:opacity-100 transition-opacity">
                    <X size={14} />
                  </button>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-slate-500 mb-1">Medicine Name</label>
                      <input required type="text" value={med.name} onChange={(e)=>handleChange(index, 'name', e.target.value)} placeholder="e.g. Paracetamol" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-slate-800 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Dosage</label>
                      <input required type="text" value={med.dosage} onChange={(e)=>handleChange(index, 'dosage', e.target.value)} placeholder="e.g. 500mg" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-slate-800 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Duration</label>
                      <input required type="text" value={med.duration} onChange={(e)=>handleChange(index, 'duration', e.target.value)} placeholder="e.g. 3 days" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-slate-800 outline-none" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-slate-500 mb-1">Timing / Frequency</label>
                      <input required type="text" value={med.timing} onChange={(e)=>handleChange(index, 'timing', e.target.value)} placeholder="e.g. Twice daily after meals" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-slate-800 outline-none" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <button type="button" onClick={handleAddMed} className="w-full py-3 border-2 border-dashed border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-800 rounded-2xl text-sm font-medium transition-colors flex items-center justify-center gap-2 mb-8">
              <Plus size={16} /> Add Medication
            </button>

            <h2 className="text-lg font-bold mb-4">Additional Instructions</h2>
            <textarea 
              value={instructions} 
              onChange={e=>setInstructions(e.target.value)}
              rows="4" 
              placeholder="Any specific diet, rest, or follow-up instructions..."
              className="w-full p-4 rounded-xl border border-slate-200 focus:border-slate-800 outline-none resize-none mb-8 text-sm"
            ></textarea>

            <button type="submit" disabled={submitting || !selectedAppointmentId} className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-medium transition-colors flex justify-center items-center gap-2 shadow-md disabled:opacity-50">
              {submitting ? 'Generating AI Output...' : 'Generate AI Prescription'} 
              {!submitting && <FileSignature size={18} />}
            </button>
          </form>
        </div>

        {/* Live Preview */}
        <div className="hidden lg:block sticky top-8 h-fit">
          <div className="bg-white p-8 rounded-sm shadow-lg border border-slate-200 aspect-[1/1.414] relative">
            {/* Header */}
            <div className="border-b-2 border-slate-900 pb-6 mb-6 flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-serif font-bold text-slate-900">MedFlow Clinic</h2>
                <p className="text-xs text-slate-500">123 Health Ave, Medical District</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-700">Rx</p>
                <p className="text-xs text-slate-500">Date: {formatDateTime(new Date(), 'dd/MM/yyyy')}</p>
              </div>
            </div>
            
            {/* Body */}
            <div className="space-y-6">
              {meds.map((m,i) => (
                <div key={i} className="flex gap-4">
                  <span className="font-bold text-slate-800">{i+1}.</span>
                  <div>
                    <h3 className="font-bold text-slate-900">{m.name || '___________'} {m.dosage && <span className="font-normal text-slate-500 text-sm">{m.dosage}</span>}</h3>
                    <p className="text-sm text-slate-700 italic mt-1">{m.timing || '___________'} • {m.duration || '___________'}</p>
                  </div>
                </div>
              ))}
            </div>

            {instructions && (
              <div className="mt-12 pt-6 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">Instructions</h4>
                <p className="text-sm text-slate-700">{instructions}</p>
              </div>
            )}
            
            {/* Footer */}
            <div className="absolute bottom-8 right-8 text-center">
              <div className="w-32 border-b border-slate-400 mb-2"></div>
              <p className="text-xs text-slate-500">Doctor's Signature</p>
            </div>
          </div>
        </div>
      </div>
    </DoctorLayout>
  );
}
