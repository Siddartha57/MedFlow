import React, { useState, useEffect } from 'react';
import { PatientLayout } from '@/components/layout/PatientLayout';
import { User, Shield, CheckCircle2, ActivitySquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { patientAPI } from '@/api/client';

export default function Profile() {
  const { user, login } = useAuth();
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    date_of_birth: user?.date_of_birth || ''
  });
  
  const [historyData, setHistoryData] = useState({
    past_diseases: '',
    allergies: '',
    medications: '',
    surgeries: '',
    family_history: ''
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    // Fetch latest history
    patientAPI.getHistory().then(res => {
      if (res.data) setHistoryData(res.data);
    }).catch(console.error);
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await patientAPI.updateProfile(profileData);
      // Update local auth context with new profile data
      login({ ...user, ...res.data }, localStorage.getItem('medflow_token'));
      setMessage({ text: 'Profile updated successfully', type: 'success' });
    } catch (err) {
      setMessage({ text: 'Failed to update profile', type: 'error' });
    } finally {
      setSavingProfile(false);
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    }
  };

  const handleSaveHistory = async (e) => {
    e.preventDefault();
    setSavingHistory(true);
    try {
      await patientAPI.updateHistory(historyData);
      setMessage({ text: 'Medical history updated successfully', type: 'success' });
    } catch (err) {
      setMessage({ text: 'Failed to update medical history', type: 'error' });
    } finally {
      setSavingHistory(false);
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    }
  };

  const handleChangeProfile = (e) => setProfileData({...profileData, [e.target.name]: e.target.value});
  const handleChangeHistory = (e) => setHistoryData({...historyData, [e.target.name]: e.target.value});

  return (
    <PatientLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">My Profile</h1>
        <p className="text-slate-500">Manage your personal information and medical history.</p>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <Shield size={20} />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personal Information */}
        <div className="glass-card p-8 rounded-3xl h-fit">
          <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-100">
            <div className="bg-blue-100 text-blue-600 p-2.5 rounded-xl"><User size={20} /></div>
            <h2 className="text-xl font-bold">Personal Information</h2>
          </div>
          
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
              <input type="text" name="name" value={profileData.name} onChange={handleChangeProfile} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
              <input type="email" value={user?.email || ''} disabled className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed" />
              <p className="text-xs text-slate-400 mt-1">Email cannot be changed.</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone Number</label>
                <input type="text" name="phone" value={profileData.phone} onChange={handleChangeProfile} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Date of Birth</label>
                <input type="date" name="date_of_birth" value={profileData.date_of_birth} onChange={handleChangeProfile} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none bg-white" />
              </div>
            </div>
            
            <button type="submit" disabled={savingProfile} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-medium transition-colors mt-2">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Medical History */}
        <div className="glass-card p-8 rounded-3xl">
          <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-100">
            <div className="bg-teal-100 text-teal-600 p-2.5 rounded-xl"><ActivitySquare size={20} /></div>
            <h2 className="text-xl font-bold">Medical History</h2>
          </div>
          
          <form onSubmit={handleSaveHistory} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Past Diseases / Conditions</label>
              <textarea name="past_diseases" value={historyData.past_diseases || ''} onChange={handleChangeHistory} rows="2" className="w-full p-3 rounded-xl border border-slate-200 focus:border-teal-500 outline-none resize-none"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Allergies</label>
              <textarea name="allergies" value={historyData.allergies || ''} onChange={handleChangeHistory} rows="2" className="w-full p-3 rounded-xl border border-slate-200 focus:border-teal-500 outline-none resize-none" placeholder="e.g. Penicillin, Peanuts"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Current Medications</label>
              <textarea name="medications" value={historyData.medications || ''} onChange={handleChangeHistory} rows="2" className="w-full p-3 rounded-xl border border-slate-200 focus:border-teal-500 outline-none resize-none"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Past Surgeries</label>
              <textarea name="surgeries" value={historyData.surgeries || ''} onChange={handleChangeHistory} rows="2" className="w-full p-3 rounded-xl border border-slate-200 focus:border-teal-500 outline-none resize-none"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Family History</label>
              <textarea name="family_history" value={historyData.family_history || ''} onChange={handleChangeHistory} rows="2" className="w-full p-3 rounded-xl border border-slate-200 focus:border-teal-500 outline-none resize-none" placeholder="e.g. Diabetes, Hypertension"></textarea>
            </div>
            
            <button type="submit" disabled={savingHistory} className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-xl font-medium transition-colors mt-2 shadow-md shadow-teal-500/20">
              {savingHistory ? 'Updating...' : 'Update Medical History'}
            </button>
          </form>
        </div>
      </div>
    </PatientLayout>
  );
}
