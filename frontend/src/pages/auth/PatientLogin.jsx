import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { ActivitySquare, ArrowRight, CheckCircle2, Shield, HeartPulse, BrainCircuit } from 'lucide-react';
import { authAPI } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';

export default function PatientLogin() {
  const [step, setStep] = useState(1); // 1 = Email, 2 = OTP
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);
  
  const otpRefs = useRef([]);
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!email) return setError('Please enter your email');
    
    setLoading(true);
    setError('');
    try {
      await authAPI.patientRequestOTP(email);
      setStep(2);
      setCountdown(60);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length !== 6) return setError('Please enter the 6-digit OTP');
    
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.patientVerifyOTP({ email, otp: otpString });
      login({ ...res.data.patient, role: 'patient' }, res.data.token.access_token);
      navigate('/patient/dashboard');
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Invalid OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next
    if (value !== '' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && otp[index] === '' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-blue-700 to-teal-500 text-white p-12 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-20 right-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-20 w-80 h-80 bg-teal-300/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2 mb-20 text-white hover:opacity-80 transition-opacity">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <ActivitySquare size={28} />
            </div>
            <span className="text-2xl font-bold">MedFlow AI</span>
          </Link>
          
          <h1 className="text-5xl font-bold leading-tight mb-6">
            AI-Powered Healthcare <br/>at Your Fingertips
          </h1>
          <p className="text-blue-100 text-lg mb-12 max-w-md">
            Log in to access your consultations, medical reports, prescriptions, and follow-ups.
          </p>
          
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-full"><BrainCircuit size={24} /></div>
              <span className="text-lg font-medium">Smart AI Consultation</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-full"><HeartPulse size={24} /></div>
              <span className="text-lg font-medium">Instant Triage & Matching</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-full"><Shield size={24} /></div>
              <span className="text-lg font-medium">Secure & Confidential</span>
            </div>
          </div>
        </div>
        
        <div className="relative z-10 text-sm text-blue-200">
          &copy; 2026 MedFlow AI. Secure Patient Portal.
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Patient Login</h2>
            <p className="text-slate-500">
              {step === 1 ? 'Enter your email to receive a secure one-time password.' : `We sent a code to ${email}`}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 flex items-start gap-2">
              <Shield className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="relative overflow-hidden min-h-[250px]">
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.form 
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleSendOTP}
                  className="space-y-6 absolute w-full"
                >
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
                    <input 
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      placeholder="you@example.com"
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-primary hover:bg-blue-700 text-white py-3.5 rounded-xl font-medium transition-all shadow-md shadow-blue-500/20 disabled:opacity-70 flex items-center justify-center gap-2"
                  >
                    {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Send OTP'}
                    {!loading && <ArrowRight size={18} />}
                  </button>
                </motion.form>
              ) : (
                <motion.form 
                  key="step2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleVerifyOTP}
                  className="space-y-6 absolute w-full"
                >
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-4 text-center">Enter 6-digit OTP</label>
                    <div className="flex justify-between gap-2">
                      {otp.map((digit, index) => (
                        <input
                          key={index}
                          ref={el => otpRefs.current[index] = el}
                          type="text"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(index, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          className="w-12 h-14 text-center text-xl font-bold rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all bg-slate-50"
                        />
                      ))}
                    </div>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-primary hover:bg-blue-700 text-white py-3.5 rounded-xl font-medium transition-all shadow-md shadow-blue-500/20 disabled:opacity-70 flex items-center justify-center gap-2"
                  >
                    {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Verify & Continue'}
                    {!loading && <CheckCircle2 size={18} />}
                  </button>
                  
                  <div className="text-center text-sm text-slate-500">
                    Didn't receive code? {' '}
                    {countdown > 0 ? (
                      <span className="text-slate-400">Resend in {countdown}s</span>
                    ) : (
                      <button type="button" onClick={handleSendOTP} className="text-primary hover:underline font-medium">
                        Resend OTP
                      </button>
                    )}
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-12 text-center text-sm text-slate-500 border-t border-slate-100 pt-6">
            Are you a doctor? <Link to="/auth/doctor-login" className="text-primary font-medium hover:underline">Login here</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
