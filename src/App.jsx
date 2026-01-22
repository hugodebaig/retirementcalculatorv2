import React, { useState, useMemo, useRef, useCallback } from 'react';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart, ReferenceLine } from 'recharts';

export default function RetirementCalculator() {
  const [currentIncome, setCurrentIncome] = useState(35000);
  const [retireAge, setRetireAge] = useState(67);
  const [lifeExpectancy, setLifeExpectancy] = useState(94);
  const [contributionPercent, setContributionPercent] = useState(10);
  const [annualRaise, setAnnualRaise] = useState(2.5);

  const currentAge = 30;
  const investmentReturn = 0.05;

  const projectionData = useMemo(() => {
    const data = [];
    let salary = currentIncome;
    let potBalance = 0;

    for (let age = currentAge; age <= lifeExpectancy; age++) {
      if (age < retireAge) {
        const contribution = salary * (contributionPercent / 100);
        potBalance = potBalance * (1 + investmentReturn) + contribution;
        salary = salary * (1 + annualRaise / 100);
      } else {
        const remainingYears = lifeExpectancy - age + 1;
        const withdrawal = potBalance / remainingYears;
        potBalance = (potBalance - withdrawal) * (1 + investmentReturn * 0.5);
      }

      data.push({
        age,
        balance: Math.round(potBalance),
        phase: age < retireAge ? 'saving' : 'retirement'
      });
    }

    return data;
  }, [currentIncome, retireAge, lifeExpectancy, contributionPercent, annualRaise]);

  const balanceAtRetirement = projectionData.find(d => d.age === retireAge)?.balance || 0;
  const monthlyRetirementIncome = Math.round(balanceAtRetirement / ((lifeExpectancy - retireAge) * 12));
  const annualRetirementIncome = monthlyRetirementIncome * 12;

  // UK PLSA Retirement Living Standards (2024 figures)
  const minimumStandard = 14400;
  const moderateStandard = 31300;

  // Calculate percentages for bars (moderate = 100%)
  const userBarPercent = Math.min(100, (annualRetirementIncome / moderateStandard) * 100);
  const minimumBarPercent = (minimumStandard / moderateStandard) * 100;

  // Gap calculations
  const gapToModerate = moderateStandard - annualRetirementIncome;
  const isAboveMinimum = annualRetirementIncome >= minimumStandard;
  const isAboveModerate = annualRetirementIncome >= moderateStandard;

  const formatCurrency = (value) => {
    if (value >= 1000000) return `£${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `£${(value / 1000).toFixed(0)}K`;
    return `£${value}`;
  };

  // Custom draggable slider component
  const DraggableSlider = ({ label, value, setValue, min, max, step, format, unit = '', highlight = false }) => {
    const trackRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);

    const percentage = ((value - min) / (max - min)) * 100;

    const updateValue = useCallback((clientX) => {
      if (!trackRef.current) return;

      const rect = trackRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percent = Math.max(0, Math.min(1, x / rect.width));
      const rawValue = min + percent * (max - min);
      const steppedValue = Math.round(rawValue / step) * step;
      const clampedValue = Math.max(min, Math.min(max, steppedValue));

      const finalValue = Math.round(clampedValue * 1000) / 1000;
      setValue(finalValue);
    }, [min, max, step, setValue]);

    const handleMouseDown = useCallback((e) => {
      e.preventDefault();
      setIsDragging(true);
      updateValue(e.clientX);

      const handleMouseMove = (e) => {
        e.preventDefault();
        updateValue(e.clientX);
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }, [updateValue]);

    const handleTouchStart = useCallback((e) => {
      setIsDragging(true);
      updateValue(e.touches[0].clientX);

      const handleTouchMove = (e) => {
        e.preventDefault();
        updateValue(e.touches[0].clientX);
      };

      const handleTouchEnd = () => {
        setIsDragging(false);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
      };

      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd);
    }, [updateValue]);

    return (
      <div className={`slider-control ${highlight ? 'highlight' : ''}`}>
        <div className="slider-header">
          <span className="slider-label">{label}</span>
          <span className={`slider-value ${isDragging ? 'dragging' : ''}`}>
            {format ? format(value) : value}{unit}
          </span>
        </div>

        <div
          ref={trackRef}
          className={`slider-track ${isDragging ? 'active' : ''}`}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          <div
            className="slider-fill"
            style={{ width: `${percentage}%`, pointerEvents: 'none' }}
          />
          <div
            className={`slider-thumb ${isDragging ? 'dragging' : ''}`}
            style={{ left: `${percentage}%`, pointerEvents: 'none' }}
          />
        </div>

        <div className="slider-range">
          <span>{format ? format(min) : min}{unit}</span>
          <span>{format ? format(max) : max}{unit}</span>
        </div>
      </div>
    );
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="chart-tooltip">
          <p className="tooltip-age">Age {label}</p>
          <p className="tooltip-balance">{formatCurrency(data.balance)}</p>
          <p className="tooltip-phase">{data.phase === 'saving' ? 'Saving' : 'Retirement'}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="calculator-container">
      {/* Header */}
      <header className="header">
        <div className="logo-row">
          <div className="logo">S</div>
          <span className="logo-label">FINANCIAL TOOLS</span>
        </div>
        <h1 className="title">Retirement Calculator</h1>
        <p className="subtitle">See how small changes today can transform your retirement</p>
      </header>

      {/* Summary Cards - Mobile first */}
      <div className="summary-cards">
        <div className="card primary">
          <p className="card-label">Pot at retirement</p>
          <p className="card-value">{formatCurrency(balanceAtRetirement)}</p>
        </div>
        <div className="card secondary">
          <p className="card-label">Monthly income</p>
          <p className="card-value purple">£{monthlyRetirementIncome.toLocaleString()}</p>
        </div>
        <div className="card secondary">
          <p className="card-label">Years retired</p>
          <p className="card-value dark">{lifeExpectancy - retireAge}</p>
        </div>
      </div>

      {/* Chart */}
      <div className="chart-container">
        <h3 className="chart-title">Your pension pot over time</h3>
        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={projectionData} margin={{ top: 10, right: 5, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.05}/>
                </linearGradient>
              </defs>
              <XAxis
                dataKey="age"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9ca3af', fontSize: 11 }}
                tickFormatter={(v) => v % 20 === 0 || v === retireAge ? v : ''}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9ca3af', fontSize: 10 }}
                tickFormatter={formatCurrency}
                width={45}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                x={retireAge}
                stroke="#c4b5fd"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#7c3aed"
                strokeWidth={2}
                fill="url(#colorBalance)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-legend">
          <span className="legend-dot"></span> Dashed line = retirement age
        </p>
      </div>

      {/* Sliders */}
      <div className="controls-panel">
        <h2 className="controls-title">
          <span>⚙️</span> Adjust your inputs
        </h2>

        <DraggableSlider
          label="Annual income"
          value={currentIncome}
          setValue={setCurrentIncome}
          min={15000}
          max={150000}
          step={1000}
          format={(v) => `£${(v/1000).toFixed(0)}K`}
        />

        <DraggableSlider
          label="Retire at age"
          value={retireAge}
          setValue={setRetireAge}
          min={55}
          max={75}
          step={1}
        />

        <DraggableSlider
          label="Life expectancy"
          value={lifeExpectancy}
          setValue={setLifeExpectancy}
          min={70}
          max={100}
          step={1}
        />

        <DraggableSlider
          label="Contribution %"
          value={contributionPercent}
          setValue={setContributionPercent}
          min={1}
          max={30}
          step={0.5}
          unit="%"
        />

        <div className="highlight-box">
          <DraggableSlider
            label="Annual raise ⭐"
            value={annualRaise}
            setValue={setAnnualRaise}
            min={0}
            max={10}
            step={0.1}
            unit="%"
            highlight
          />
          <p className="highlight-text">
            This is the important one! Small increases compound over time.
          </p>
        </div>
      </div>

      {/* Retirement Income Comparison */}
      <div className="income-comparison">
        <h3 className="income-comparison-title">Your annual retirement income</h3>
        <p className="income-comparison-subtitle">How you compare to UK living standards at age {retireAge}</p>

        <div className="income-bars">
          {/* User's projection */}
          <div className="income-bar-group">
            <div className="income-bar-header">
              <span className="income-bar-label user">Your projection</span>
              <span className="income-bar-value user">£{annualRetirementIncome.toLocaleString()}<span className="income-bar-unit">/year</span></span>
            </div>
            <div className="income-bar-track user">
              <div className="income-bar-fill user" style={{ width: `${userBarPercent}%` }}></div>
            </div>
          </div>

          {/* Minimum standard */}
          <div className="income-bar-group">
            <div className="income-bar-header">
              <span className="income-bar-label minimum">Minimum standard</span>
              <span className="income-bar-value minimum">£{minimumStandard.toLocaleString()}<span className="income-bar-unit">/year</span></span>
            </div>
            <div className="income-bar-track minimum">
              <div className="income-bar-fill minimum" style={{ width: `${minimumBarPercent}%` }}></div>
            </div>
            <p className="income-bar-desc">Covers essentials: food, bills, basic lifestyle</p>
          </div>

          {/* Moderate standard */}
          <div className="income-bar-group">
            <div className="income-bar-header">
              <span className="income-bar-label moderate">Moderate standard</span>
              <span className="income-bar-value moderate">£{moderateStandard.toLocaleString()}<span className="income-bar-unit">/year</span></span>
            </div>
            <div className="income-bar-track moderate">
              <div className="income-bar-fill moderate" style={{ width: '100%' }}></div>
            </div>
            <p className="income-bar-desc">More security: holidays, hobbies, helping family</p>
          </div>
        </div>

        {/* Gap indicator */}
        <div className={`income-gap ${isAboveModerate ? 'success' : isAboveMinimum ? 'warning' : 'danger'}`}>
          <div className="income-gap-badge">
            {isAboveModerate ? '✓' : `+£${Math.abs(gapToModerate / 1000).toFixed(1)}K`}
          </div>
          <div>
            <p className="income-gap-title">
              {isAboveModerate
                ? "You're on track for a moderate retirement!"
                : isAboveMinimum
                ? `You're £${(gapToModerate / 1000).toFixed(1)}K/year short of moderate`
                : `You're below the minimum standard`
              }
            </p>
            <p className="income-gap-text">
              {isAboveModerate
                ? "Great job! Consider if you could retire earlier or build more buffer."
                : "Increase your contribution or find lost pensions to close the gap."
              }
            </p>
          </div>
        </div>
      </div>

      {/* CTA - Inline Question Flow */}
      <div className="cta-card">
        <p className="cta-label">Quick question</p>
        <h3 className="cta-title">Do you know how much you've already saved?</h3>

        <div className="cta-buttons">
          <button className="cta-btn cta-btn-primary">Yes, I know</button>
          <button className="cta-btn cta-btn-secondary">Not really sure</button>
        </div>

        <p className="cta-text">If you've had multiple jobs, you probably have pensions you've forgotten about. We can find them all and bring them together - so this calculator actually reflects your future.</p>
      </div>

      {/* CTA - Consolidation */}
      <div className="consolidation-card">
        <div className="consolidation-content">
          <div className="consolidation-icon">🎯</div>
          <div className="consolidation-body">
            <h3 className="consolidation-title">Combine your pensions into one</h3>
            <p className="consolidation-desc">Stop juggling multiple pots. Bring everything together into a single Stream pension - easier to manage, often lower fees, and one clear view of your future.</p>

            <div className="consolidation-benefits">
              <span className="consolidation-benefit">✓ Free to transfer</span>
              <span className="consolidation-benefit">✓ We handle the paperwork</span>
              <span className="consolidation-benefit">✓ Track in-app</span>
            </div>

            <button className="consolidation-btn">Start consolidating</button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <p className="footer">
        Simplified illustration. Actual returns may vary. Assumes 5% annual growth.
      </p>

      <style>{`
        * {
          box-sizing: border-box;
        }

        .calculator-container {
          min-height: 100vh;
          background: linear-gradient(180deg, #faf5ff 0%, #f3e8ff 50%, #ede9fe 100%);
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          padding: 20px 16px;
          padding-bottom: 40px;
          -webkit-user-select: none;
          user-select: none;
        }

        /* Header */
        .header {
          margin-bottom: 20px;
        }

        .logo-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
        }

        .logo {
          width: 32px;
          height: 32px;
          background: #7c3aed;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 700;
          font-size: 16px;
        }

        .logo-label {
          font-size: 10px;
          color: #7c3aed;
          font-weight: 600;
          letter-spacing: 1px;
        }

        .title {
          font-size: 28px;
          font-weight: 800;
          color: #1a1a2e;
          margin: 0 0 6px 0;
          line-height: 1.1;
        }

        .subtitle {
          font-size: 15px;
          color: #6b7280;
          margin: 0;
        }

        /* Summary Cards */
        .summary-cards {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 20px;
        }

        .card {
          border-radius: 14px;
          padding: 14px;
        }

        .card.primary {
          grid-column: 1 / -1;
          background: linear-gradient(135deg, #7c3aed 0%, #9333ea 100%);
          color: white;
          text-align: center;
        }

        .card.secondary {
          background: white;
          border: 2px solid #e9d5ff;
        }

        .card-label {
          margin: 0 0 2px;
          font-size: 11px;
          opacity: 0.8;
        }

        .card.secondary .card-label {
          color: #9ca3af;
        }

        .card-value {
          margin: 0;
          font-size: 24px;
          font-weight: 800;
        }

        .card.primary .card-value {
          font-size: 32px;
        }

        .card-value.purple {
          color: #7c3aed;
        }

        .card-value.dark {
          color: #1a1a2e;
        }

        /* Chart */
        .chart-container {
          background: white;
          border-radius: 20px;
          padding: 16px;
          margin-bottom: 20px;
          box-shadow: 0 4px 24px rgba(124, 58, 237, 0.08);
        }

        .chart-title {
          font-size: 15px;
          font-weight: 600;
          color: #1a1a2e;
          margin: 0 0 12px 0;
        }

        .chart-wrapper {
          height: 200px;
        }

        .chart-legend {
          display: flex;
          align-items: center;
          gap: 6px;
          margin: 8px 0 0;
          font-size: 11px;
          color: #9ca3af;
        }

        .legend-dot {
          width: 16px;
          height: 2px;
          background: #c4b5fd;
          border-radius: 1px;
        }

        .chart-tooltip {
          background: white;
          padding: 10px 14px;
          border-radius: 10px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        }

        .tooltip-age {
          margin: 0;
          font-weight: 600;
          color: #1a1a2e;
          font-size: 13px;
        }

        .tooltip-balance {
          margin: 2px 0 0;
          color: #7c3aed;
          font-weight: 700;
          font-size: 15px;
        }

        .tooltip-phase {
          margin: 2px 0 0;
          font-size: 11px;
          color: #9ca3af;
        }

        /* Controls */
        .controls-panel {
          background: white;
          border-radius: 20px;
          padding: 20px 16px;
          margin-bottom: 16px;
          box-shadow: 0 4px 24px rgba(124, 58, 237, 0.08);
        }

        .controls-title {
          font-size: 16px;
          font-weight: 700;
          color: #1a1a2e;
          margin: 0 0 20px 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* Custom Draggable Slider */
        .slider-control {
          margin-bottom: 24px;
        }

        .slider-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .slider-label {
          color: #1a1a2e;
          font-weight: 500;
          font-size: 14px;
        }

        .slider-value {
          color: #7c3aed;
          font-weight: 700;
          font-size: 15px;
          background: #f3e8ff;
          padding: 4px 14px;
          border-radius: 20px;
          transition: transform 0.15s ease, background 0.15s ease;
        }

        .slider-value.dragging {
          transform: scale(1.05);
          background: #ede9fe;
        }

        .slider-track {
          position: relative;
          height: 12px;
          background: #e9d5ff;
          border-radius: 6px;
          cursor: pointer;
          touch-action: none;
          transition: height 0.15s ease;
        }

        .slider-track.active {
          height: 14px;
        }

        .slider-track:hover {
          height: 14px;
        }

        .slider-fill {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          background: linear-gradient(90deg, #7c3aed 0%, #9333ea 100%);
          border-radius: 6px;
          pointer-events: none;
        }

        .slider-thumb {
          position: absolute;
          top: 50%;
          width: 28px;
          height: 28px;
          background: white;
          border: 3px solid #7c3aed;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          cursor: grab;
          box-shadow: 0 2px 10px rgba(124, 58, 237, 0.35);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
          pointer-events: none;
        }

        .slider-thumb:hover {
          transform: translate(-50%, -50%) scale(1.1);
          box-shadow: 0 4px 16px rgba(124, 58, 237, 0.45);
        }

        .slider-thumb.dragging {
          cursor: grabbing;
          transform: translate(-50%, -50%) scale(1.15);
          box-shadow: 0 6px 20px rgba(124, 58, 237, 0.5);
          border-color: #9333ea;
        }

        .slider-range {
          display: flex;
          justify-content: space-between;
          margin-top: 8px;
          font-size: 11px;
          color: #9ca3af;
        }

        .highlight-box {
          background: linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%);
          border-radius: 14px;
          padding: 14px;
          border: 2px solid #e9d5ff;
          margin-top: 8px;
        }

        .highlight-box .slider-control {
          margin-bottom: 8px;
        }

        .highlight-text {
          font-size: 12px;
          color: #7c3aed;
          margin: 0;
          font-style: italic;
        }

        /* Insight */
        .insight-box {
          background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
          border-radius: 14px;
          padding: 14px;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 16px;
        }

        .insight-icon {
          font-size: 20px;
          flex-shrink: 0;
        }

        .insight-title {
          margin: 0;
          font-weight: 600;
          color: #92400e;
          font-size: 13px;
        }

        .insight-text {
          margin: 4px 0 0;
          color: #a16207;
          font-size: 12px;
          line-height: 1.4;
        }

        /* Income Comparison */
        .income-comparison {
          background: white;
          border-radius: 20px;
          padding: 20px;
          box-shadow: 0 4px 24px rgba(124, 58, 237, 0.08);
          margin-bottom: 16px;
        }

        .income-comparison-title {
          font-size: 15px;
          font-weight: 600;
          color: #1a1a2e;
          margin: 0 0 6px 0;
        }

        .income-comparison-subtitle {
          font-size: 12px;
          color: #9ca3af;
          margin: 0 0 20px 0;
        }

        .income-bars {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .income-bar-group {
          display: flex;
          flex-direction: column;
        }

        .income-bar-header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 6px;
        }

        .income-bar-label {
          font-size: 13px;
          font-weight: 600;
        }

        .income-bar-label.user { color: #7c3aed; }
        .income-bar-label.minimum { color: #166534; }
        .income-bar-label.moderate { color: #b45309; }

        .income-bar-value {
          font-size: 18px;
          font-weight: 800;
        }

        .income-bar-value.user { color: #7c3aed; }
        .income-bar-value.minimum { color: #166534; }
        .income-bar-value.moderate { color: #b45309; }

        .income-bar-unit {
          font-size: 12px;
          font-weight: 500;
          color: #9ca3af;
        }

        .income-bar-track {
          height: 32px;
          border-radius: 8px;
          overflow: hidden;
        }

        .income-bar-track.user { background: #f3e8ff; height: 32px; }
        .income-bar-track.minimum { background: #dcfce7; height: 24px; }
        .income-bar-track.moderate { background: #fef3c7; height: 24px; }

        .income-bar-fill {
          height: 100%;
          border-radius: 8px;
        }

        .income-bar-fill.user {
          background: linear-gradient(90deg, #7c3aed 0%, #9333ea 100%);
        }

        .income-bar-fill.minimum {
          border-right: 3px dashed #22c55e;
        }

        .income-bar-fill.moderate {
          border-right: 3px dashed #f59e0b;
        }

        .income-bar-desc {
          font-size: 11px;
          color: #6b7280;
          margin: 4px 0 0;
        }

        .income-gap {
          border-radius: 12px;
          padding: 14px;
          margin-top: 20px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .income-gap.warning {
          background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
        }

        .income-gap.success {
          background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
        }

        .income-gap.danger {
          background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
        }

        .income-gap-badge {
          width: 48px;
          height: 48px;
          background: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 11px;
          font-weight: 800;
        }

        .income-gap.warning .income-gap-badge { color: #b45309; }
        .income-gap.success .income-gap-badge { color: #166534; font-size: 18px; }
        .income-gap.danger .income-gap-badge { color: #dc2626; }

        .income-gap-title {
          margin: 0;
          font-weight: 600;
          font-size: 13px;
        }

        .income-gap.warning .income-gap-title { color: #92400e; }
        .income-gap.success .income-gap-title { color: #166534; }
        .income-gap.danger .income-gap-title { color: #991b1b; }

        .income-gap-text {
          margin: 3px 0 0;
          font-size: 12px;
        }

        .income-gap.warning .income-gap-text { color: #a16207; }
        .income-gap.success .income-gap-text { color: #15803d; }
        .income-gap.danger .income-gap-text { color: #b91c1c; }

        /* CTA Card */
        .cta-card {
          background: linear-gradient(135deg, #7c3aed 0%, #9333ea 100%);
          border-radius: 20px;
          padding: 24px;
          color: white;
          margin-bottom: 20px;
        }

        .cta-label {
          margin: 0 0 4px;
          font-size: 12px;
          opacity: 0.8;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .cta-title {
          margin: 0 0 12px;
          font-size: 20px;
          font-weight: 700;
        }

        .cta-buttons {
          display: flex;
          gap: 10px;
          margin-bottom: 16px;
        }

        .cta-btn {
          flex: 1;
          padding: 12px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: transform 0.15s ease, opacity 0.15s ease;
        }

        .cta-btn:hover {
          transform: scale(1.02);
        }

        .cta-btn:active {
          transform: scale(0.98);
        }

        .cta-btn-primary {
          background: white;
          color: #7c3aed;
          border: none;
        }

        .cta-btn-secondary {
          background: rgba(255,255,255,0.2);
          color: white;
          border: 2px solid rgba(255,255,255,0.4);
        }

        .cta-btn-secondary:hover {
          background: rgba(255,255,255,0.3);
        }

        .cta-text {
          margin: 0;
          font-size: 13px;
          opacity: 0.9;
          line-height: 1.5;
        }

        /* Consolidation Card */
        .consolidation-card {
          background: white;
          border-radius: 20px;
          padding: 24px;
          box-shadow: 0 4px 24px rgba(124, 58, 237, 0.08);
          border: 2px solid #e9d5ff;
          margin-bottom: 20px;
        }

        .consolidation-content {
          display: flex;
          align-items: flex-start;
          gap: 14px;
        }

        .consolidation-icon {
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 24px;
        }

        .consolidation-body {
          flex: 1;
        }

        .consolidation-title {
          margin: 0 0 6px;
          font-size: 16px;
          font-weight: 700;
          color: #1a1a2e;
        }

        .consolidation-desc {
          margin: 0 0 14px;
          font-size: 13px;
          color: #6b7280;
          line-height: 1.5;
        }

        .consolidation-benefits {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 16px;
        }

        .consolidation-benefit {
          background: #f0fdf4;
          color: #166534;
          font-size: 11px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 20px;
        }

        .consolidation-btn {
          width: 100%;
          background: linear-gradient(135deg, #7c3aed 0%, #9333ea 100%);
          color: white;
          border: none;
          padding: 14px 24px;
          border-radius: 10px;
          font-weight: 600;
          font-size: 15px;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }

        .consolidation-btn:hover {
          transform: scale(1.02);
          box-shadow: 0 4px 16px rgba(124, 58, 237, 0.3);
        }

        .consolidation-btn:active {
          transform: scale(0.98);
        }

        /* Footer */
        .footer {
          text-align: center;
          color: #9ca3af;
          font-size: 11px;
          margin: 0;
        }

        /* Tablet & Desktop */
        @media (min-width: 640px) {
          .calculator-container {
            padding: 32px 24px;
          }

          .title {
            font-size: 36px;
          }

          .summary-cards {
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
          }

          .card.primary {
            grid-column: auto;
            text-align: left;
          }

          .card.primary .card-value {
            font-size: 28px;
          }

          .chart-wrapper {
            height: 280px;
          }

          .slider-thumb {
            width: 26px;
            height: 26px;
          }
        }

        @media (min-width: 1024px) {
          .calculator-container {
            padding: 40px;
            max-width: 1200px;
            margin: 0 auto;
          }

          .title {
            font-size: 42px;
          }

          .card-value {
            font-size: 28px;
          }

          .card.primary .card-value {
            font-size: 28px;
          }

          .chart-wrapper {
            height: 320px;
          }
        }
      `}</style>
    </div>
  );
}
