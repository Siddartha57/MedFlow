import React, { useState, useEffect } from 'react';
import { DoctorLayout } from '@/components/layout/DoctorLayout';
import { User, Shield, CheckCircle2, MapPin, Phone, Mail, Award, ActivitySquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { doctorAPI } from '@/api/client';

export default function Profile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    specialization: user?.specialization || 'General Medicine',
    experience_years: user?.experience_years || 0,
    license_number: '',
    hospital: 'MedFlow General Hospital',
    bio: ''
  });

  useEffect(() => {
    // In a real app, we'd fetch the full profile here
    // doctorAPI.getProfile().then(res => setProfileData(res.data))
  }, []);

  const handleChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    try {
      // await doctorAPI.updateProfile(profileData);
      setTimeout(() => {
        setSuccessMsg('Profile updated successfully!');
        setLoading(false);
        setTimeout(() => setSuccessMsg(''), 3000);
      }, 1000);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  return (
    <DoctorLayout>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Doctor Profile</h1>
          <p className="text-slate-500">Manage your professional information and credentials.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Quick View */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 text-center">
            <div className="w-32 h-32 mx-auto bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/30 mb-6 border-4 border-white outline outline-1 outline-slate-200">
              <span className="text-4xl font-bold text-white">{profileData.name.charAt(0)}</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-1">Dr. {profileData.name}</h2>
            <p className="text-blue-600 font-medium mb-4 flex items-center justify-center gap-1.5"><ActivitySquare size={16} /> {profileData.specialization}</p>
            
            <div className="flex items-center justify-center gap-2 mb-6 text-sm">
              <span className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full font-bold uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 size={14} /> Verified
              </span>
            </div>
            
            <div className="space-y-4 text-left border-t border-slate-100 pt-6">
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <Mail size={16} className="text-slate-400" /> {profileData.email}
              </div>
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <Phone size={16} className="text-slate-400" /> {profileData.phone || '+1 (555) 000-0000'}
              </div>
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <MapPin size={16} className="text-slate-400" /> {profileData.hospital}
              </div>
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <Award size={16} className="text-slate-400" /> {profileData.experience_years} Years Experience
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Edit Form */}
        <div className="lg:col-span-2">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-100">
              <div className="bg-indigo-100 text-indigo-600 p-2.5 rounded-xl"><User size={20} /></div>
              <h2 className="text-xl font-bold">Professional Information</h2>
            </div>
            
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Full Name</label>
                  <input type="text" name="name" value={profileData.name} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
                  <input type="email" name="email" value={profileData.email} disabled className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Phone Number</label>
                  <input type="tel" name="phone" value={profileData.phone} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors" placeholder="+1 (555) 000-0000" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Hospital / Clinic</label>
                  <input type="text" name="hospital" value={profileData.hospital} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Specialization</label>
                  <select name="specialization" value={profileData.specialization} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors appearance-none">
                    <option value="General Medicine">General Medicine</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Neurology">Neurology</option>
                    <option value="Orthopedics">Orthopedics</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Years of Experience</label>
                  <input type="number" name="experience_years" value={profileData.experience_years} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2"><Shield size={16} className="text-slate-400"/> Medical License Number</label>
                  <input type="text" name="license_number" value={profileData.license_number} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors" placeholder="e.g. MED-12345-US" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Professional Bio</label>
                  <textarea name="bio" value={profileData.bio} onChange={handleChange} rows="4" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none" placeholder="Brief professional background..."></textarea>
                </div>
              </div>
              
              <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                {successMsg ? <p className="text-green-600 font-medium flex items-center gap-2"><CheckCircle2 size={18} /> {successMsg}</p> : <div></div>}
                <button type="submit" disabled={loading} className="px-8 py-3 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-70">
                  {loading ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DoctorLayout>
  );
}
