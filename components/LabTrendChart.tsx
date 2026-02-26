
import React, { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import type { Patient, LabResult } from '../types';
import { Card } from './ui/Card';
// Added BeakerIcon to imports to fix the error on line 61
import { ChartBarIcon, ClockIcon, ExclamationTriangleIcon, ChevronDownIcon, CheckCircleIcon, BeakerIcon, ArrowDownTrayIcon, XIcon } from './ui/icons';
import { commonLabTests, normalizeLabTestName } from '../utils/labTestReference';

interface LabTrendChartProps {
  patient: Patient;
}

const CHART_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-5 rounded-[1.5rem] shadow-2xl border border-white/10 backdrop-blur-xl min-w-[200px]">
          <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-3">{label}</p>
          <div className="space-y-3">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-[10px] font-bold text-slate-300 uppercase">{entry.name}</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <p className="text-sm font-black tracking-tighter">{entry.value}</p>
                  <span className="text-[8px] font-bold text-slate-500 uppercase">{entry.payload.units?.[entry.name] || ''}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
};

export const LabTrendChart: React.FC<LabTrendChartProps> = ({ patient }) => {
  const normalizedLabResults = useMemo(() => {
    return (patient.labResults || []).map(r => ({
      ...r,
      testName: normalizeLabTestName(r.testName)
    }));
  }, [patient.labResults]);

  const availableTests = useMemo(() => {
    const testNames = new Set(normalizedLabResults.map(r => r.testName));
    return Array.from(testNames);
  }, [normalizedLabResults]);

  const [selectedTests, setSelectedTests] = useState<string[]>(availableTests[0] ? [availableTests[0]] : []);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const filteredResults = useMemo(() => {
    let results = normalizedLabResults.filter(r => selectedTests.includes(r.testName));
    
    if (startDate) {
      results = results.filter(r => new Date(r.date) >= new Date(startDate));
    }
    if (endDate) {
      results = results.filter(r => new Date(r.date) <= new Date(endDate));
    }
    
    return results.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [normalizedLabResults, selectedTests, startDate, endDate]);

  const chartData = useMemo(() => {
    const dateMap = new Map<string, any>();
    
    filteredResults.forEach(r => {
      const dateKey = r.date;
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, {
          date: dateKey,
          dateLabel: new Date(dateKey).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          units: {}
        });
      }
      const entry = dateMap.get(dateKey);
      entry[r.testName] = r.value;
      entry.units[r.testName] = r.unit;
    });
    
    return Array.from(dateMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredResults]);

  const handleExportCSV = () => {
    if (filteredResults.length === 0) return;
    
    const headers = ['Date', 'Test Name', 'Value', 'Unit', 'Risk Level'];
    const rows = filteredResults.map(r => [
      r.date,
      r.testName,
      r.value,
      r.unit,
      r.riskLevel
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `lab_trends_${patient.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleTest = (test: string) => {
    setSelectedTests(prev => 
      prev.includes(test) 
        ? prev.filter(t => t !== test) 
        : [...prev, test]
    );
  };

  if (availableTests.length === 0) {
    return (
        <Card title="Lab Analytics Studio" icon={<ChartBarIcon />}>
            <div className="py-24 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-200 mx-auto mb-6">
                <BeakerIcon className="w-8 h-8" />
              </div>
              <p className="text-slate-400 font-black uppercase tracking-widest text-xs">No lab metrics available for analysis.</p>
            </div>
        </Card>
    );
  }

  return (
    <div className="space-y-10">
      <Card 
        title="Biomarker Trend Analysis" 
        icon={<ChartBarIcon />} 
        subtitle={`${selectedTests.length} metrics active`}
        extra={
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-all"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Export
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-8">
            {/* Compact Multi-Test Selector */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Metric Selection</label>
              <div className="relative group">
                <div className="w-full bg-slate-50 rounded-[1.5rem] px-6 py-5 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-all border-2 border-transparent focus-within:border-indigo-100">
                  <div className="flex flex-wrap gap-2 max-h-[120px] overflow-y-auto hide-scrollbar">
                    {selectedTests.length > 0 ? (
                      selectedTests.map(test => (
                        <span key={test} className="bg-indigo-600 text-white text-[9px] font-black uppercase px-3 py-1.5 rounded-lg flex items-center gap-2">
                          {test}
                          <button onClick={(e) => { e.stopPropagation(); toggleTest(test); }} className="hover:text-rose-200">
                            <XIcon className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 text-xs font-bold">Select biomarkers to analyze...</span>
                    )}
                  </div>
                  <ChevronDownIcon className="w-4 h-4 text-slate-400 shrink-0 ml-4" />
                </div>
                
                {/* Dropdown Menu */}
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[2rem] shadow-2xl border border-slate-100 z-50 p-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all max-h-[300px] overflow-y-auto">
                  <div className="grid grid-cols-1 gap-1">
                    {availableTests.map(test => {
                      const isSelected = selectedTests.includes(test);
                      const ref = commonLabTests.find(t => t.name === test);
                      return (
                        <button
                          key={test}
                          onClick={() => toggleTest(test)}
                          className={`w-full text-left px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-between ${
                            isSelected ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-50 text-slate-500'
                          }`}
                        >
                          <span>{test}</span>
                          {ref && <span className="opacity-40 text-[8px]">{ref.normalRange.min}-{ref.normalRange.max} {ref.standardUnit}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Date Range Filter */}
            <div className="bg-slate-50/50 p-6 rounded-[2.5rem] border border-slate-100 space-y-6">
              <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Time Horizon</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">From</label>
                  <input 
                    type="date" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-white border-none rounded-xl px-4 py-3 text-[10px] font-bold text-slate-800 focus:ring-2 focus:ring-indigo-100 outline-none shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">To</label>
                  <input 
                    type="date" 
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-white border-none rounded-xl px-4 py-3 text-[10px] font-bold text-slate-800 focus:ring-2 focus:ring-indigo-100 outline-none shadow-sm"
                  />
                </div>
              </div>
            </div>

            {selectedTests.length === 1 && (
              <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl shadow-indigo-100/20">
                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Reference Range</span>
                {(() => {
                  const ref = commonLabTests.find(t => t.name === selectedTests[0]);
                  if (!ref) return <p className="mt-4 text-xs font-bold text-slate-500 italic">No reference data available</p>;
                  return (
                    <>
                      <div className="mt-4 flex items-baseline space-x-3">
                        <p className="text-3xl font-black tracking-tighter">
                          {ref.normalRange.min} — {ref.normalRange.max}
                        </p>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{ref.standardUnit}</span>
                      </div>
                      <div className="mt-8 flex items-center space-x-2 p-4 bg-white/5 rounded-2xl border border-white/10">
                        <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Clinical Standard</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="lg:col-span-8 h-[400px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    {selectedTests.map((test, idx) => (
                      <linearGradient key={test} id={`color-${test}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS[idx % CHART_COLORS.length]} stopOpacity={0.1}/>
                        <stop offset="95%" stopColor={CHART_COLORS[idx % CHART_COLORS.length]} stopOpacity={0}/>
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="dateLabel" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} 
                    dy={15} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} 
                    dx={-10}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    verticalAlign="top" 
                    align="right" 
                    iconType="circle"
                    content={({ payload }) => (
                      <div className="flex gap-4 mb-6">
                        {payload?.map((entry: any, index: number) => (
                          <div key={index} className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{entry.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  />
                  {selectedTests.map((test, idx) => (
                    <Area 
                      key={test}
                      type="monotone" 
                      dataKey={test} 
                      name={test}
                      stroke={CHART_COLORS[idx % CHART_COLORS.length]} 
                      strokeWidth={4} 
                      fillOpacity={1} 
                      fill={`url(#color-${test})`} 
                      dot={{ r: 4, fill: CHART_COLORS[idx % CHART_COLORS.length], strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 6, strokeWidth: 0, fill: CHART_COLORS[idx % CHART_COLORS.length] }}
                      connectNulls
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 rounded-[3rem] border-4 border-dashed border-slate-100">
                 <ClockIcon className="w-12 h-12 text-slate-200 mb-4" />
                 <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">No data available for selected criteria</p>
              </div>
            )}
          </div>
        </div>
      </Card>
      
      {/* Historical Logs List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredResults.slice().reverse().map((entry) => (
          <div key={entry.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
            <div className="flex justify-between items-start mb-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">{entry.testName}</span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  {new Date(entry.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm ${
                entry.riskLevel === 'High' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
              }`}>
                {entry.riskLevel}
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <p className="text-4xl font-black text-slate-900 tracking-tighter">{entry.value}</p>
              <span className="text-sm font-bold text-slate-300 uppercase">{entry.unit}</span>
            </div>
            {entry.riskLevel === 'High' && (
              <div className="mt-8 flex items-start space-x-3 p-4 bg-rose-50 rounded-2xl border border-rose-100">
                <ExclamationTriangleIcon className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-rose-800 font-black leading-relaxed">
                  Metric exceeds clinical safety threshold. Review medication efficacy and lifestyle factors.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
