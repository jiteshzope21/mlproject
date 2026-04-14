import React, { useState } from 'react';
import L from 'leaflet';
import PlannerMap from '../components/PlannerMap';
import { getRoute } from '../services/routeService';
import { predictFuel, saveTrip } from '../services/api';
import { fmtFuel, fmt } from '../utils/helpers';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function Planner() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [route, setRoute] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [savedTrip, setSavedTrip] = useState(null);
  const [savingTrip, setSavingTrip] = useState(false);
  const [error, setError] = useState('');

const optimizeRoute = async () => {
  if (!origin || !destination) return setError('Enter origin and destination');
  setLoading(true);
  setError('');
  
  try {
    const routeData = await getRoute(origin, destination);
    if (!routeData) throw new Error('No route found');

    const speed = parseFloat(routeData.avgSpeed) || 60;
    const distance = parseFloat(routeData.distanceKm) || 10;

    setRoute({ ...routeData, avgSpeed: speed, distanceKm: distance });

    // CRITICAL: Ensure these keys match your Backend tripModel/Schema exactly
    const mlData = {
      speed: speed,
      distance: distance,
      fuelUsed: 0, // Backend might require this to be 0 for new predictions
      accelerationPattern: "moderate", // Ensure this is lowercase if backend is strict
      idleTime: 2
    };

    console.log("Payload Check:", mlData); 
    
    const predRes = await predictFuel(mlData);
    
    // Handle both { prediction: ... } and direct response objects
    const finalPrediction = predRes?.prediction || predRes;
    if (!finalPrediction) throw new Error("Invalid response from ML service");
    
    setPrediction(finalPrediction);
  } catch (e) {
    setError(e.message); 
    console.error("Full Error Context:", e);
  } finally {
    setLoading(false);
  }
};

  // ✅ Minimal Correction: Ensure center defaults to a valid array if route isn't loaded
  const mapCenter =
    route?.geometry?.length > 1
      ? [
          (route.geometry[0][1] + route.geometry[route.geometry.length - 1][1]) / 2,
          (route.geometry[0][0] + route.geometry[route.geometry.length - 1][0]) / 2,
        ]
      : [20.5937, 78.9629];

  return (
    <div className="page-enter" style={{ maxWidth: '1200px', margin: '0 auto', padding: '6rem 1.5rem 3rem' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <p style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.68rem', letterSpacing: '0.2em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          ROUTE OPTIMIZATION
        </p>
        <h1 style={{ fontFamily: '"Cinzel",serif', fontSize: 'clamp(1.6rem,3.5vw,2.4rem)', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text-primary)', margin: 0 }}>
          Fuel-Efficient <span style={{ color: 'var(--accent-gold)' }}>Planner</span>
        </h1>
        <p style={{ fontFamily: '"Cormorant Garamond",serif', fontSize: '1.1rem', color: 'var(--text-secondary)', marginTop: '0.5rem', maxWidth: '600px' }}>
          Find the shortest fuel-efficient route between any two addresses. Powered by OpenStreetMap + ML predictions.
        </p>
        <div className="gold-divider" style={{ marginTop: '1.2rem', maxWidth: '160px' }} />
      </div>

      <div className="card p-6" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label className="input-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Origin</label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g., Mumbai, India"
              style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-glass)', color: 'var(--text-primary)', fontSize: '0.95rem' }}
            />
          </div>
          <div>
            <label className="input-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Destination</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Pune, India"
              style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-glass)', color: 'var(--text-primary)', fontSize: '0.95rem' }}
            />
          </div>
          <button
            onClick={optimizeRoute}
            disabled={loading}
            style={{
              padding: '0.75rem 2rem',
              background: 'var(--accent-gold)',
              color: '#0a1a0f',
              border: 'none',
              borderRadius: '8px',
              fontFamily: '"Cinzel",serif',
              fontSize: '0.8rem',
              letterSpacing: '0.1em',
              cursor: loading ? 'wait' : 'pointer',
              fontWeight: 600,
              transition: 'all 0.2s',
              minHeight: '48px',
            }}
          >
            {loading ? '◌ ROUTING...' : 'OPTIMIZE ROUTE'}
          </button>
        </div>
        {error && (
          <p style={{ marginTop: '1rem', color: '#e05252', fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.8rem' }}>
            ⚠ {error}
          </p>
        )}
      </div>

      {route && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '1.5rem', marginBottom: '1.5rem' }}>
          <div className="card p-4" style={{ height: '500px', display: 'flex' }}>
            <PlannerMap routeGeometry={route.geometry} center={mapCenter} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card p-5">
              <p className="section-title" style={{ marginBottom: '1rem' }}>Route Summary</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Distance</span>
                <span style={{ fontFamily: '"IBM Plex Mono",monospace', fontWeight: 600 }}>{fmt(route.distanceKm, 1)} km</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Duration</span>
                <span style={{ fontFamily: '"IBM Plex Mono",monospace', fontWeight: 600 }}>{fmt(route.durationMin, 0)} min</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Avg Speed</span>
                <span style={{ fontFamily: '"IBM Plex Mono",monospace', fontWeight: 600 }}>{fmt(route.avgSpeed, 0)} km/h</span>
              </div>
            </div>
            {prediction && (
              <div className="card p-5">
                <p className="section-title" style={{ marginBottom: '1rem' }}>ML Fuel Prediction</p>
                <button
                  onClick={async () => {
                    if (!savedTrip) {
                      setSavingTrip(true);
                      try {
                        const tripData = {
                          speed: route.avgSpeed || 80,
                          distance: route.distanceKm || 50,
                          fuelUsed: 0,
                          accelerationPattern: 'moderate',
                          idleTime: 2,
                          predictedFuel: prediction.predictedFuel,
                          driverType: prediction.driverType,
                          fuelPrice: 100, // default ₹/L
                        };
                        const result = await saveTrip(tripData);
                        setSavedTrip(result.trip);
                      } catch (e) {
                        setError(e.message);
                      } finally {
                        setSavingTrip(false);
                      }
                    }
                  }}
                  disabled={savingTrip || savedTrip}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: savedTrip ? '#10b981' : 'var(--accent-gold)',
                    color: '#0a1a0f',
                    border: 'none',
                    borderRadius: '8px',
                    fontFamily: '"Cinzel",serif',
                    fontWeight: 600,
                    cursor: savingTrip ? 'wait' : 'pointer',
                    marginBottom: '1rem'
                  }}
                >
                  {savedTrip ? '✅ TRIP SAVED' : savingTrip ? 'SAVING...' : '💾 SAVE THIS TRIP'}
                </button>
                <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                  <p style={{ fontFamily: '"Playfair Display",serif', fontSize: '2rem', color: 'var(--accent-gold)', margin: '0.2rem 0' }}>
                    {fmtFuel(prediction.predictedFuel)}
                  </p>
                  <p style={{ fontFamily: '"IBM Plex Mono",monospace', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>ESTIMATED USAGE</p>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Driver Type: <span style={{ color: 'var(--accent-gold)' }}>{prediction.driverType}</span><br />
                  Confidence: <span style={{ color: 'var(--accent-gold)' }}>{(prediction.confidenceScore * 100).toFixed(0)}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}