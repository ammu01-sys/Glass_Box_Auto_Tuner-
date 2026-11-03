// Services showcase page highlighting automated EDA, AutoML training, explainable AI, and production code ejection.
import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' }
  }
}

function ServicesPage() {
  const services = [
    {
      icon: '📊',
      title: 'Automated EDA',
      desc: 'Rapidly profile raw tabular datasets with statistical summaries, distribution histograms, skewness indicators, and collinearity heatmaps with zero manual code.',
      features: [
        'Statistical summaries & shape profiling',
        'Interactive Pearson correlation heatmap',
        'Distribution charts & outlier alerts',
        'Comprehensive 0 to 100 Data Quality Scoring'
      ],
      color: '#3b82f6',
      bg: 'rgba(59, 130, 246, 0.15)'
    },
    {
      icon: '🤖',
      title: 'AutoML Pipeline',
      desc: 'Train, benchmark, and rank multiple supervised learning models in parallel using strict fold-isolated ColumnTransformers to guarantee zero data leakage.',
      features: [
        '4 classification and 2 regression models',
        'Stratified 5-Fold Cross-Validation',
        'Automated train/val gap overfitting warnings'
      ],
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.15)'
    },
    {
      icon: '🔍',
      title: 'Explainable AI',
      desc: 'Understand exactly how every model calculates predictions. Inspect global feature importance across populations and trace individual decisions using local surrogates.',
      features: [
        'SHAP global importance & impact rankings',
        'LIME sample decision rule attributions',
        'Interactive test instance inspector',
        'Waterfall charts & contribution scores'
      ],
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.15)'
    },
    {
      icon: '📦',
      title: 'Export & Reports',
      desc: 'Never get locked into a vendor sandbox. Eject your trained pipeline as standalone, reproducible Python code and download complete audit workbooks.',
      features: [
        'Standalone production Python script (predict.py)',
        'Ready to deploy ZIP package with requirements.txt',
        'Multi-tab audit Excel report (.xlsx)',
        'Human-readable text summary & audit log'
      ],
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.15)'
    }
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      style={{
        width: '100%',
        minHeight: '100vh',
        background: '#0f172a',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        overflowX: 'hidden'
      }}
    >
      <Navbar />

      {/* HERO */}
      <section
        style={{
          padding: '140px 48px 60px',
          textAlign: 'center',
          background: 'linear-gradient(180deg, #0a0f1e, #0f172a)',
          boxSizing: 'border-box'
        }}
      >
        <h1
          style={{
            fontSize: '48px',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 16px',
            letterSpacing: '-1px'
          }}
        >
          What Glass Box Offers
        </h1>
        <p
          style={{
            fontSize: '18px',
            color: '#64748b',
            maxWidth: '640px',
            margin: '0 auto',
            lineHeight: 1.7
          }}
        >
          A complete automated machine learning pipeline with full mathematical and visual explainability.
        </p>
      </section>

      {/* 4 SERVICE CARDS (2x2 grid, max-width 1000px) */}
      <section
        style={{
          padding: '40px 24px 100px',
          maxWidth: '1000px',
          margin: '0 auto',
          boxSizing: 'border-box'
        }}
      >
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
            gap: '28px',
            transformStyle: 'preserve-3d'
          }}
        >
          {services.map((srv, idx) => (
            <motion.div
              key={idx}
              variants={itemVariants}
              whileHover={{
                y: -8,
                boxShadow: '0 32px 64px rgba(0,0,0,0.5)',
                borderColor: 'rgba(59, 130, 246, 0.4)',
                transform: 'perspective(1000px) rotateX(2deg) rotateY(2deg)'
              }}
              style={{
                background: 'rgba(30, 41, 59, 0.7)',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '24px',
                padding: '36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow:
                  '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)',
                transformStyle: 'preserve-3d',
                transition: 'border-color 0.3s ease, transform 0.3s ease'
              }}
            >
              <div>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '16px',
                    background: srv.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '32px',
                    marginBottom: '24px',
                    border: `1px solid ${srv.color}33`
                  }}
                >
                  {srv.icon}
                </div>

                <h3 style={{ fontSize: '22px', fontWeight: 700, color: '#f8fafc', marginBottom: '12px' }}>
                  {srv.title}
                </h3>

                <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.7, marginBottom: '24px' }}>
                  {srv.desc}
                </p>

                <div
                  style={{
                    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                    paddingTop: '20px',
                    marginBottom: '24px'
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '1px' }}>
                    Key Capabilities
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {srv.features.map((feat, fIdx) => (
                      <li key={fIdx} style={{ fontSize: '13px', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ color: srv.color, fontWeight: 700 }}>•</span> {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <Link
                  to="/dashboard"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: srv.color,
                    textDecoration: 'none',
                    transition: 'gap 0.2s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.gap = '10px')}
                  onMouseLeave={(e) => (e.currentTarget.style.gap = '6px')}
                >
                  Explore in Workbench →
                </Link>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <Footer />
    </motion.div>
  )
}

export default ServicesPage
