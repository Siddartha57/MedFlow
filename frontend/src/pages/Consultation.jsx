import React, { useState, useEffect } from 'react';
import { ConversationSidebar } from '@/components/consultation/ConversationSidebar';
import { ChatArea } from '@/components/consultation/ChatArea';
import { AgentPane } from '@/components/consultation/AgentPane';

export default function Consultation() {
  const [sessionId, setSessionId] = useState(null);
  
  // Agent Pane State
  const [activeAgent, setActiveAgent] = useState('Manager Agent');
  const [agentStatus, setAgentStatus] = useState('idle'); // idle, active, completed, error
  const [lastAction, setLastAction] = useState('Waiting for input...');

  useEffect(() => {
    // Generate a mock session ID for now, usually would call API to create session
    setSessionId(`sess_${Date.now()}`);
  }, []);

  const handleNewSession = () => {
    setSessionId(`sess_${Date.now()}`);
    setActiveAgent('Manager Agent');
    setAgentStatus('idle');
    setLastAction('Waiting for input...');
  };

  const handleAgentUpdate = (agent, action, status) => {
    setActiveAgent(agent);
    setLastAction(action);
    setAgentStatus(status);
    
    // Auto-revert to Manager Agent after completion for demo purposes
    if (status === 'completed') {
      setTimeout(() => {
        setActiveAgent('Manager Agent');
        setAgentStatus('idle');
        setLastAction('Ready for next query');
      }, 3000);
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans">
      {/* Left Sidebar - 280px */}
      <div className="w-[280px] shrink-0 hidden md:block">
        <ConversationSidebar 
          sessions={[]} 
          currentSessionId={sessionId} 
          onNewSession={handleNewSession}
        />
      </div>

      {/* Center Chat Area - Flex 1 */}
      <div className="flex-1 min-w-0 shadow-[0_0_40px_rgba(0,0,0,0.05)] z-10">
        <ChatArea 
          sessionId={sessionId}
          onAgentUpdate={handleAgentUpdate}
        />
      </div>

      {/* Right Agent Pane - 340px */}
      <div className="w-[340px] shrink-0 hidden lg:block">
        <AgentPane 
          activeAgent={activeAgent}
          agentStatus={agentStatus}
          lastAction={lastAction}
        />
      </div>
    </div>
  );
}
