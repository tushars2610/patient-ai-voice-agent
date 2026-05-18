'use client';

import { PatientData } from '@/lib/patientTools';

interface PatientCardProps {
  patientData: PatientData | null;
}

export default function PatientCard({ patientData }: PatientCardProps) {
  if (!patientData) {
    return (
      <div className="rounded-2xl p-4 text-center"
        style={{ background: 'rgba(15, 17, 23, 0.8)', border: '1px solid rgba(30, 39, 54, 0.6)' }}>
        <div className="w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.05)' }}>
          <svg className="w-6 h-6 text-slate-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
          </svg>
        </div>
        <p className="text-xs text-slate-500">No patient loaded</p>
      </div>
    );
  }

  const { identity, clinical_context, cgm, derived_health_signals, lab_reports } = patientData;
  const hba1c = ((lab_reports?.organ_panels as any)?.pancreas?.hba1c_percent) as number | undefined;
  const tir7 = cgm?.rolling_7_day?.tir_percent as number | undefined;

  const getControlColor = (control?: string) => {
    switch(control) {
      case 'Excellent': return '#10b981';
      case 'Good': return '#34d399';
      case 'Fair': return '#f59e0b';
      case 'Poor': return '#ef4444';
      default: return '#64748b';
    }
  };

  const getRiskColor = (risk?: string) => {
    switch(risk) {
      case 'Low': return '#10b981';
      case 'Moderate': return '#f59e0b';
      case 'High': return '#ef4444';
      case 'Very High': return '#dc2626';
      default: return '#64748b';
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: 'rgba(15, 17, 23, 0.8)', border: '1px solid rgba(30, 39, 54, 0.6)' }}>
      
      {/* Patient header */}
      <div className="px-4 pt-4 pb-3 border-b" style={{ borderColor: 'rgba(30,39,54,0.6)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #0369a1, #4f46e5)' }}>
            {identity?.first_name?.[0]}{identity?.last_name?.[0]}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {identity?.first_name} {identity?.last_name}
            </p>
            <p className="text-xs text-slate-500">
              {identity?.age_years}y • {identity?.gender} • {identity?.anthropometry?.bmi_category}
            </p>
          </div>
        </div>
        
        {/* Diagnoses */}
        {clinical_context?.diagnoses && clinical_context.diagnoses.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {clinical_context.diagnoses.map((d, i) => (
              <span key={i} className="text-xs px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(14,165,233,0.12)', color: '#38bdf8', border: '1px solid rgba(14,165,233,0.2)' }}>
                {d}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Key metrics */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* HbA1c */}
        {hba1c && (
          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs text-slate-500 mb-1">HbA1c</p>
            <p className="text-xl font-bold" style={{ color: Number(hba1c) > 7 ? '#f59e0b' : '#10b981' }}>
              {hba1c}%
            </p>
            <p className="text-xs text-slate-600 mt-0.5">Lab result</p>
          </div>
        )}

        {/* TIR */}
        {tir7 !== undefined && (
          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs text-slate-500 mb-1">TIR 7d</p>
            <p className="text-xl font-bold" style={{ color: tir7 >= 70 ? '#10b981' : tir7 >= 50 ? '#f59e0b' : '#ef4444' }}>
              {tir7}%
            </p>
            <p className="text-xs mt-0.5" style={{ color: cgm?.trend === 'improving' ? '#10b981' : '#64748b' }}>
              {cgm?.trend === 'improving' ? '↑ improving' : cgm?.trend === 'worsening' ? '↓ worsening' : '→ stable'}
            </p>
          </div>
        )}

        {/* Diabetes Control */}
        {derived_health_signals?.diabetes_control && (
          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs text-slate-500 mb-1">Control</p>
            <p className="text-base font-bold" style={{ color: getControlColor(derived_health_signals.diabetes_control) }}>
              {derived_health_signals.diabetes_control}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">Diabetes</p>
          </div>
        )}

        {/* CV Risk */}
        {derived_health_signals?.cardiovascular_risk && (
          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs text-slate-500 mb-1">CV Risk</p>
            <p className="text-base font-bold" style={{ color: getRiskColor(derived_health_signals.cardiovascular_risk) }}>
              {derived_health_signals.cardiovascular_risk}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">Cardiovascular</p>
          </div>
        )}
      </div>

      {/* Key concerns */}
      {derived_health_signals?.key_concerns && derived_health_signals.key_concerns.length > 0 && (
        <div className="px-4 pb-4">
          <p className="text-xs font-medium text-slate-500 mb-2">Key Concerns</p>
          <div className="space-y-1.5">
            {derived_health_signals.key_concerns.slice(0, 2).map((c, i) => (
              <div key={i} className="flex gap-2 items-start">
                <div className="w-1 h-1 rounded-full bg-orange-400 mt-1.5 flex-shrink-0" />
                <p className="text-xs text-slate-400 leading-relaxed">{c}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent wins */}
      {derived_health_signals?.recent_wins && derived_health_signals.recent_wins.length > 0 && (
        <div className="px-4 pb-4 border-t" style={{ borderColor: 'rgba(30,39,54,0.6)', paddingTop: 12 }}>
          <p className="text-xs font-medium text-slate-500 mb-2">Recent Wins</p>
          <div className="space-y-1.5">
            {derived_health_signals.recent_wins.slice(0, 2).map((w, i) => (
              <div key={i} className="flex gap-2 items-start">
                <div className="w-1 h-1 rounded-full bg-green-400 mt-1.5 flex-shrink-0" />
                <p className="text-xs text-slate-400 leading-relaxed">{w}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
