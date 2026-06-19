import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ActivitySquare, ArrowRight, Shield, Stethoscope, Users, CalendarCheck } from 'lucide-react';
import { authAPI } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';

export default function DoctorLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return setError('Please enter both email and password');
    
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.doctorLogin({ email, password });
      login({ ...res.data.doctor, role: 'doctor' }, res.data.token.access_token);
      navigate('/doctor/dashboard');
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-slate-900 text-white p-12 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
        
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2 mb-20 text-white hover:opacity-80 transition-opacity">
            <div className="bg-white/10 p-2 rounded-xl backdrop-blur-sm border border-white/10">
              <ActivitySquare size={28} className="text-teal-400" />
            </div>
            <span className="text-2xl font-bold">MedFlow AI</span>
          </Link>
          
          <h1 className="text-5xl font-bold leading-tight mb-6">
            Empowering Doctors <br/>with AI Assistance
          </h1>
          <p className="text-slate-400 text-lg mb-12 max-w-md">
            Manage appointments, review AI-analyzed reports, and generate digital prescriptions seamlessly.
          </p>
          
          <div className="space-y-6 text-slate-300">
            <div className="flex items-center gap-4">
              <div className="bg-white/5 border border-white/10 p-3 rounded-full"><Users size={24} className="text-blue-400" /></div>
              <span className="text-lg">Pre-analyzed Patient Summaries</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-white/5 border border-white/10 p-3 rounded-full"><Stethoscope size={24} className="text-teal-400" /></div>
              <span className="text-lg">Smart Diagnostic Tools</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-white/5 border border-white/10 p-3 rounded-full"><CalendarCheck size={24} className="text-blue-400" /></div>
              <span className="text-lg">Automated Queue Management</span>
            </div>
          </div>
        </div>
        
        <div className="relative z-10 text-sm text-slate-500">
          &copy; 2026 MedFlow AI. Doctor Portal.
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Doctor Login</h2>
            <p className="text-slate-500">Sign in to access your MedFlow workspace.</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 flex items-start gap-2">
              <Shield className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
              <input 
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-800 focus:ring-2 focus:ring-slate-800/20 outline-none transition-all"
                placeholder="dr.name@example.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <a href="#" className="text-sm text-slate-500 hover:text-slate-800">Forgot password?</a>
              </div>
              <input 
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-800 focus:ring-2 focus:ring-slate-800/20 outline-none transition-all"
                placeholder="••••••••"
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-medium transition-all shadow-md shadow-slate-900/20 disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Sign In'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-slate-500 space-y-3">
            <p>New doctor? <Link to="/auth/doctor-register" className="text-slate-900 font-medium hover:underline">Apply for an account</Link></p>
            <div className="border-t border-slate-100 pt-3">
              Are you a patient? <Link to="/auth/patient-login" className="text-primary font-medium hover:underline">Login here</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
