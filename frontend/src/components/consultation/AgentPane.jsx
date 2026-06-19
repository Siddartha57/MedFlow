import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Activity, UserPlus, FileText, Pill, CalendarCheck, CheckCircle2 } from 'lucide-react';

const AGENTS = [
  { id: 'Manager Agent', icon: Brain, color: 'text-blue-500', bg: 'bg-blue-50' },
  { id: 'Triage Agent', icon: Activity, color: 'text-orange-500', bg: 'bg-orange-50' },
  { id: 'Doctor Matching Agent', icon: UserPlus, color: 'text-teal-500', bg: 'bg-teal-50' },
  { id: 'Report Analysis Agent', icon: FileText, color: 'text-indigo-500', bg: 'bg-indigo-50' },
  { id: 'Prescription Agent', icon: Pill, color: 'text-purple-500', bg: 'bg-purple-50' },
  { id: 'Scheduling Agent', icon: CalendarCheck, color: 'text-pink-500', bg: 'bg-pink-50' },
];

export function AgentPane({ activeAgent, agentStatus, lastAction }) {
  
  return (
    <div className="flex flex-col h-full bg-slate-900 text-white border-l border-slate-800 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[80px]"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500/10 rounded-full blur-[80px]"></div>
      
      <div className="p-6 border-b border-slate-800 relative z-10">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Brain size={20} className="text-blue-400" /> Agent Activity
        </h2>
        <p className="text-xs text-slate-400 mt-1">Real-time LangGraph Orchestration</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 relative z-10 scrollbar-thin">
        {AGENTS.map((agent) => {
          const isActive = activeAgent === agent.id;
          const isCompleted = activeAgent !== agent.id && agentStatus === 'completed' && lastAction?.includes(agent.id);
          
          return (
            <motion.div 
              key={agent.id}
              layout
              className={`p-4 rounded-2xl border transition-all duration-500 ${
                isActive 
                  ? 'bg-slate-800 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.15)] scale-105' 
                  : 'bg-slate-800/30 border-slate-700/50 scale-100 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${isActive ? agent.bg : 'bg-slate-700'}`}>
                    <agent.icon size={18} className={isActive ? agent.color : 'text-slate-400'} />
                  </div>
                  <h3 className={`font-semibold text-sm ${isActive ? 'text-white' : 'text-slate-300'}`}>
                    {agent.id}
                  </h3>
                </div>
                
                {isActive && agentStatus === 'active' && (
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" style={{animationDelay: '0.2s'}}></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" style={{animationDelay: '0.4s'}}></span>
                  </div>
                )}
                {isCompleted && <CheckCircle2 size={16} className="text-green-400" />}
              </div>
              
              <AnimatePresence>
                {isActive && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 bg-slate-900 rounded-xl p-3 text-xs font-mono text-slate-300 border border-slate-700">
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        <span className="text-slate-500">System Output</span>
                      </div>
                      <p className="break-words line-clamp-4">{lastAction || 'Processing context...'}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
