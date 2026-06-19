import React, { useState, useEffect } from 'react';
import { PatientLayout } from '@/components/layout/PatientLayout';
import { Calendar, Search, UserCheck, Clock, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { appointmentAPI, doctorAPI } from '@/api/client';
import { formatDateTime, getAppointmentDate } from '@/lib/dates';

const SPECIALIZATIONS = [
  'General Medicine', 'Cardiology', 'Neurology', 'Orthopedics', 
  'Dermatology', 'Pulmonology', 'Gastroenterology', 'ENT', 
  'Psychiatry', 'Endocrinology'
];

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Booking State
  const [isBooking, setIsBooking] = useState(false);
  const [step, setStep] = useState(1);
  const [specialization, setSpecialization] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await appointmentAPI.list();
      setAppointments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchDoctors = async () => {
    if (!specialization) return;
    setBookingLoading(true);
    try {
      const res = await doctorAPI.list(specialization);
      setDoctors(res.data);
      setStep(2);
    } catch (err) {
      console.error(err);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleSelectDoctor = async (doc) => {
    setSelectedDoctor(doc);
    setBookingLoading(true);
    try {
      const res = await doctorAPI.getAvailability(doc.id);
      setSlots(res.data);
      setStep(3);
    } catch (err) {
      console.error(err);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedSlot || !reason) return;
    setBookingLoading(true);
    try {
      await appointmentAPI.book({ slot_id: selectedSlot.id, reason });
      setStep(4);
      fetchAppointments();
    } catch (err) {
      console.error(err);
    } finally {
      setBookingLoading(false);
    }
  };

  const resetBooking = () => {
    setIsBooking(false);
    setStep(1);
    setSpecialization('');
    setSelectedDoctor(null);
    setSelectedSlot(null);
    setReason('');
  };

  return (
    <PatientLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Appointments</h1>
          <p className="text-slate-500">Manage your visits and book new appointments.</p>
        </div>
        {!isBooking && (
          <button onClick={() => setIsBooking(true)} className="bg-primary hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium shadow-md shadow-blue-500/20 transition-colors flex items-center gap-2">
            <Calendar size={18} /> Book New
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!isBooking ? (
          <motion.div key="list" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {appointments.map(appt => (
                <div key={appt.id} className="glass-card p-6 rounded-2xl relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-1 h-full ${appt.status==='completed' ? 'bg-green-500' : appt.status==='cancelled' ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-semibold text-slate-900 text-lg">{appt.doctor_name || 'Assigned doctor'}</h3>
                      <p className="text-sm text-slate-500">{formatDateTime(getAppointmentDate(appt), 'PPp')}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      appt.status==='completed' ? 'bg-green-50 text-green-700 border-green-200' : 
                      appt.status==='cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 
                      'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {appt.status}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-sm text-slate-700 line-clamp-2"><strong>Reason:</strong> {appt.reason}</p>
                  </div>
                </div>
              ))}
              {!loading && appointments.length === 0 && (
                 <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 rounded-3xl">
                   <Calendar size={48} className="mx-auto text-slate-300 mb-4" />
                   <h3 className="text-lg font-medium text-slate-900 mb-1">No Appointments</h3>
                   <p className="text-slate-500 mb-4">You haven't booked any appointments yet.</p>
                   <button onClick={() => setIsBooking(true)} className="text-primary font-medium hover:underline">Book your first appointment</button>
                 </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div key="booking" initial={{opacity:0, y:20}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-20}} className="glass-card p-8 rounded-3xl">
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100">
              <h2 className="text-xl font-bold">Book Appointment</h2>
              <button onClick={resetBooking} className="text-slate-400 hover:text-slate-600">Cancel</button>
            </div>

            {/* Step 1: Specialization */}
            {step === 1 && (
              <div className="max-w-md mx-auto py-8 text-center">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 text-blue-600">
                  <Search size={32} />
                </div>
                <h3 className="text-lg font-semibold mb-6">What type of specialist do you need?</h3>
                <select value={specialization} onChange={(e)=>setSpecialization(e.target.value)} className="w-full p-4 rounded-xl border border-slate-200 mb-6 bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
                  <option value="">Select Specialization...</option>
                  {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={handleSearchDoctors} disabled={!specialization || bookingLoading} className="w-full bg-primary text-white py-3.5 rounded-xl font-medium disabled:opacity-50">
                  {bookingLoading ? 'Searching...' : 'Find Doctors'}
                </button>
              </div>
            )}

            {/* Step 2: Select Doctor */}
            {step === 2 && (
              <div>
                <h3 className="text-lg font-semibold mb-6">Available {specialization} Specialists</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {doctors.map(doc => (
                    <div key={doc.id} onClick={() => handleSelectDoctor(doc)} className="border border-slate-200 p-5 rounded-2xl cursor-pointer hover:border-primary hover:bg-blue-50/50 transition-colors flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 font-bold text-xl">{doc.name.charAt(0)}</div>
                      <div>
                        <h4 className="font-semibold text-slate-900">{doc.name}</h4>
                        <p className="text-sm text-slate-500">{doc.experience_years} years exp. • {doc.specialization}</p>
                      </div>
                    </div>
                  ))}
                  {doctors.length===0 && <p className="col-span-full text-center text-slate-500">No doctors found for this specialization.</p>}
                </div>
              </div>
            )}

            {/* Step 3: Select Slot & Reason */}
            {step === 3 && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Book with {selectedDoctor?.name}</h3>
                <p className="text-slate-500 mb-6">Select an available time slot and provide a reason for visit.</p>
                
                <div className="grid md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-medium text-slate-700 mb-4">Available Slots</h4>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
                      {slots.map(slot => (
                        <div key={slot.id} onClick={()=>setSelectedSlot(slot)} className={`p-4 border rounded-xl cursor-pointer transition-colors ${selectedSlot?.id===slot.id ? 'border-primary bg-blue-50 ring-1 ring-primary' : 'border-slate-200 hover:border-blue-300'}`}>
                          <p className="font-medium">{formatDateTime(slot.start_time, 'EEEE, MMMM d')}</p>
                          <p className="text-sm text-slate-500">{formatDateTime(slot.start_time, 'h:mm a')} - {formatDateTime(slot.end_time, 'h:mm a')}</p>
                        </div>
                      ))}
                      {slots.length===0 && <p className="text-sm text-slate-500">No slots available.</p>}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-700 mb-4">Reason for Visit</h4>
                    <textarea value={reason} onChange={e=>setReason(e.target.value)} rows="5" className="w-full p-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none mb-6" placeholder="Describe your symptoms briefly..."></textarea>
                    
                    <button onClick={handleConfirmBooking} disabled={!selectedSlot || !reason || bookingLoading} className="w-full bg-primary text-white py-3.5 rounded-xl font-medium disabled:opacity-50">
                      {bookingLoading ? 'Confirming...' : 'Confirm Appointment'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Success */}
            {step === 4 && (
              <div className="text-center py-12">
                <motion.div initial={{scale:0}} animate={{scale:1}} className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
                  <CheckCircle2 size={40} />
                </motion.div>
                <h3 className="text-2xl font-bold mb-2">Booking Confirmed!</h3>
                <p className="text-slate-500 mb-8 max-w-sm mx-auto">Your appointment with {selectedDoctor?.name} has been successfully scheduled.</p>
                <button onClick={resetBooking} className="px-6 py-2.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                  Back to Appointments
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </PatientLayout>
  );
}
