import React, { useState } from 'react';

// 1. REVENUE VS EXPENSE TREND CHART (LINE / AREA)
export function RevenueTrendChart({ data = [] }) {
  if (data.length === 0) return <div className="chart-placeholder">No data available</div>;

  const width = 500;
  const height = 200;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Find max value to scale the Y-axis
  const maxVal = Math.max(
    ...data.map(d => Math.max(d.revenue, d.expense)),
    100 // fallback min max
  ) * 1.15; // 15% padding at top

  // Calculate coordinates
  const points = data.map((d, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * chartWidth;
    const yRevenue = paddingTop + chartHeight - (d.revenue / maxVal) * chartHeight;
    const yExpense = paddingTop + chartHeight - (d.expense / maxVal) * chartHeight;
    return { x, yRevenue, yExpense, ...d };
  });

  // Construct SVG paths
  const revenuePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yRevenue}`).join(' ');
  const expensePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yExpense}`).join(' ');

  // Closed paths for area shading
  const revenueArea = `${revenuePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`;
  const expenseArea = `${expensePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`;

  const [hoveredIdx, setHoveredIdx] = useState(null);

  return (
    <div className="chart-wrapper">
      <div className="chart-legend">
        <div className="legend-item">
          <span className="legend-dot color-revenue"></span>
          <span>Revenue</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot color-expense"></span>
          <span>Expenses</span>
        </div>
      </div>
      
      <div className="svg-container">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--success)" stopOpacity="0.25"/>
              <stop offset="100%" stopColor="var(--success)" stopOpacity="0.0"/>
            </linearGradient>
            <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--danger)" stopOpacity="0.25"/>
              <stop offset="100%" stopColor="var(--danger)" stopOpacity="0.0"/>
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const y = paddingTop + chartHeight * ratio;
            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="var(--border)" strokeWidth="1" strokeDasharray="4 4" />
                <text x={paddingLeft - 8} y={y + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">
                  {Math.round(maxVal * (1 - ratio))}
                </text>
              </g>
            );
          })}

          {/* Areas */}
          <path d={revenueArea} fill="url(#revenueGrad)" />
          <path d={expenseArea} fill="url(#expenseGrad)" />

          {/* Lines */}
          <path d={revenuePath} fill="none" stroke="var(--success)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d={expensePath} fill="none" stroke="var(--danger)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {/* Node Circles & Hover Detection */}
          {points.map((p, idx) => (
            <g key={idx} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)}>
              {/* Highlight line on hover */}
              {hoveredIdx === idx && (
                <line x1={p.x} y1={paddingTop} x2={p.x} y2={paddingTop + chartHeight} stroke="var(--border)" strokeWidth="1.5" />
              )}
              
              <circle cx={p.x} cy={p.yRevenue} r={hoveredIdx === idx ? 6 : 4} fill="var(--surface)" stroke="var(--success)" strokeWidth="3" style={{ transition: 'all 0.1s' }} />
              <circle cx={p.x} cy={p.yExpense} r={hoveredIdx === idx ? 6 : 4} fill="var(--surface)" stroke="var(--danger)" strokeWidth="3" style={{ transition: 'all 0.1s' }} />

              {/* Month label */}
              <text x={p.x} y={height - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-secondary)">
                {p.month}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="chart-tooltip animate-fade-in">
          <p className="tooltip-title">{points[hoveredIdx].month}</p>
          <p className="tooltip-row"><span className="dot success"></span> Revenue: <strong>${points[hoveredIdx].revenue.toLocaleString()}</strong></p>
          <p className="tooltip-row"><span className="dot danger"></span> Expense: <strong>${points[hoveredIdx].expense.toLocaleString()}</strong></p>
        </div>
      )}

      <style>{`
        .chart-wrapper {
          position: relative;
          width: 100%;
        }
        .chart-legend {
          display: flex;
          gap: 16px;
          justify-content: flex-end;
          margin-bottom: 12px;
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-secondary);
        }
        .legend-item {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .legend-dot {
          width: 8px;
          height: 8px;
          border-radius: var(--radius-full);
        }
        .color-revenue { background-color: var(--success); }
        .color-expense { background-color: var(--danger); }
        .svg-container {
          width: 100%;
          height: 200px;
        }
        .chart-tooltip {
          position: absolute;
          top: 10px;
          left: 12px;
          background-color: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 8px 12px;
          box-shadow: var(--shadow-md);
          pointer-events: none;
          z-index: 10;
        }
        .tooltip-title {
          font-size: 0.8rem;
          font-weight: 700;
          margin-bottom: 4px;
        }
        .tooltip-row {
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--text-secondary);
        }
        .tooltip-row .dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        .tooltip-row .dot.success { background-color: var(--success); }
        .tooltip-row .dot.danger { background-color: var(--danger); }
        .chart-placeholder {
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
}

// 2. INVOICE STATUS DISTRIBUTION (DONUT / PIE)
export function StatusPieChart({ data = { labels: [], data: [] } }) {
  const values = data.data || [];
  const labels = data.labels || [];
  const total = values.reduce((sum, v) => sum + v, 0);

  if (total === 0) return <div className="chart-placeholder">No active invoices</div>;

  // Donut SVG constants
  const size = 180;
  const radius = 55;
  const circumference = 2 * Math.PI * radius;
  const strokeWidth = 14;
  const center = size / 2;

  // HSL Color mappings matching our status tags
  const colors = [
    'var(--success)', // Paid
    'var(--warning)', // Pending/Partial
    'var(--danger)',  // Overdue
    'var(--text-muted)' // Draft/Cancelled
  ];

  let accumulatedPercent = 0;

  return (
    <div className="donut-wrapper">
      <div className="donut-chart-container">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background circle */}
          <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--border)" strokeWidth={strokeWidth} />
          
          {/* Active slices */}
          {values.map((val, idx) => {
            if (val === 0) return null;
            const percent = val / total;
            const strokeDash = percent * circumference;
            const strokeOffset = circumference - strokeDash + (accumulatedPercent * circumference);
            accumulatedPercent -= percent;

            return (
              <circle
                key={idx}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={colors[idx]}
                strokeWidth={strokeWidth}
                strokeDasharray={`${strokeDash} ${circumference}`}
                strokeDashoffset={strokeOffset}
                transform={`rotate(-90 ${center} ${center})`}
                strokeLinecap="round"
                className="donut-slice"
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            );
          })}
        </svg>
        <div className="donut-center-text">
          <span className="donut-total-num">{total}</span>
          <span className="donut-total-lbl">Total</span>
        </div>
      </div>

      <div className="donut-legend-grid">
        {labels.map((lbl, idx) => {
          const val = values[idx] || 0;
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          return (
            <div key={idx} className="legend-row">
              <span className="legend-indicator" style={{ backgroundColor: colors[idx] }}></span>
              <span className="legend-label">{lbl}</span>
              <span className="legend-value">{val} ({pct}%)</span>
            </div>
          );
        })}
      </div>

      <style>{`
        .donut-wrapper {
          display: flex;
          align-items: center;
          gap: 20px;
          width: 100%;
        }
        @media (max-width: 575px) {
          .donut-wrapper {
            flex-direction: column;
            gap: 16px;
          }
        }
        .donut-chart-container {
          position: relative;
          width: 180px;
          height: 180px;
          flex-shrink: 0;
        }
        .donut-slice {
          transform-origin: center;
        }
        .donut-center-text {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          text-align: center;
          display: flex;
          flex-direction: column;
        }
        .donut-total-num {
          font-size: 1.5rem;
          font-weight: 800;
          color: var(--text-primary);
          line-height: 1;
        }
        .donut-total-lbl {
          font-size: 0.75rem;
          text-transform: uppercase;
          color: var(--text-muted);
          font-weight: 700;
          letter-spacing: 0.05em;
          margin-top: 2px;
        }
        .donut-legend-grid {
          display: flex;
          flex-direction: column;
          gap: 10px;
          flex-grow: 1;
        }
        .legend-row {
          display: flex;
          align-items: center;
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .legend-indicator {
          width: 8px;
          height: 8px;
          border-radius: var(--radius-full);
          margin-right: 8px;
          flex-shrink: 0;
        }
        .legend-label {
          flex-grow: 1;
        }
        .legend-value {
          font-weight: 700;
          color: var(--text-primary);
          padding-left: 12px;
        }
      `}</style>
    </div>
  );
}

// 3. CUSTOMER GROWTH CHART (BAR CHART)
export function CustomerGrowthChart({ data = { labels: [], data: [] } }) {
  const values = data.data || [];
  const labels = data.labels || [];

  if (values.length === 0) return <div className="chart-placeholder">No growth logs</div>;

  const width = 500;
  const height = 200;
  const paddingLeft = 35;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...values, 5) * 1.15;

  const barCount = values.length;
  const barGap = 16;
  const totalGapsWidth = barGap * (barCount - 1);
  const barWidth = (chartWidth - totalGapsWidth) / barCount;

  return (
    <div className="chart-wrapper">
      <div className="svg-container">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
          {/* Y Grid lines */}
          {[0, 0.5, 1].map((ratio, idx) => {
            const y = paddingTop + chartHeight * ratio;
            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="var(--border)" strokeWidth="1" strokeDasharray="4 4" />
                <text x={paddingLeft - 8} y={y + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">
                  {Math.round(maxVal * (1 - ratio))}
                </text>
              </g>
            );
          })}

          {/* Render Bars */}
          {values.map((val, idx) => {
            const x = paddingLeft + idx * (barWidth + barGap);
            const barHeight = (val / maxVal) * chartHeight;
            const y = paddingTop + chartHeight - barHeight;

            return (
              <g key={idx} className="bar-group">
                {/* Visual bar */}
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, 2)}
                  fill="var(--primary)"
                  opacity="0.85"
                  rx="4"
                  className="bar-rect"
                  style={{ transition: 'all 0.3s ease' }}
                />
                
                {/* Value text on hover */}
                <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--text-primary)" className="bar-val-text">
                  {val}
                </text>

                {/* X label */}
                <text x={x + barWidth / 2} y={height - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-secondary)">
                  {labels[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <style>{`
        .bar-group:hover .bar-rect {
          opacity: 1;
          fill: var(--primary-hover);
        }
        .bar-val-text {
          opacity: 0;
          transition: opacity 0.2s;
        }
        .bar-group:hover .bar-val-text {
          opacity: 1;
        }
      `}</style>
    </div>
  );
}
