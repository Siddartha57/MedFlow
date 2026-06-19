import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Calendar, FileText, Pill, RefreshCw, User, ActivitySquare, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();
  
  const navItems = [
    { name: 'Dashboard', path: '/patient/dashboard', icon: LayoutDashboard },
    { name: 'Appointments', path: '/patient/appointments', icon: Calendar },
    { name: 'Reports', path: '/patient/reports', icon: FileText },
    { name: 'Prescriptions', path: '/patient/prescriptions', icon: Pill },
    { name: 'Follow-Ups', path: '/patient/follow-ups', icon: RefreshCw },
    { name: 'Profile', path: '/patient/profile', icon: User },
  ];

  return (
    <div className="w-64 h-screen glass-sidebar flex flex-col justify-between p-4 fixed left-0 top-0">
      <div>
        <div className="flex items-center gap-2 px-2 py-4 mb-6">
          <div className="bg-primary text-white p-1.5 rounded-lg">
            <ActivitySquare size={24} />
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-teal-500">
            MedFlow AI
          </span>
        </div>
        
        <div className="mb-6 px-2">
          <Link to="/consultation" className="w-full bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-medium transition-all shadow-md shadow-blue-500/20 flex justify-center">
            New Consultation
          </Link>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = window.location.pathname === item.path;
            return (
              <Link 
                key={item.name} 
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <item.icon size={18} className={isActive ? 'text-blue-600' : 'text-slate-400'} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
            {user?.name?.charAt(0) || 'P'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.patient_id}</p>
          </div>
        </div>
        <button onClick={logout} className="w-full flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-red-600 py-1.5 transition-colors">
          <LogOut size={16} /> Logout
        </button>
      </div>
    </div>
  );
}

export function PatientLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50/50 flex">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-5xl mx-auto"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
