import React, { useState, useEffect } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { Calendar, Clock, Plus, Trash2, Zap } from 'lucide-react';
import { doctorAPI } from '@/api/client';
import { formatDateTime } from '@/lib/dates';

export default function Availability() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Single Slot State
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:30');
  const [adding, setAdding] = useState(false);

  // Bulk Generator State
  const [bulkDate, setBulkDate] = useState('');
  const [bulkStart, setBulkStart] = useState('09:00');
  const [bulkEnd, setBulkEnd] = useState('17:00');
  const [interval, setInterval] = useState('30'); // minutes
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('medflow_user') || '{}');
      if (user.id) {
        const res = await doctorAPI.getAvailability(user.id);
        // Ensure sorted by time
        const sorted = res.data.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
        setSlots(sorted);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    if (!date || !startTime || !endTime) return;
    
    setAdding(true);
    const startIso = new Date(`${date}T${startTime}:00`).toISOString();
    const endIso = new Date(`${date}T${endTime}:00`).toISOString();

    try {
      await doctorAPI.createSlot({ start_time: startIso, end_time: endIso });
      fetchSlots();
    } catch (err) {
      console.error(err);
      alert('Failed to add slot');
    } finally {
      setAdding(false);
    }
  };

  const handleGenerateSlots = async (e) => {
    e.preventDefault();
    if (!bulkDate || !bulkStart || !bulkEnd || !interval) return;
    
    setGenerating(true);
    try {
      let current = new Date(`${bulkDate}T${bulkStart}:00`);
      const end = new Date(`${bulkDate}T${bulkEnd}:00`);
      const intMinutes = parseInt(interval, 10);
      
      const promises = [];
      
      while (current < end) {
        const slotEnd = new Date(current.getTime() + intMinutes * 60000);
        if (slotEnd > end) break; // Don't overflow the end time
        
        promises.push(
          doctorAPI.createSlot({ 
            start_time: current.toISOString(), 
            end_time: slotEnd.toISOString() 
          })
        );
        current = slotEnd;
      }
      
      await Promise.all(promises);
      fetchSlots();
    } catch (err) {
      console.error(err);
      alert('Failed to generate some slots.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteSlot = async (id) => {
    try {
      await doctorAPI.deleteSlot(id);
      setSlots(slots.filter(s => s.id !== id));
    } catch (err) {
      console.error(err);
      alert('Failed to delete slot. It might be booked already.');
    }
  };

  return (
    <DoctorLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Availability Schedule</h1>
        <p className="text-slate-500">Manage your working hours and automatically generate appointment slots.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Management Tools */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Automatic Slot Generator */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Zap size={18} className="text-indigo-500" /> Slot Generator
            </h2>
            
            <form onSubmit={handleGenerateSlots} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Date</label>
                <input 
                  type="date" required value={bulkDate} onChange={e => setBulkDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Shift</label>
                  <input 
                    type="time" required value={bulkStart} onChange={e => setBulkStart(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">End Shift</label>
                  <input 
                    type="time" required value={bulkEnd} onChange={e => setBulkEnd(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Slot Duration</label>
                <select 
                  value={interval} onChange={e => setInterval(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none appearance-none"
                >
                  <option value="15">15 Minutes</option>
                  <option value="20">20 Minutes</option>
                  <option value="30">30 Minutes</option>
                  <option value="60">60 Minutes</option>
                </select>
              </div>
              <button 
                type="submit" disabled={generating}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {generating ? 'Generating...' : <><Zap size={16}/> Generate Slots</>}
              </button>
            </form>
          </div>

          {/* Add Single Slot Form */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Plus size={18} className="text-slate-500" /> Add Single Slot
            </h2>
            
            <form onSubmit={handleAddSlot} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Date</label>
                <input 
                  type="date" required value={date} onChange={e => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Time</label>
                  <input 
                    type="time" required value={startTime} onChange={e => setStartTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">End Time</label>
                  <input 
                    type="time" required value={endTime} onChange={e => setEndTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" 
                  />
                </div>
              </div>
              <button 
                type="submit" disabled={adding}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-medium transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {adding ? 'Adding...' : 'Save Slot'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Existing Slots */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 h-full min-h-[600px] flex flex-col">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Calendar size={20} className="text-blue-500" /> Upcoming Slots
            </h2>
            
            {loading ? (
               <div className="flex-1 flex items-center justify-center">
                 <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin"></div>
               </div>
            ) : slots.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-4 overflow-y-auto pr-2 scrollbar-thin content-start">
                {slots.map(slot => (
                  <div key={slot.id} className="p-4 border border-slate-200 rounded-2xl flex items-center justify-between bg-white hover:border-slate-300 transition-colors shadow-sm group">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-slate-50 text-slate-500 rounded-lg">
                        <Clock size={16} />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{formatDateTime(slot.start_time, 'MMM d, yyyy')}</p>
                        <p className="text-sm font-medium text-slate-500 mt-0.5">
                          {formatDateTime(slot.start_time, 'h:mm a')} - {formatDateTime(slot.end_time, 'h:mm a')}
                        </p>
                      </div>
                    </div>
                    {slot.is_booked ? (
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider rounded-lg border border-blue-100">Booked</span>
                    ) : (
                      <button onClick={() => handleDeleteSlot(slot.id)} className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100" title="Delete Slot">
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                <Calendar size={64} className="text-slate-200 mb-4" />
                <p className="text-lg font-medium text-slate-900 mb-1">No upcoming slots</p>
                <p>Use the generator to add your availability.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </DoctorLayout>
  );
}
