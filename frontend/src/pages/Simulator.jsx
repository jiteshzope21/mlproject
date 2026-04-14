import React, { useState, useEffect, useRef } from 'react';
import { predictFuel } from '../services/api';
import { FeatureImportanceChart } from '../components/Charts';
import RecommendationCard from '../components/RecommendationCard';
import { fmtFuel, fmt } from '../utils/helpers';

/* ── Animated counter ── */
function AnimatedNumber({ value, suffix = '' }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    const diff = end - start;
    const duration = 600;
    const startTime = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(parseFloat((start + diff * eased).toFixed(2)));
      if (progress < 1) requestAnimationFrame(tick);
      else prevRef.current = end;
    };
    requestAnimationFrame(tick);
  }, [value]);

  return <span>{display}{suffix}</span>;
}

/* ── Slider row ── */
function SliderRow({ label, name, value, min, max, step, unit, onChange }) {
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <label className="input-label">{label}</label>
        <span style={{ fontFamily: '"Playfair Display",serif', fontSize: '1rem', color: 'var(--accent-gold)' }}>
          {value} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{unit}</span>
        </span>
      </div>
      <div style={{ position: 'relative' }}>
        <input
          type="range"
          name={name}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={onChange}
          style={{
            background: `linear-gradient(90deg, var(--accent-gold) ${pct}%, var(--border-color) ${pct}%)`,
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.2rem' }}>
        <span style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.6rem', color: 'var(--text-muted)' }}>{min} {unit}</span>
        <span style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.6rem', color: 'var(--text-muted)' }}>{max} {unit}</span>
      </div>
    </div>
  );
}

/* ── Acceleration toggle ── */
function AccelToggle({ value, onChange }) {
  const options = ['smooth', 'moderate', 'aggressive'];
  const colors  = { smooth: '#4caf7d', moderate: '#e8c060', aggressive: '#e05252' };

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <label className="input-label" style={{ marginBottom: '0.6rem' }}>Acceleration Pattern</label>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            style={{
              flex: 1,
              padding: '0.5rem 0',
              fontFamily: '"Cinzel",serif',
              fontSize: '0.65rem',
              letterSpacing: '0.08em',
              borderRadius: '6px',
              cursor: 'pointer',
              border: value === opt ? `1px solid ${colors[opt]}` : '1px solid var(--border-color)',
              background: value === opt ? `${colors[opt]}18` : 'transparent',
              color: value === opt ? colors[opt] : 'var(--text-muted)',
              transition: 'all 0.2s ease',
              textTransform: 'uppercase',
            }}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Simulator() {
  const [params, setParams] = useState({
    speed: 80,
    distance: 50,
    fuelUsed: 4,
    accelerationPattern: 'moderate',
    idleTime: 5,
  });

  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  // Debounced auto-predict
  useEffect(() => {
    const t = setTimeout(runPredict, 600);
    return () => clearTimeout(t);
  }, [params]);

  const runPredict = async () => {
    setLoading(true);
    try {
      const res = await predictFuel(params);
      setPrediction(res.prediction);
    } catch { /* backend may be offline */ }
    finally { setLoading(false); }
  };

  const handleSlider = (e) => {
    setParams({ ...params, [e.target.name]: parseFloat(e.target.value) });
  };

  const handleAccel = (val) => setParams({ ...params, accelerationPattern: val });

  // Mock eco score
  const ecoScore = (() => {
    let s = 100;
    if (params.accelerationPattern === 'aggressive') s -= 30;
    else if (params.accelerationPattern === 'moderate') s -= 10;
    if (params.idleTime > 15) s -= 20;
    else if (params.idleTime > 5) s -= 10;
    if (params.speed > 120) s -= 20;
    else if (params.speed > 90) s -= 10;
    return Math.max(0, s);
  })();

  const ecoColor = ecoScore >= 70 ? '#4caf7d' : ecoScore >= 40 ? '#e8c060' : '#e05252';

  return (
    <div className="page-enter" style={{ maxWidth: '1100px', margin: '0 auto', padding: '6rem 1.5rem 3rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2.5rem' }}>
        <p style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.68rem', letterSpacing: '0.2em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          INTERACTIVE MODELLING
        </p>
        <h1 style={{ fontFamily: '"Cinzel",serif', fontSize: 'clamp(1.6rem,3.5vw,2.4rem)', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text-primary)', margin: 0 }}>
          What-If <span style={{ color: 'var(--accent-gold)' }}>Simulator</span>
        </h1>
        <p style={{ fontFamily: '"Cormorant Garamond",serif', fontSize: '1.1rem', color: 'var(--text-secondary)', marginTop: '0.5rem', maxWidth: '500px' }}>
          Adjust parameters and observe real-time changes in fuel consumption predictions powered by ML.
        </p>
        <div className="gold-divider" style={{ marginTop: '1.2rem', maxWidth: '160px' }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }} className="sim-grid">

        {/* Controls */}
        <div className="card p-6 animate-slide-up">
          <p className="section-title" style={{ marginBottom: '1.5rem' }}>Parameters</p>

          <SliderRow label="Average Speed"    name="speed"    value={params.speed}    min={20}  max={160} step={1}   unit="km/h" onChange={handleSlider} />
          <SliderRow label="Distance"         name="distance" value={params.distance} min={5}   max={300} step={5}   unit="km"   onChange={handleSlider} />
          <SliderRow label="Fuel Used"        name="fuelUsed" value={params.fuelUsed} min={0.5} max={40}  step={0.5} unit="L"    onChange={handleSlider} />
          <SliderRow label="Idle Time"        name="idleTime" value={params.idleTime} min={0}   max={60}  step={1}   unit="min"  onChange={handleSlider} />

          <AccelToggle value={params.accelerationPattern} onChange={handleAccel} />
        </div>

        {/* Live readout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Big number */}
          <div className="card p-6 animate-fade-in" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
            {/* Background glow */}
            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              width: '200px', height: '200px', borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(201,153,58,0.12) 0%, transparent 70%)',
              pointerEvents: 'none',
            }} />

            <p className="input-label" style={{ marginBottom: '0.5rem' }}>PREDICTED FUEL CONSUMPTION</p>

            <p style={{ fontFamily: '"Playfair Display",serif', fontSize: '3.5rem', fontWeight: 700, color: 'var(--accent-gold)', margin: '0.5rem 0', lineHeight: 1 }}>
              {prediction ? (
                <AnimatedNumber value={prediction.predictedFuel} />
              ) : loading ? '—' : '—'}
              <span style={{ fontSize: '1rem', color: 'var(--text-muted)', marginLeft: '0.3rem' }}>L</span>
            </p>

            {loading && (
              <p style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em', marginTop: '0.5rem' }}>
                ◌ COMPUTING...
              </p>
            )}

            {/* Eco score inline */}
            <div style={{ marginTop: '1.2rem', display: 'flex', justifyContent: 'center', gap: '1.5rem' }}>
              <div>
                <p className="input-label">ECO SCORE</p>
                <p style={{ fontFamily: '"Playfair Display",serif', fontSize: '1.5rem', color: ecoColor }}>{ecoScore}</p>
              </div>
              {prediction?.confidenceScore && (
                <div>
                  <p className="input-label">CONFIDENCE</p>
                  <p style={{ fontFamily: '"Playfair Display",serif', fontSize: '1.5rem', color: 'var(--accent-gold)' }}>
                    {(prediction.confidenceScore * 100).toFixed(0)}%
                  </p>
                </div>
              )}
              {prediction?.driverType && (
                <div>
                  <p className="input-label">DRIVER TYPE</p>
                  <p style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.72rem', color: 'var(--accent-gold)', letterSpacing: '0.05em', marginTop: '0.4rem' }}>
                    {prediction.driverType}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Feature importance */}
          {prediction?.featureImportance && (
            <FeatureImportanceChart featureImportance={prediction.featureImportance} />
          )}
        </div>
      </div>

      {/* Recommendations */}
      {prediction && (
        <div style={{ marginTop: '1.5rem' }}>
          <RecommendationCard
            recommendations={prediction.recommendations}
            driverType={prediction.driverType}
            confidenceScore={prediction.confidenceScore}
          />
        </div>
      )}

      {/* Responsive grid fix */}
      <style>{`
        @media (max-width: 700px) {
          .sim-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
