import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Brain, Stethoscope, FileText, Pill, Activity, Shield, ArrowRight, UserPlus, Calendar, ActivitySquare } from 'lucide-react';
import { cn } from '@/lib/utils';

const FeatureCard = ({ icon: Icon, title, description, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6, delay }}
    className="glass-card p-6 rounded-2xl flex flex-col items-start gap-4 hover:-translate-y-1 transition-transform"
  >
    <div className="p-3 bg-primary/10 text-primary rounded-xl">
      <Icon size={28} />
    </div>
    <h3 className="text-xl font-semibold text-foreground">{title}</h3>
    <p className="text-muted-foreground">{description}</p>
  </motion.div>
);

const AgentCard = ({ icon: Icon, name, delay }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    whileInView={{ opacity: 1, scale: 1 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow"
  >
    <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
      <Icon size={24} />
    </div>
    <span className="font-medium text-slate-800">{name}</span>
  </motion.div>
);

const StepCircle = ({ number, title, subtitle }) => (
  <div className="flex flex-col items-center relative z-10">
    <div className="w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold shadow-lg shadow-primary/30 mb-4">
      {number}
    </div>
    <h4 className="font-semibold text-slate-800">{title}</h4>
    <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
  </div>
);

export default function Landing() {
  return (
    <div className="min-h-screen bg-background overflow-hidden font-sans">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 glass border-b border-slate-200/50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded-lg">
              <ActivitySquare size={24} />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-teal-500">
              MedFlow AI
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-primary transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-primary transition-colors">How it Works</a>
            <a href="#agents" className="hover:text-primary transition-colors">AI Agents</a>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/auth/doctor-login" className="text-sm font-medium text-slate-600 hover:text-primary hidden sm:block">
              Doctor Login
            </Link>
            <Link 
              to="/auth/patient-login" 
              className="bg-primary hover:bg-blue-700 text-white px-5 py-2 rounded-full text-sm font-medium transition-colors shadow-md shadow-blue-500/20"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-50/50 via-teal-50/30 to-white animate-gradient-shift"></div>
          {/* Decorative blobs */}
          <div className="absolute top-20 left-20 w-72 h-72 bg-blue-400/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '0s' }}></div>
          <div className="absolute top-40 right-20 w-72 h-72 bg-teal-300/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute -bottom-8 left-1/3 w-72 h-72 bg-blue-300/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '4s' }}></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-medium mb-6 border border-blue-100">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
              Next Generation Healthcare
            </span>
            <h1 className="text-5xl lg:text-7xl font-extrabold text-slate-900 tracking-tight mb-8">
              AI-Powered Healthcare <br className="hidden lg:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-500">
                Consultation Platform
              </span>
            </h1>
            <p className="text-lg lg:text-xl text-slate-600 max-w-2xl mx-auto mb-10">
              From symptoms to recovery, guided by intelligent healthcare agents. Experience medical care that is smarter, faster, and more personal.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/auth/patient-login" className="w-full sm:w-auto px-8 py-4 bg-primary hover:bg-blue-700 text-white rounded-full font-medium text-lg transition-all shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 hover:gap-3">
                Get Started Free <ArrowRight size={20} />
              </Link>
              <Link to="/auth/patient-login" className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-slate-50 text-slate-800 rounded-full font-medium text-lg transition-all shadow-sm border border-slate-200">
                Book Consultation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-4">Intelligent Features for Modern Care</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Our platform uses advanced AI to streamline every step of your healthcare journey.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard 
              icon={Brain} title="AI Triage" delay={0.1}
              description="Smart symptom analysis determines the urgency and matches you with the right specialist instantly."
            />
            <FeatureCard 
              icon={Stethoscope} title="Smart Consultation" delay={0.2}
              description="Interact with our AI to provide comprehensive medical history before you even see the doctor."
            />
            <FeatureCard 
              icon={FileText} title="Report Analysis" delay={0.3}
              description="Upload lab reports to receive patient-friendly explanations and doctor-ready summaries."
            />
            <FeatureCard 
              icon={Pill} title="Digital Prescriptions" delay={0.4}
              description="Receive structured, easy-to-understand digital prescriptions straight to your dashboard."
            />
            <FeatureCard 
              icon={Activity} title="Recovery Tracking" delay={0.5}
              description="Automated follow-ups track your recovery progress and alert doctors if issues arise."
            />
            <FeatureCard 
              icon={Shield} title="Secure Platform" delay={0.6}
              description="Your medical data is encrypted and handled with the highest standards of privacy."
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-4">How MedFlow Works</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">A seamless journey from feeling unwell to full recovery.</p>
          </div>
          
          <div className="relative">
            {/* Connecting Line */}
            <div className="absolute top-7 left-0 w-full h-1 bg-slate-100 hidden md:block"></div>
            <div className="absolute top-7 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-teal-400 hidden md:block animate-shimmer"></div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-12 text-center">
              <StepCircle number="1" title="Describe Symptoms" subtitle="Chat with our AI to explain how you feel." />
              <StepCircle number="2" title="AI Analysis" subtitle="We analyze severity and collect history." />
              <StepCircle number="3" title="Doctor Match" subtitle="Connect with the right specialist." />
              <StepCircle number="4" title="Treatment Plan" subtitle="Get diagnosis, tests, and prescriptions." />
            </div>
          </div>
        </div>
      </section>

      {/* Agents Showcase */}
      <section id="agents" className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full filter blur-[100px]"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-500/20 rounded-full filter blur-[100px]"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="mb-16 md:w-2/3">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Powered by Intelligent Agents</h2>
            <p className="text-slate-400 text-lg">Our LangGraph-orchestrated multi-agent system handles complex medical workflows automatically behind the scenes.</p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <AgentCard icon={Brain} name="Manager Agent" delay={0.1} />
            <AgentCard icon={Activity} name="Triage Agent" delay={0.2} />
            <AgentCard icon={UserPlus} name="Doctor Matching Agent" delay={0.3} />
            <AgentCard icon={FileText} name="Report Analysis Agent" delay={0.4} />
            <AgentCard icon={Pill} name="Prescription Agent" delay={0.5} />
            <AgentCard icon={Calendar} name="Scheduling Agent" delay={0.6} />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-blue-700 to-teal-600 text-center text-white px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-4xl font-bold mb-6">Ready to transform your healthcare experience?</h2>
          <p className="text-blue-100 text-lg mb-10">Join thousands of patients receiving faster, smarter care through MedFlow AI.</p>
          <Link to="/auth/patient-login" className="inline-block px-10 py-4 bg-white text-blue-700 hover:bg-blue-50 rounded-full font-bold text-lg transition-all shadow-xl shadow-blue-900/50">
            Get Started Free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-white">
            <ActivitySquare size={24} className="text-teal-400" />
            <span className="text-xl font-bold">MedFlow AI</span>
          </div>
          <div className="flex gap-8 text-sm">
            <a href="#" className="hover:text-white transition-colors">About</a>
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
          <div className="text-sm">
            &copy; 2026 MedFlow AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
