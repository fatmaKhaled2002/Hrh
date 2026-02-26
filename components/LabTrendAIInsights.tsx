import React, { useState, useEffect } from 'react';
import { SparklesIcon, ExclamationTriangleIcon, CheckCircleIcon, ChartBarIcon } from './ui/icons';
import { generateMetricsSummary } from '../services/geminiService';
import type { Patient } from '../types';
import { normalizeLabResults } from '../utils/labTestReference';

interface LabTrendAIInsightsProps {
  patient: Patient;
}

interface AIInsights {
  stabilityScore: number;
  trendAnalysis: string;
  topConcerns: string[];
  improvementAdvice: string;
}

export const LabTrendAIInsights: React.FC<LabTrendAIInsightsProps> = ({ patient }) => {
  const [insights, setInsights] = useState<AIInsights | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = async () => {
    if (!patient.labResults || patient.labResults.length === 0) return;
    
    setIsLoading(true);
    setError(null);
    try {
      // Create a copy of the patient with normalized lab results for better AI analysis
      const normalizedPatient = {
        ...patient,
        labResults: normalizeLabResults(patient.labResults)
      };
      const result = await generateMetricsSummary(normalizedPatient);
      setInsights(result);
    } catch (err) {
      console.error("Failed to fetch AI insights:", err);
      setError("Failed to generate AI insights. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, [patient.id]);

  if (!patient.labResults || patient.labResults.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-[3rem] p-8 shadow-xl border border-slate-100 overflow-hidden relative group">
      <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-50 rounded-full -mr-20 -mt-20 transition-transform group-hover:scale-110" />
      
      <div className="flex justify-between items-start mb-8 relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <SparklesIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">AI Trend Analysis</h2>
            <p className="text-[10px] font-black uppercase text-indigo-500 tracking-[0.2em]">Longitudinal Biomarker Insights</p>
          </div>
        </div>
        <button 
          onClick={fetchInsights} 
          disabled={isLoading}
          className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl hover:bg-indigo-100 transition-all active:scale-95 disabled:opacity-50"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
          ) : (
            <ChartBarIcon className="w-6 h-6" />
          )}
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Analyzing Biomarker Patterns...</p>
        </div>
      ) : error ? (
        <div className="py-12 text-center space-y-4">
          <ExclamationTriangleIcon className="w-12 h-12 text-rose-300 mx-auto" />
          <p className="text-sm font-bold text-slate-500">{error}</p>
          <button 
            onClick={fetchInsights}
            className="text-indigo-600 text-[10px] font-black uppercase tracking-widest hover:underline"
          >
            Retry Analysis
          </button>
        </div>
      ) : insights ? (
        <div className="space-y-8 relative z-10 animate-in fade-in duration-700">
          {/* Stability Score */}
          <div className="flex items-center justify-between bg-slate-50 rounded-[2rem] p-6 border border-slate-100">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Stability Score</p>
              <p className="text-sm font-bold text-slate-700">Overall health trend consistency</p>
            </div>
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-slate-200"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeDasharray={213.6}
                  strokeDashoffset={213.6 - (213.6 * insights.stabilityScore) / 100}
                  className={`${insights.stabilityScore > 70 ? 'text-emerald-500' : insights.stabilityScore > 40 ? 'text-amber-500' : 'text-rose-500'} transition-all duration-1000 ease-out`}
                />
              </svg>
              <span className="absolute text-xl font-black text-slate-800">{insights.stabilityScore}</span>
            </div>
          </div>

          {/* Trend Analysis */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <ChartBarIcon className="w-3 h-3" /> Narrative Analysis
            </h3>
            <p className="text-sm font-bold text-slate-700 leading-relaxed bg-indigo-50/30 p-6 rounded-[2rem] border border-indigo-50/50">
              {insights.trendAnalysis}
            </p>
          </div>

          {/* Top Concerns */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <ExclamationTriangleIcon className="w-3 h-3" /> Priority Concerns
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {insights.topConcerns.map((concern, idx) => (
                <div key={idx} className="flex items-start gap-4 p-4 bg-rose-50/50 rounded-2xl border border-rose-100/50">
                  <div className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                  <p className="text-xs font-bold text-rose-900">{concern}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Advice */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <CheckCircleIcon className="w-3 h-3" /> Actionable Insights
            </h3>
            <div className="p-6 bg-emerald-50/50 rounded-[2rem] border border-emerald-100/50">
              <p className="text-xs font-bold text-emerald-900 leading-relaxed">
                {insights.improvementAdvice}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <button 
            onClick={fetchInsights}
            className="bg-indigo-600 text-white font-black px-8 py-4 rounded-2xl text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-100 active:scale-95 transition-all"
          >
            Generate AI Insights
          </button>
        </div>
      )}
    </div>
  );
};
