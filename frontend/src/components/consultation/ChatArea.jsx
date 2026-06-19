import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { agentAPI } from '@/api/client';

export function ChatArea({ sessionId, onAgentUpdate }) {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'agent', text: 'Hello! I am MedFlow AI. Please describe your symptoms and I will help triage your condition and connect you with the right specialist.' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || !sessionId) return;

    const userMessage = { id: Date.now(), sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      // Stream simulation: we wait, then notify agent pane, then get response
      onAgentUpdate('Manager Agent', 'Processing input...', 'active');
      
      const res = await agentAPI.consultation({
        session_id: sessionId,
        message: input
      });

      const agentName = res.data.active_agent || formatAgentName(res.data.result?.agent || res.data.route || 'manager_agent');
      const responseText = res.data.response || getAgentResponseText(res.data);

      // Update the agent pane with actual output
      onAgentUpdate(agentName, responseText, 'completed');

      setMessages(prev => [...prev, { id: Date.now(), sender: 'agent', text: responseText }]);
    } catch (err) {
      console.error(err);
      const errorText = getCleanErrorMessage(err);
      setMessages(prev => [...prev, { id: Date.now(), sender: 'agent', text: errorText }]);
      onAgentUpdate('System', errorText, 'error');
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      {/* Header */}
      <div className="h-16 px-6 glass flex items-center justify-between border-b border-slate-200 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <Bot size={20} />
            </div>
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">MedFlow AI Assistant</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Sparkles size={10} className="text-amber-500" /> Powered by LangGraph
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <AnimatePresence>
          {messages.map(msg => (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.sender === 'user' ? 'bg-blue-600 text-white' : 'bg-primary/10 text-primary'}`}>
                {msg.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`max-w-[80%] rounded-2xl px-5 py-3.5 ${
                msg.sender === 'user' 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 rounded-tr-none' 
                  : 'bg-white border border-slate-200 text-slate-700 shadow-sm rounded-tl-none'
              }`}>
                <p className="leading-relaxed whitespace-pre-wrap text-sm md:text-base">{msg.text}</p>
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
               <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Bot size={16} />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-5 py-4 shadow-sm flex items-center gap-1.5">
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-200 shrink-0">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
            placeholder="Type your symptoms or questions here..."
            className="w-full pl-6 pr-14 py-4 rounded-full bg-slate-100 border-transparent focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-inner disabled:opacity-50"
          />
          <button 
            type="submit"
            disabled={!input.trim() || isTyping}
            className="absolute right-2 top-2 p-2 bg-primary hover:bg-blue-700 text-white rounded-full transition-colors disabled:opacity-50 disabled:hover:bg-primary shadow-sm"
          >
            {isTyping ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
          </button>
        </form>
        <p className="text-center text-xs text-slate-400 mt-3">
          AI agents can make mistakes. Always verify medical advice with a human doctor.
        </p>
      </div>
    </div>
  );
}

const formatAgentName = (name) => {
  return String(name)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
};

const getAgentResponseText = (payload) => {
  const result = payload?.result || {};
  const data = result.data || {};
  const missingFields = result.missing_fields || payload?.missing_fields || [];

  if (data.message) return appendMissingFields(data.message, missingFields);

  if (data.risk_level || data.urgency || data.recommended_specialist) {
    return [
      data.message,
      data.risk_level && `Risk level: ${data.risk_level}`,
      data.urgency && `Urgency: ${data.urgency}`,
      data.recommended_specialist && `Recommended specialist: ${data.recommended_specialist}`,
      data.urgent_care_alert ? 'Please seek urgent medical care.' : null,
    ].filter(Boolean).join('\n');
  }

  if (Array.isArray(data.recommendations) && data.recommendations.length > 0) {
    return appendMissingFields(`Recommended tests: ${data.recommendations.join(', ')}`, missingFields);
  }

  if (result.status === 'needs_clarification') {
    return appendMissingFields('Please share a little more detail about your symptoms or what you need help with.', missingFields);
  }

  return 'I processed your request. Please continue with any symptoms, report details, prescription questions, or follow-up updates.';
};

const appendMissingFields = (message, missingFields) => {
  if (!Array.isArray(missingFields) || missingFields.length === 0) return message;
  return `${message}\n\nNeeded next: ${missingFields.join(', ')}`;
};

const getCleanErrorMessage = (err) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) return detail.map(item => item.msg || item.message).filter(Boolean).join('\n');
  if (err?.code === 'ECONNABORTED') return 'The agent took too long to respond. Please try again.';
  if (!err?.response) return 'I could not reach the MedFlow backend. Please check that the backend server is running.';
  return 'Sorry, I encountered an error processing your request. Please try again.';
};
