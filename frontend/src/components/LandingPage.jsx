import React, { useState } from 'react'
import GlassBoxLogo from './GlassBoxLogo'
import { loadDemoDataset } from '../api/client'

function LandingPage({ onLaunchWorkbench, onDemoLoaded, onOpenAuth, currentUser, onLogout, onOpenHistory }) {
  const [loadingDemo, setLoadingDemo] = useState(false)

  const handleDemoClick = async (datasetName = 'titanic') => {
    setLoadingDemo(true)
    try {
      const res = await loadDemoDataset(datasetName)
      if (res && res.status === 'ok') {
        if (onDemoLoaded) {
          onDemoLoaded(res)
        }
      } else {
        alert(res?.message || 'Failed to load demo dataset')
      }
    } catch (e) {
      alert('Error loading demo: ' + e.message)
    } finally {
      setLoadingDemo(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0f1d',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        position: 'relative',
        overflowX: 'hidden'
      }}
    >
      {/* Background Ambient Glows */}
      <div
        style={{
          position: 'absolute',
          top: '-150px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '700px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.12) 0%, rgba(99, 102, 241, 0.08) 50%, transparent 80%)',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {/* Navigation Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          background: 'rgba(10, 15, 29, 0.85)',
          borderBottom: '1px solid rgba(51, 65, 85, 0.5)',
          padding: '0 36px',
          height: '72px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <GlassBoxLogo size={38} showGlow={true} />
          <div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 800,
                letterSpacing: '2px',
                background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                lineHeight: 1.1
              }}
            >
              GLASS BOX
            </div>
            <div style={{ fontSize: '10px', color: '#64748b', letterSpacing: '1px', textTransform: 'uppercase' }}>
              Auto-Tuner & EDA Engine
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={onOpenHistory}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: 'rgba(30, 41, 59, 0.7)',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            📁 Saved Projects
          </button>

          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  background: 'rgba(56, 189, 248, 0.1)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: '#38bdf8',
                  fontSize: '13px',
                  fontWeight: 600
                }}
              >
                👤 {currentUser.full_name || currentUser.email}
              </div>
              <button
                onClick={onLogout}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: '1px solid #334155',
                  color: '#94a3b8',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(99, 102, 241, 0.2))',
                border: '1px solid rgba(99, 102, 241, 0.4)',
                color: '#e2e8f0',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Sign In
            </button>
          )}

          <button
            onClick={onLaunchWorkbench}
            style={{
              padding: '9px 20px',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 15px rgba(59, 130, 246, 0.35)',
              transition: 'all 0.2s ease'
            }}
          >
            Launch Workbench →
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '80px 24px 60px',
          textAlign: 'center',
          position: 'relative',
          zIndex: 1
        }}
      >
        <div style={{ display: 'inline-block', marginBottom: '24px' }}>
          <GlassBoxLogo size={80} showGlow={true} />
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 16px',
            borderRadius: '20px',
            background: 'rgba(56, 189, 248, 0.1)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            color: '#38bdf8',
            fontSize: '13px',
            fontWeight: 600,
            marginBottom: '24px'
          }}
        >
          ✨ Zero Black-Box Compromises • Pure Explainable Machine Learning
        </div>

        <h1
          style={{
            fontSize: '52px',
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: '-1px',
            margin: '0 auto 20px',
            maxWidth: '900px',
            background: 'linear-gradient(135deg, #ffffff 40%, #94a3b8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          Automate Machine Learning with{' '}
          <span
            style={{
              background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Complete Transparency
          </span>
        </h1>

        <p
          style={{
            fontSize: '18px',
            color: '#94a3b8',
            lineHeight: 1.6,
            maxWidth: '720px',
            margin: '0 auto 40px'
          }}
        >
          From exploratory data profiling to fold-safe cross validation, Bayesian hyperparameter optimization,
          real-time sliders, SHAP/LIME explainability, and standalone Python package exports.
        </p>

        {/* Hero CTA Buttons */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <button
            onClick={onLaunchWorkbench}
            style={{
              padding: '16px 36px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 8px 25px rgba(59, 130, 246, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}
          >
            🚀 Launch AutoML Workbench
          </button>

          <button
            onClick={() => handleDemoClick('titanic')}
            disabled={loadingDemo}
            style={{
              padding: '16px 28px',
              borderRadius: '12px',
              background: 'rgba(30, 41, 59, 0.8)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              color: '#38bdf8',
              fontSize: '15px',
              fontWeight: 600,
              cursor: loadingDemo ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
            }}
          >
            {loadingDemo ? '⏳ Ingesting Titanic...' : '⚡ Try Titanic Dataset (1-Click Demo)'}
          </button>
        </div>
      </section>

      {/* 3 Core Innovation Pillars */}
      <section
        style={{
          maxWidth: '1200px',
          margin: '40px auto 80px',
          padding: '0 24px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px'
        }}
      >
        {/* Card 1 */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: '20px',
            padding: '32px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            transition: 'transform 0.2s ease, border-color 0.2s ease'
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              marginBottom: '20px'
            }}
          >
            🎛️
          </div>
          <h3 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 10px', color: '#ffffff' }}>
            Sub-Second Quick Tuning
          </h3>
          <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
            Adjust max depth, regularizers, and estimator counts with live sliders. Receive updated cross-validation
            metrics in 100ms without restarting full grid runs.
          </p>
        </div>

        {/* Card 2 */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: '20px',
            padding: '32px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(167, 139, 250, 0.15)',
              border: '1px solid rgba(167, 139, 250, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              marginBottom: '20px'
            }}
          >
            🔍
          </div>
          <h3 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 10px', color: '#ffffff' }}>
            Glass-Box Explainability
          </h3>
          <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
            Inspect exact mathematical attributions with Tree/Linear SHAP and instance-level LIME perturbation graphs.
            Verify exactly why the model made any given prediction.
          </p>
        </div>

        {/* Card 3 */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: '20px',
            padding: '32px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(52, 211, 153, 0.15)',
              border: '1px solid rgba(52, 211, 153, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              marginBottom: '20px'
            }}
          >
            📦
          </div>
          <h3 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 10px', color: '#ffffff' }}>
            Eject to Production
          </h3>
          <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
            Zero proprietary lock-in. Download a complete standalone Python deployment package with serialized
            `.pkl` pipelines, `requirements.txt`, and audit Excel workbooks with one click.
          </p>
        </div>
      </section>

      {/* Comparison Section */}
      <section
        style={{
          maxWidth: '1000px',
          margin: '0 auto 100px',
          padding: '0 24px'
        }}
      >
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: '20px',
            padding: '36px',
            overflowX: 'auto'
          }}
        >
          <h3 style={{ fontSize: '22px', fontWeight: 800, textAlign: 'center', margin: '0 0 24px' }}>
            Why Glass Box vs Conventional AutoML
          </h3>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                <th style={{ padding: '12px 16px' }}>Feature</th>
                <th style={{ padding: '12px 16px', color: '#f87171' }}>Black-Box AutoML</th>
                <th style={{ padding: '12px 16px', color: '#38bdf8' }}>Glass Box Engine</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid rgba(51, 65, 85, 0.4)' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600 }}>Preprocessing Leakage</td>
                <td style={{ padding: '14px 16px', color: '#94a3b8' }}>❌ Often fits scalers before CV</td>
                <td style={{ padding: '14px 16px', color: '#34d399', fontWeight: 600 }}>✅ Strict Fold-Safe ColumnTransformer inside CV</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(51, 65, 85, 0.4)' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600 }}>Hyperparameter Tuning</td>
                <td style={{ padding: '14px 16px', color: '#94a3b8' }}>❌ Black-box cloud compute wait times</td>
                <td style={{ padding: '14px 16px', color: '#34d399', fontWeight: 600 }}>✅ Bayesian Optuna + Real-Time Sliders</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(51, 65, 85, 0.4)' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600 }}>Explainability (XAI)</td>
                <td style={{ padding: '14px 16px', color: '#94a3b8' }}>❌ None or opaque importance numbers</td>
                <td style={{ padding: '14px 16px', color: '#34d399', fontWeight: 600 }}>✅ Native SHAP Values & LIME Rule Attribution</td>
              </tr>
              <tr>
                <td style={{ padding: '14px 16px', fontWeight: 600 }}>Vendor Lock-In</td>
                <td style={{ padding: '14px 16px', color: '#94a3b8' }}>❌ Proprietary API endpoints</td>
                <td style={{ padding: '14px 16px', color: '#34d399', fontWeight: 600 }}>✅ 100% Standalone scikit-learn Code Export</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid rgba(51, 65, 85, 0.4)',
          padding: '32px 24px',
          textAlign: 'center',
          color: '#64748b',
          fontSize: '13px'
        }}
      >
        Glass Box Auto-Tuner & EDA Engine • Transparent Machine Learning Architecture
      </footer>
    </div>
  )
}

export default LandingPage
