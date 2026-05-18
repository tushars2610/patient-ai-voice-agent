'use client';

import { useRef, useState, DragEvent, ChangeEvent } from 'react';
import { PatientData } from '@/lib/patientTools';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  patientData: PatientData | null;
  onPatientDataChange: (data: PatientData | null) => void;
}

export default function SettingsDrawer({
  isOpen, onClose, apiKey, patientData, onPatientDataChange
}: SettingsDrawerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFile = async (file: File) => {
    if (!file.name.endsWith('.json')) {
      setLoadError('Please upload a valid JSON file');
      return;
    }
    setIsLoading(true);
    setLoadError('');
    try {
      const text = await file.text();
      const data = JSON.parse(text) as PatientData;
      onPatientDataChange(data);
    } catch {
      setLoadError('Invalid JSON file. Please check the file format.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) loadFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  };

  const clearPatientData = () => {
    onPatientDataChange(null);
    setLoadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md flex flex-col"
        style={{
          background: 'rgba(10, 14, 24, 0.98)',
          borderLeft: '1px solid rgba(30, 39, 54, 0.8)',
          backdropFilter: 'blur(20px)',
        }}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b"
          style={{ borderColor: 'rgba(30, 39, 54, 0.8)' }}>
          <div>
            <h2 className="text-base font-semibold text-white">Settings</h2>
            <p className="text-xs text-slate-500 mt-0.5">Configure your AI health agent</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white transition-colors"
            style={{ background: 'rgba(255,255,255,0.05)' }}
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* API Key section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.3), rgba(99,102,241,0.3))' }}>
                <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.65 10A6 6 0 1 0 17 14.35L22 19l-2 2-5-5A8 8 0 1 1 14.35 12l-.66.54c.2.46.31.96.31 1.46z"/>
                </svg>
              </div>
              <h3 className="text-sm font-medium text-slate-200">Gemini API Key</h3>
            </div>

            <div className="rounded-xl p-4"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <p className="text-sm text-slate-200 mb-2">
                {apiKey ? 'Loaded from environment.' : 'No Gemini API key found.'}
              </p>
              <p className={`text-xs ${apiKey ? 'text-slate-400' : 'text-rose-300'}`}>
                {apiKey
                  ? 'The app reads your key from NEXT_PUBLIC_GEMINI_API_KEY in .env.local.'
                  : 'Create a .env.local file and add NEXT_PUBLIC_GEMINI_API_KEY, then restart the app.'}
              </p>
            </div>

            {apiKey && (
              <div className="mt-2 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                <p className="text-xs text-green-400">API key configured</p>
              </div>
            )}

            <p className="text-xs text-slate-600 mt-2">
              Get your key from{' '}
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 transition-colors">
                Google AI Studio →
              </a>
            </p>
          </section>

          {/* Patient data section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.3), rgba(6,182,212,0.3))' }}>
                <svg className="w-3 h-3 text-emerald-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
                </svg>
              </div>
              <h3 className="text-sm font-medium text-slate-200">Patient Data (JSON)</h3>
            </div>

            {patientData ? (
              <div className="rounded-xl p-4"
                style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #0369a1, #4f46e5)' }}>
                      {patientData.identity?.first_name?.[0]}{patientData.identity?.last_name?.[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-emerald-300">
                        {patientData.identity?.first_name} {patientData.identity?.last_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {patientData.clinical_context?.diagnoses?.join(' • ')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={clearPatientData}
                    className="text-xs text-red-400 hover:text-red-300 transition-colors px-2 py-1 rounded"
                    style={{ background: 'rgba(239,68,68,0.1)' }}
                  >
                    Remove
                  </button>
                </div>
                
                {/* Feature completeness */}
                {patientData._meta && (
                  <div className="mt-3">
                    <p className="text-xs text-slate-500 mb-2">Data available:</p>
                    <div className="flex flex-wrap gap-1">
                      {Object.entries((patientData._meta as Record<string, unknown>).feature_completeness || {})
                        .filter(([, v]) => v === true)
                        .map(([key]) => (
                          <span key={key} className="text-xs px-2 py-0.5 rounded-full"
                            style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}>
                            {key.replace('has_', '').replace('_', ' ')}
                          </span>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Drop zone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl p-6 text-center cursor-pointer transition-all"
                  style={{
                    background: isDragging ? 'rgba(14,165,233,0.1)' : 'rgba(255,255,255,0.02)',
                    border: `2px dashed ${isDragging ? 'rgba(14,165,233,0.5)' : 'rgba(255,255,255,0.08)'}`,
                  }}
                >
                  {isLoading ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-8 h-8 rounded-full border-2 animate-spin"
                        style={{ borderColor: '#0ea5e9 transparent transparent transparent' }} />
                      <p className="text-xs text-slate-400">Loading patient data...</p>
                    </div>
                  ) : (
                    <>
                      <svg className="w-8 h-8 mx-auto mb-2 text-slate-600" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/>
                      </svg>
                      <p className="text-sm text-slate-400 mb-1">Drop patient JSON here</p>
                      <p className="text-xs text-slate-600">or click to browse</p>
                    </>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {loadError && (
                  <p className="text-xs text-red-400 mt-2">{loadError}</p>
                )}
              </>
            )}
          </section>

          {/* How to use */}
          <section>
            <h3 className="text-sm font-medium text-slate-400 mb-3">Sample Questions</h3>
            <div className="space-y-1.5">
              {[
                "Give me my 7-day glucose report",
                "Why is my HbA1c still 7.4% even though my glucose trend is improving?",
                "Why do I feel fatigued after lunch?",
                "What medications am I on and how adherent am I?",
                "How is my blood pressure?",
                "What foods should I avoid?",
              ].map((q, i) => (
                <div key={i} className="flex items-start gap-2 py-1.5">
                  <div className="w-1 h-1 rounded-full bg-slate-600 mt-2 flex-shrink-0" />
                  <p className="text-xs text-slate-500 leading-relaxed">{q}</p>
                </div>
              ))}
            </div>
          </section>

          {/* About */}
          <section className="rounded-xl p-4"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs text-slate-500 leading-relaxed">
              <span className="text-slate-300 font-medium">HealthTwin</span> uses Gemini 2.5 Flash Native Audio for real-time voice, with automatic barge-in detection. Patient data stays local — only your queries and the relevant extracted data are sent to Gemini.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
