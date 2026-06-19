import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ActivitySquare, ArrowRight, Shield } from 'lucide-react';
import { authAPI } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';

const SPECIALIZATIONS = [
  'General Medicine', 'Cardiology', 'Neurology', 'Orthopedics', 
  'Dermatology', 'Pulmonology', 'Gastroenterology', 'ENT', 
  'Psychiatry', 'Endocrinology'
];

export default function DoctorRegister() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    specialization: 'General Medicine',
    experience_years: '',
    license_number: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Convert experience to integer
    const payload = {
      ...formData,
      experience_years: parseInt(formData.experience_years, 10)
    };

    try {
      const res = await authAPI.doctorRegister(payload);
      login({ ...res.data.doctor, role: 'doctor' }, res.data.token.access_token);
      navigate('/doctor/dashboard');
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-col justify-between w-[40%] bg-slate-900 text-white p-12 relative overflow-hidden fixed h-screen">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2 mb-20 text-white hover:opacity-80 transition-opacity">
            <div className="bg-white/10 p-2 rounded-xl backdrop-blur-sm border border-white/10">
              <ActivitySquare size={28} className="text-teal-400" />
            </div>
            <span className="text-2xl font-bold">MedFlow AI</span>
          </Link>
          
          <h1 className="text-4xl font-bold leading-tight mb-6">
            Join the Next Era of Healthcare
          </h1>
          <p className="text-slate-400 text-lg">
            Register to join our network of top-tier medical professionals assisted by advanced AI agents.
          </p>
        </div>
      </div>

      {/* Right Panel - Scrollable */}
      <div className="w-full lg:w-[60%] lg:ml-[40%] min-h-screen flex items-center justify-center p-8 bg-slate-50 py-12">
        <div className="w-full max-w-xl bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Doctor Registration</h2>
            <p className="text-slate-500">Apply for a MedFlow provider account.</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 flex items-start gap-2">
              <Shield className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name (with title)</label>
                <input required type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Dr. John Doe" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <input required type="email" name="email" value={formData.email} onChange={handleChange} placeholder="dr.doe@example.com" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <input required type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Create a strong password" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Specialization</label>
                <select name="specialization" value={formData.specialization} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none bg-white">
                  {SPECIALIZATIONS.map(spec => <option key={spec} value={spec}>{spec}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Experience (Years)</label>
                <input required type="number" min="0" name="experience_years" value={formData.experience_years} onChange={handleChange} placeholder="e.g. 5" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Medical License Number</label>
                <input required type="text" name="license_number" value={formData.license_number} onChange={handleChange} placeholder="e.g. MD12345" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone Number</label>
                <input required type="text" name="phone" value={formData.phone} onChange={handleChange} placeholder="+1234567890" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-800 outline-none" />
              </div>
            </div>
            
            <button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-medium mt-4 transition-all shadow-md shadow-slate-900/20 disabled:opacity-70 flex justify-center items-center gap-2">
              {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Create Account'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-slate-500">
            Already registered? <Link to="/auth/doctor-login" className="text-slate-900 font-medium hover:underline">Login here</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
