import React from 'react';
import { ActivitySquare, MessageSquare, Plus, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function ConversationSidebar({ sessions = [], currentSessionId, onNewSession }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <Link to={user?.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard'} className="flex items-center gap-2 text-slate-600 hover:text-primary transition-colors">
          <ArrowLeft size={18} />
          <span className="font-medium text-sm">Dashboard</span>
        </Link>
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary p-1.5 rounded-lg">
            <ActivitySquare size={18} />
          </div>
        </div>
      </div>

      <div className="p-4">
        <button 
          onClick={onNewSession}
          className="w-full bg-primary text-white py-3 rounded-xl font-medium shadow-md shadow-blue-500/20 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
        >
          <Plus size={18} /> New Consultation
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <h3 className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Previous Sessions</h3>
        {sessions.map(session => (
          <button
            key={session.id}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-colors ${
              currentSessionId === session.id 
                ? 'bg-blue-50 text-blue-700' 
                : 'hover:bg-slate-50 text-slate-700'
            }`}
          >
            <MessageSquare size={18} className={currentSessionId === session.id ? 'text-blue-500' : 'text-slate-400'} />
            <div className="overflow-hidden">
              <p className="font-medium text-sm truncate">{session.title || 'Consultation Session'}</p>
              <p className="text-xs text-slate-500 truncate">{new Date(session.created_at).toLocaleDateString()}</p>
            </div>
          </button>
        ))}
        {sessions.length === 0 && (
          <div className="px-3 py-6 text-center text-slate-500 text-sm">
            No previous sessions.
          </div>
        )}
      </div>
    </div>
  );
}
