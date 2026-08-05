import React, { useState } from 'react';
import { SimpleTask } from '../types';
import { 
  CheckCircle2, 
  PlayCircle, 
  Clock, 
  TrendingUp, 
  AlertCircle, 
  Info,
  Calendar
} from 'lucide-react';

interface StatusDistributionChartProps {
  tasks: SimpleTask[];
  todayStr: string;
}

export default function StatusDistributionChart({ tasks, todayStr }: StatusDistributionChartProps) {
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  // Core status counts
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'Completed').length;
  const inProgress = tasks.filter(t => t.status === 'In Progress').length;
  // Account for 'Not Yet Started' or any other non-completed/non-in-progress values
  const todo = tasks.filter(t => t.status !== 'In Progress' && t.status !== 'Completed').length;
  const overdue = tasks.filter(t => t.status !== 'Completed' && t.dueDate < todayStr).length;

  // Percentage Helpers
  const getPct = (val: number) => (total > 0 ? Math.round((val / total) * 100) : 0);
  const completedPct = getPct(completed);
  const inProgressPct = getPct(inProgress);
  const todoPct = getPct(todo);
  const overduePct = getPct(overdue);

  // Calculated Productivity Index
  // Formula: Priority-weighted completion rate
  // High Priority = 3x weight, Medium = 2x, Low = 1x
  const getProductivityIndex = () => {
    if (total === 0) return 0;
    let totalWeight = 0;
    let completedWeight = 0;

    tasks.forEach(t => {
      const weight = t.priority === 'High' ? 3 : t.priority === 'Medium' ? 2 : 1;
      totalWeight += weight;
      if (t.status === 'Completed') {
        completedWeight += weight;
      }
    });

    return Math.round((completedWeight / totalWeight) * 100);
  };

  const productivityIndex = getProductivityIndex();

  // Color mappings
  const segments = [
    { 
      key: 'completed', 
      label: 'Completed', 
      value: completed, 
      pct: completedPct, 
      color: 'stroke-emerald-500 text-emerald-600 bg-emerald-50 border-emerald-100',
      fillColor: '#10b981',
      hoverColor: 'stroke-emerald-600',
      icon: CheckCircle2,
      desc: 'Formally closed & audited records'
    },
    { 
      key: 'inProgress', 
      label: 'In Progress', 
      value: inProgress, 
      pct: inProgressPct, 
      color: 'stroke-indigo-550 text-indigo-700 bg-indigo-50 border-indigo-100',
      fillColor: '#6366f1',
      hoverColor: 'stroke-indigo-700',
      icon: PlayCircle,
      desc: 'Active operational workflows'
    },
    { 
      key: 'todo', 
      label: 'Pending / Not Yet Started', 
      value: todo, 
      pct: todoPct, 
      color: 'stroke-amber-400 text-amber-700 bg-amber-50 border-amber-100',
      fillColor: '#f59e0b',
      hoverColor: 'stroke-amber-500',
      icon: Clock,
      desc: 'Awaiting initial resource pull'
    }
  ];

  // SVG parameters for donut chart
  const radius = 55;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  
  // Calculate offsets for stacked SVG circle segments
  let accumulatedPercent = 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <TrendingUp className="h-4.5 w-4.5 text-indigo-600" />
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Productivity & Task Distribution Engine</h3>
        </div>
        <span className="text-[9px] bg-slate-200 text-slate-600 border border-slate-300 px-2 py-0.5 rounded font-mono font-bold">
          LIVE METRICS
        </span>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* Main Side-by-Side Visualization Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          
          {/* SVG Donut Chart Column (md:col-span-4) */}
          <div className="md:col-span-5 flex flex-col items-center justify-center p-2 relative">
            <div className="relative w-40 h-40 flex items-center justify-center">
              
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
                {/* Background Track */}
                <circle 
                  cx="70" 
                  cy="70" 
                  r={radius} 
                  className="stroke-slate-100" 
                  strokeWidth={strokeWidth}
                  fill="transparent" 
                />

                {/* Status Segments */}
                {segments.map((s) => {
                  if (s.value === 0) return null;
                  const segmentLength = (s.pct / 100) * circumference;
                  const strokeOffset = circumference - segmentLength;
                  const currentRotation = (accumulatedPercent / 100) * 360;
                  accumulatedPercent += s.pct;

                  const isHovered = hoveredSegment === s.key;

                  return (
                    <circle
                      key={s.key}
                      cx="70"
                      cy="70"
                      r={radius}
                      className={`fill-none transition-all duration-300 cursor-pointer ${s.color.split(' ')[0]} ${isHovered ? s.hoverColor : ''}`}
                      strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeOffset}
                      strokeLinecap="round"
                      transform={`rotate(${currentRotation} 70 70)`}
                      onMouseEnter={() => setHoveredSegment(s.key)}
                      onMouseLeave={() => setHoveredSegment(null)}
                      style={{ transformOrigin: 'center' }}
                    />
                  );
                })}
              </svg>

              {/* Central Text Panel */}
              <div className="absolute flex flex-col items-center justify-center text-center select-none bg-white rounded-full w-24 h-24 shadow-2xs border border-slate-100">
                {hoveredSegment ? (
                  (() => {
                    const activeMatch = segments.find(s => s.key === hoveredSegment);
                    return activeMatch ? (
                      <div className="animate-fadeIn">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-tight block">
                          {activeMatch.label}
                        </span>
                        <span className="text-xl font-black text-slate-900 block font-mono">
                          {activeMatch.value}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {activeMatch.pct}% share
                        </span>
                      </div>
                    ) : null;
                  })()
                ) : (
                  <div className="animate-fadeIn">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block leading-none">
                      Backlog
                    </span>
                    <span className="text-2xl font-black text-indigo-700 block font-mono my-0.5">
                      {total}
                    </span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight block">
                      Total Tasks
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Helper Hint */}
            <span className="text-[9.5px] text-slate-400 font-medium text-center mt-3 block">
              Hover segments to isolate distribution statistics
            </span>
          </div>

          {/* Core Analytics Breakdown Column (md:col-span-7) */}
          <div className="md:col-span-7 space-y-4">
            
            {/* Status Breakdown Legend & Progress Metrics */}
            <div className="space-y-3">
              {segments.map((s) => {
                const isHovered = hoveredSegment === s.key;
                const IconComponent = s.icon;
                return (
                  <div 
                    key={s.key} 
                    className={`p-3.5 rounded-xl border transition-all flex flex-col space-y-2 ${
                      isHovered ? 'bg-slate-50/80 border-slate-300 scale-[1.01] shadow-2xs' : 'bg-white border-slate-200/80 hover:bg-slate-50/40'
                    }`}
                    onMouseEnter={() => setHoveredSegment(s.key)}
                    onMouseLeave={() => setHoveredSegment(null)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className={`h-6.5 w-6.5 rounded-lg flex items-center justify-center border ${s.color.split(' ').slice(1).join(' ')}`}>
                          <IconComponent className="h-4 w-4 shrink-0" />
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 text-xs block">{s.label}</span>
                          <span className="text-[9px] text-slate-450 block font-medium leading-none">{s.desc}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-black text-slate-900 font-mono block">
                          {s.value} <span className="text-slate-400 font-normal text-[10px]">({s.pct}%)</span>
                        </span>
                      </div>
                    </div>

                    {/* Styled Micro-progress Bar */}
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${s.pct}%`,
                          backgroundColor: s.fillColor
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Overdue/Breach Alert Box if active */}
            {overdue > 0 && (
              <div className="flex items-start space-x-3 p-3 rounded-xl bg-red-50 border border-red-100 border-dashed">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5 leading-tight">
                  <span className="text-[10.5px] font-bold text-red-950 block">Risk Detected: Out-of-SLA Pending Backlog</span>
                  <span className="text-[9px] text-slate-500 block leading-normal">
                    <strong className="text-red-700 font-bold">{overdue} task(s)</strong> are currently past due, accounting for <strong className="text-red-600 font-bold">{overduePct}%</strong> of overall task allocation.
                  </span>
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Bottom Level Analytics Belt: Productivity Indicators */}
        <div className="pt-4 border-t border-slate-150 grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Productivity Velocity Rating */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[9.5px] text-slate-400 uppercase tracking-wider font-extrabold block">Productivity Score</span>
              <span className="text-[11px] text-slate-600 leading-normal block">
                Weighted by system priority constraints
              </span>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-2xl font-black text-indigo-700 leading-none">
                {productivityIndex}%
              </div>
              <span className={`text-[8.5px] font-bold uppercase tracking-wider px-1.5 py-0.3 rounded border font-sans inline-block mt-1 ${
                productivityIndex >= 80 ? 'bg-emerald-50 text-emerald-800 border-emerald-100' :
                productivityIndex >= 50 ? 'bg-amber-50 text-amber-850 border-amber-100' : 'bg-red-50 text-red-750 border-red-100'
              }`}>
                {productivityIndex >= 80 ? 'OPTIMAL' : productivityIndex >= 50 ? 'STABLE' : 'ATTENTION'}
              </span>
            </div>
          </div>

          {/* SLA Distribution Audit summary */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[9.5px] text-slate-400 uppercase tracking-wider font-extrabold block">Task Clearance Velocity</span>
              <span className="text-[11px] text-slate-600 leading-normal block">
                Resource execution speed & backlog ratio
              </span>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-2xl font-black text-slate-800 leading-none">
                {completedPct}%
              </div>
              <span className="text-[8.5px] bg-slate-200 text-slate-600 border border-slate-250 px-1.5 py-0.3 rounded font-bold uppercase tracking-wider inline-block mt-1">
                Completed Ratio
              </span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
