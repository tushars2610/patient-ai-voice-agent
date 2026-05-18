'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { PatientData } from '@/lib/patientTools';
import VoiceOrb from '@/components/VoiceOrb';
import ChatPanel from '@/components/ChatPanel';
import PatientCard from '@/components/PatientCard';
import SettingsDrawer from '@/components/SettingsDrawer';
import { useGeminiLive, VoiceState } from '@/lib/useGeminiLive';
import { sendTextToGemini } from '@/lib/geminiTextChat';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export default function Home() {
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY ?? '';
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTextMode, setIsTextMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (patientData) return;

    const loadDefaultPatientData = async () => {
      try {
        const response = await fetch('/data/user-persona_example.json');
        if (!response.ok) {
          throw new Error('Unable to load default patient data');
        }
        const data = (await response.json()) as PatientData;
        setPatientData(data);
      } catch (error) {
        console.error('Default patient data load failed:', error);
      }
    };

    loadDefaultPatientData();
  }, [patientData]);
  const textHistoryRef = useRef<Array<{ role: 'user' | 'model'; parts: Array<{ text?: string }> }>>([]);

  const addMessage = useCallback((text: string, isUser: boolean) => {
    const msg: Message = {
      id: `${Date.now()}-${Math.random()}`,
      role: isUser ? 'user' : 'assistant',
      text,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, msg]);
  }, []);

  const { voiceState, isConnected, activeTranscript, connect, disconnect, sendTextMessage } = useGeminiLive({
    patientData,
    apiKey,
    onTranscript: addMessage,
  });

  const handleVoiceToggle = useCallback(async () => {
    if (!apiKey) {
      setIsSettingsOpen(true);
      return;
    }
    if (!patientData) {
      alert('Please load patient data first via the settings panel.');
      setIsSettingsOpen(true);
      return;
    }
    if (isConnected) {
      disconnect();
    } else {
      const historyContext = messages.length > 0 
        ? messages.map(m => `${m.role === 'user' ? 'Patient' : 'HealthTwin'}: ${m.text}`).join('\n')
        : "";
      await connect(historyContext);
    }
  }, [apiKey, patientData, isConnected, connect, disconnect, messages]);

  const handleTextSend = useCallback(async (text: string) => {
    if (!text.trim() || !patientData || !apiKey) return;
    
    addMessage(text, true);
    setIsTyping(true);
    
    try {
      const { text: response, updatedHistory } = await sendTextToGemini(
        text,
        textHistoryRef.current,
        patientData,
        apiKey
      );
      textHistoryRef.current = updatedHistory;
      addMessage(response, false);
    } catch (err) {
      addMessage(`Error: ${err instanceof Error ? err.message : 'Something went wrong'}`, false);
    } finally {
      setIsTyping(false);
    }
  }, [patientData, apiKey, addMessage]);

  const handleVoiceTextSend = useCallback((text: string) => {
    if (isConnected) {
      sendTextMessage(text);
    } else {
      handleTextSend(text);
    }
  }, [isConnected, sendTextMessage, handleTextSend]);

  const isReady = !!apiKey && !!patientData;

  return (
    <div className="min-h-screen flex flex-col overflow-y-auto" style={{ background: 'linear-gradient(135deg, #0a0e18 0%, #0d1220 50%, #0a0e18 100%)' }}>
      {/* Ambient background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-8"
          style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)', filter: 'blur(80px)' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 flex flex-col gap-3 md:flex-row md:items-center md:justify-between px-4 sm:px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #0ea5e9, #6366f1)' }}>
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7zm-3 18h6v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-1z"/>
            </svg>
          </div>
          <div>
            <h1 className="text-base font-semibold text-white">HealthTwin</h1>
            <p className="text-xs text-slate-500">AI Patient Agent</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 justify-end">
          {/* Mode toggle */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg p-1" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <button
              onClick={() => setIsTextMode(false)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                !isTextMode ? 'text-white' : 'text-slate-400 hover:text-slate-300'
              }`}
              style={!isTextMode ? { background: 'rgba(14,165,233,0.2)', border: '1px solid rgba(14,165,233,0.3)' } : {}}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
              </svg>
              Voice
            </button>
            <button
              onClick={() => setIsTextMode(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                isTextMode ? 'text-white' : 'text-slate-400 hover:text-slate-300'
              }`}
              style={isTextMode ? { background: 'rgba(14,165,233,0.2)', border: '1px solid rgba(14,165,233,0.3)' } : {}}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
              </svg>
              Text
            </button>
          </div>

          {/* Status indicator */}
          {isConnected && (
            <div className="flex items-center gap-1.5 text-xs">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400">Live</span>
            </div>
          )}

          {/* Settings */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white transition-colors"
            style={{ background: 'rgba(255,255,255,0.05)' }}
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
            </svg>
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row gap-4 p-4 max-w-7xl mx-auto w-full min-h-0">
        
        {/* Mobile: Voice orb above chat */}
        {!isTextMode && isReady && (
          <div className="block lg:hidden">
            <div className="mb-4 flex items-center justify-center">
              <VoiceOrb
                voiceState={voiceState}
                isConnected={isConnected}
                isReady={isReady}
                onToggle={handleVoiceToggle}
              />
            </div>
          </div>
        )}

        {/* Right panel: Chat */}
        <div className="flex-1 min-h-0 order-1 lg:order-none">
          <ChatPanel
            messages={messages}
            activeTranscript={activeTranscript}
            isTyping={isTyping}
            voiceState={isTextMode ? 'idle' : voiceState}
            isConnected={isConnected && !isTextMode}
            isReady={isReady}
            onSend={handleVoiceTextSend}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onVoiceToggle={handleVoiceToggle}
            showTextMode={isTextMode}
          />
        </div>

        {/* Left panel: Patient card + Voice orb */}
        <div className="w-full lg:w-80 flex flex-col gap-4 order-2 lg:order-none">
          <PatientCard patientData={patientData} />
          
          {!isTextMode && (
            <div className="hidden lg:flex flex-1 flex-col items-center justify-center min-h-64">
              <VoiceOrb
                voiceState={voiceState}
                isConnected={isConnected}
                isReady={isReady}
                onToggle={handleVoiceToggle}
              />
              {!isReady && (
                <p className="text-slate-500 text-xs mt-4 text-center max-w-48">
                  Configure your API key and load patient data in settings to begin
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Settings drawer */}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        patientData={patientData}
        onPatientDataChange={setPatientData}
      />
    </div>
  );
}
