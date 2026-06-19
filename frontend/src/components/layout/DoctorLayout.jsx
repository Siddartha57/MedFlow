import React from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Calendar, ClipboardList, ActivitySquare, LogOut, FileText, Pill, User, RefreshCw, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function DoctorSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  
  const navItems = [
    { name: 'Dashboard', path: '/doctor/dashboard', icon: LayoutDashboard },
    { name: 'Appointments', path: '/doctor/appointments', icon: Calendar },
    { name: 'Reports', path: '/doctor/reports', icon: FileText },
    { name: 'Prescriptions', path: '/doctor/prescriptions/create', icon: Pill },
    { name: 'Availability', path: '/doctor/availability', icon: Clock },
    { name: 'Follow-Ups', path: '/doctor/follow-ups', icon: RefreshCw },
    { name: 'Profile', path: '/doctor/profile', icon: User },
  ];

  return (
    <div className="w-64 h-screen bg-slate-900 text-slate-300 flex flex-col justify-between p-4 fixed left-0 top-0">
      <div>
        <div className="flex items-center gap-2 px-2 py-4 mb-6 text-white">
          <div className="bg-white/10 p-1.5 rounded-lg border border-white/10">
            <ActivitySquare size={24} className="text-teal-400" />
          </div>
          <span className="text-xl font-bold">MedFlow Pro</span>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.name} 
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20' 
                    : 'hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon size={18} className={isActive ? 'text-blue-400' : 'text-slate-500'} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-white font-bold border border-slate-700">
            {user?.name?.charAt(4) || 'D'} {/* Skip 'Dr. ' */}
          </div>
          <div className="overflow-hidden text-left">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.specialization}</p>
          </div>
        </div>
        <button onClick={logout} className="w-full flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-red-400 py-1.5 transition-colors bg-white/5 hover:bg-white/10 rounded-lg">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
}

export function DoctorLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-100 flex">
      <DoctorSidebar />
      <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-6xl mx-auto"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
