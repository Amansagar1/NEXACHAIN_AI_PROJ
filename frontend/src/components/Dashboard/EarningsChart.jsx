'use client';

import React from 'react';
import { LuTrendingUp } from 'react-icons/lu';

const EarningsChart = ({ roiHistory = [], referralIncome = [] }) => {
  // -------------------- Combine and sort all earnings by date --------------------
  const earningsByDate = {};
  
  // -------------------- Process ROI History --------------------
  roiHistory.forEach(item => {
    const dateStr = item.dateString || new Date(item.date).toISOString().split('T')[0];
    earningsByDate[dateStr] = (earningsByDate[dateStr] || 0) + item.amount;
  });

  // -------------------- Process Referral Level Income --------------------
  referralIncome.forEach(item => {
    const dateStr = new Date(item.date).toISOString().split('T')[0];
    earningsByDate[dateStr] = (earningsByDate[dateStr] || 0) + item.amount;
  });

  // -------------------- Sort dates --------------------
  const sortedDates = Object.keys(earningsByDate).sort().slice(-7); // Last 7 days with data
  const values = sortedDates.map(date => Number(earningsByDate[date].toFixed(2)));

  // -------------------- If no data, show mockup data or empty state --------------------
  const hasData = values.length > 0;
  const displayDates = hasData ? sortedDates : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const displayValues = hasData ? values : [0, 0, 0, 0, 0, 0, 0];

  // -------------------- Chart plotting math --------------------
  const width = 500;
  const height = 150;
  const paddingLeft = 45;   // Give extra room for left labels (e.g. ₹15)
  const paddingRight = 45;  // Give extra room for right labels
  const paddingTop = 25;
  const paddingBottom = 25;
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxValue = Math.max(...displayValues, 100);
  const minValue = 0;

  // -------------------- Generate points --------------------
  const points = displayValues.map((val, idx) => {
    const x = displayValues.length > 1 
      ? paddingLeft + (idx * (chartWidth / (displayValues.length - 1)))
      : paddingLeft + chartWidth / 2;
    const y = paddingTop + chartHeight - ((val - minValue) / (maxValue - minValue)) * chartHeight;
    return { x, y, value: val };
  });

  // -------------------- Path strings --------------------
  let linePath = '';
  let areaPath = '';

  if (points.length > 0) {
    if (points.length === 1) {
      // For a single point, render a small flat line segment centered
      const p = points[0];
      linePath = `M ${p.x - 15} ${p.y} L ${p.x + 15} ${p.y}`;
      areaPath = `M ${p.x - 15} ${p.y} L ${p.x + 15} ${p.y} L ${p.x + 15} ${paddingTop + chartHeight} L ${p.x - 15} ${paddingTop + chartHeight} Z`;
    } else {
      linePath = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
      areaPath = `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`;
    }
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all duration-200 shadow-sm relative overflow-hidden mb-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-1.5 text-[0.9rem] font-bold text-zinc-100">
          <LuTrendingUp className="text-emerald-400" size={16} />
          <span>Earnings Trajectory (Active Days)</span>
        </div>
        {hasData && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-950/40 text-emerald-400">
            Max: ₹{maxValue.toFixed(2)}
          </span>
        )}
      </div>

      <div className="relative w-full">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" className="overflow-visible">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* -------------------- Grid lines -------------------- */}
          <line 
            x1={paddingLeft} y1={paddingTop} 
            x2={width - paddingRight} y2={paddingTop} 
            stroke="#27272a" strokeDasharray="3,3" 
          />
          <line 
            x1={paddingLeft} y1={paddingTop + chartHeight / 2} 
            x2={width - paddingRight} y2={paddingTop + chartHeight / 2} 
            stroke="#27272a" strokeDasharray="3,3" 
          />
          <line 
            x1={paddingLeft} y1={paddingTop + chartHeight} 
            x2={width - paddingRight} y2={paddingTop + chartHeight} 
            stroke="#27272a" 
          />

          {/* -------------------- Render Area & Line -------------------- */}
          {hasData && (
            <>
              <path d={areaPath} fill="url(#chartGradient)" />
              <path d={linePath} fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" />
            </>
          )}

          {/* -------------------- Data Points -------------------- */}
          {hasData && points.map((p, idx) => (
            <g key={idx}>
              <circle 
                cx={p.x} cy={p.y} r="3" 
                fill="#09090b" stroke="#6366f1" strokeWidth="1.5" 
              />
              <text 
                x={p.x} y={p.y - 8} 
                textAnchor="middle" 
                fontSize="8.5" 
                fill="#fafafa"
                fontWeight="500"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              >
                ₹{p.value.toFixed(0)}
              </text>
            </g>
          ))}

          {/* -------------------- X Axis Labels -------------------- */}
          {displayDates.map((date, idx) => {
            const x = displayDates.length > 1
              ? paddingLeft + (idx * (chartWidth / (displayDates.length - 1)))
              : paddingLeft + chartWidth / 2;
            const label = date.includes('-') ? date.substring(5) : date; // Show MM-DD
            return (
              <text 
                key={idx} x={x} y={height - 5} 
                textAnchor="middle" 
                fontSize="9" 
                fill="#71717a"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {label}
              </text>
            );
          })}
        </svg>

        {!hasData && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/60 backdrop-blur-[1px] text-zinc-500 text-xs">
            No earnings logs recorded yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default EarningsChart;
