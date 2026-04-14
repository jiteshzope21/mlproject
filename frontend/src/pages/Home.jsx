import React, { useState } from 'react';
import Dashboard from '../components/Dashboard';

export default function Home() {
  const [savedTrips, setSavedTrips] = useState([]);

  const handleTripSaved = (trip) => {
    setSavedTrips((prev) => [trip, ...prev]);
  };

  return (
    <div className="page-enter" style={{ maxWidth: '900px', margin: '0 auto', padding: '6rem 1.5rem 3rem' }}>
      {/* Hero header */}
      <div style={{ marginBottom: '2.5rem' }}>
        <p
          style={{
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: '0.68rem',
            letterSpacing: '0.2em',
            color: 'var(--text-muted)',
            marginBottom: '0.5rem',
          }}
        >
          AI-POWERED FUEL INTELLIGENCE
        </p>
        <h1
          style={{
            fontFamily: '"Cinzel", serif',
            fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: 'var(--text-primary)',
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          FuelSense{' '}
          <span style={{ color: 'var(--accent-gold)' }}>Dashboard</span>
        </h1>
        <p
          style={{
            fontFamily: '"Cormorant Garamond", serif',
            fontSize: '1.15rem',
            color: 'var(--text-secondary)',
            marginTop: '0.7rem',
            maxWidth: '540px',
            lineHeight: 1.6,
          }}
        >
          Enter your trip details to receive intelligent predictions, driver behaviour
          classification, and personalised fuel optimisation recommendations.
        </p>

        <div className="gold-divider" style={{ marginTop: '1.5rem', maxWidth: '200px' }} />
      </div>

      <Dashboard onTripSaved={handleTripSaved} />
    </div>
  );
}
