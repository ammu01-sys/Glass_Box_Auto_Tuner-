// Landing page presenting the Glass Box platform with interactive hero, feature cards, workflow steps, and CTA banner.
import React, { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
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

function LandingPage() {
  const location = useLocation()

  // Smooth scroll to target section when hash is present in URL
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '')
      const attemptScroll = (retries = 0) => {
        const el = document.getElementById(targetId)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else if (retries < 15) {
          setTimeout(() => attemptScroll(retries + 1), 100)
        }
      }
      setTimeout(() => attemptScroll(0), 100)
    }
  }, [location.hash, location.pathname])

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const features = [
    {
      icon: '🔬',
      title: 'Auto EDA',
      desc: 'Automated Exploratory Data Analysis with correlations, distributions and quality scoring',
      bg: 'rgba(59, 130, 246, 0.15)',
      border: 'rgba(59, 130, 246, 0.3)'
    },
    {
      icon: '🤖',
      title: '4 classification and 2 regression models',
      desc: 'Trains classification and regression models automatically, ranked by performance',
      bg: 'rgba(139, 92, 246, 0.15)',
      border: 'rgba(139, 92, 246, 0.3)'
    },
    {
      icon: '⚡',
      title: 'Optuna Tuning',
      desc: 'Bayesian hyperparameter optimization finds the best model configuration in 30 trials',
      bg: 'rgba(16, 185, 129, 0.15)',
      border: 'rgba(16, 185, 129, 0.3)'
    },
    {
      icon: '🔍',
      title: 'SHAP + LIME',
      desc: 'Every prediction explained. See which features matter most and why',
      bg: 'rgba(245, 158, 11, 0.15)',
      border: 'rgba(245, 158, 11, 0.3)'
    },
    {
      icon: '📦',
      title: 'Eject to Production',
      desc: 'Export a standalone Python script that runs outside the platform',
      bg: 'rgba(239, 68, 68, 0.15)',
      border: 'rgba(239, 68, 68, 0.3)'
    },
    {
      icon: '📊',
      title: 'Excel Reports',
      desc: 'Download complete analysis reports with leaderboard, SHAP insights and preprocessing log',
      bg: 'rgba(20, 184, 166, 0.15)',
      border: 'rgba(20, 184, 166, 0.3)'
    }
  ]

  const steps = [
    {
      num: '01',
      icon: '📁',
      title: 'Upload',
      desc: 'Drop any CSV or Excel file. We validate and preview it instantly.'
    },
    {
      num: '02',
      icon: '📊',
      title: 'Analyze',
      desc: 'Automated EDA, model training, and Optuna hyperparameter tuning.'
    },
    {
      num: '03',
      icon: '🚀',
      title: 'Export',
      desc: 'Download explanations, reports, and production ready Python code.'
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

      {/* SECTION 1: Hero */}
      <section
        style={{
          minHeight: '100vh',
          background: '#0f172a',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: '80px',
          boxSizing: 'border-box'
        }}
      >
        {/* Blurred gradient orb top-right */}
        <div
          style={{
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15), transparent 70%)',
            position: 'absolute',
            top: '-200px',
            right: '-200px',
            filter: 'blur(80px)',
            pointerEvents: 'none'
          }}
        />

        {/* Second orb bottom-left */}
        <div
          style={{
            width: '500px',
            height: '500px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.1), transparent 70%)',
            position: 'absolute',
            bottom: '-100px',
            left: '-100px',
            filter: 'blur(60px)',
            pointerEvents: 'none'
          }}
        />

        {/* Hero Content */}
        <div
          style={{
            maxWidth: '900px',
            margin: '0 auto',
            padding: '40px 24px 60px',
            textAlign: 'center',
            position: 'relative',
            zIndex: 1
          }}
        >
          {/* Animated badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 16px',
              borderRadius: '20px',
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              marginBottom: '32px'
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#3b82f6',
                boxShadow: '0 0 8px #3b82f6'
              }}
            />
            <span style={{ fontSize: '13px', color: '#60a5fa', fontWeight: 600 }}>
              Powered by Explainable AI
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            style={{
              fontSize: 'clamp(40px, 6vw, 72px)',
              fontWeight: 800,
              lineHeight: 1.1,
              color: '#f8fafc',
              margin: '0 0 24px',
              letterSpacing: '-1px'
            }}
          >
            Make Your Data{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                display: 'block'
              }}
            >
              Speak Clearly
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            style={{
              fontSize: 'clamp(16px, 2vw, 20px)',
              color: '#64748b',
              maxWidth: '600px',
              lineHeight: 1.7,
              margin: '0 auto 40px'
            }}
          >
            Upload any dataset. Get automated analysis, transparent AI explanations, and
            production ready code in minutes.
          </motion.p>

          {/* CTA Buttons Row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            style={{
              display: 'flex',
              gap: '16px',
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}
          >
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/signup"
                style={{
                  display: 'inline-block',
                  padding: '16px 36px',
                  background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: 700,
                  borderRadius: '10px',
                  textDecoration: 'none',
                  boxShadow: '0 8px 32px rgba(59, 130, 246, 0.4)'
                }}
              >
                Start Analyzing Free →
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <button
                onClick={scrollToHowItWorks}
                style={{
                  padding: '16px 28px',
                  border: '1px solid #334155',
                  background: 'transparent',
                  color: '#94a3b8',
                  fontSize: '16px',
                  fontWeight: 600,
                  borderRadius: '10px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#64748b'
                  e.currentTarget.style.color = '#f8fafc'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#334155'
                  e.currentTarget.style.color = '#94a3b8'
                }}
              >
                See How It Works
              </button>
            </motion.div>
          </motion.div>

          {/* Social Proof Row */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '32px',
              marginTop: '48px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ fontSize: '13px', color: '#64748b', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ color: '#10b981', fontWeight: 800 }}>✓</span> No coding required
            </div>
            <div style={{ fontSize: '13px', color: '#64748b', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ color: '#10b981', fontWeight: 800 }}>✓</span> Works on any CSV
            </div>
            <div style={{ fontSize: '13px', color: '#64748b', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ color: '#10b981', fontWeight: 800 }}>✓</span> Export production code
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: Feature cards grid */}
      <section
        id="features"
        style={{
          padding: '100px 48px',
          background: 'linear-gradient(180deg, #0f172a 0%, #0a0f1e 100%)',
          boxSizing: 'border-box',
          scrollMarginTop: '80px'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '64px' }}>
          <h2 style={{ fontSize: '40px', fontWeight: 700, color: '#f8fafc', margin: '0 0 12px' }}>
            Everything You Need
          </h2>
          <div
            style={{
              fontSize: '40px',
              fontWeight: 800,
              background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '16px'
            }}
          >
            for Intelligent Data Analysis
          </div>
          <p style={{ fontSize: '16px', color: '#64748b', margin: 0 }}>
            Six state-of-the-art modules designed for complete transparency from data upload to deployment.
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '24px',
            maxWidth: '1200px',
            margin: '0 auto',
            transformStyle: 'preserve-3d'
          }}
        >
          {features.map((feat, idx) => (
            <motion.div
              key={idx}
              variants={itemVariants}
              whileHover={{
                y: -8,
                boxShadow: '0 32px 64px rgba(0,0,0,0.5)',
                borderColor: 'rgba(59,130,246,0.3)',
                transform: 'perspective(1000px) rotateX(2deg) rotateY(2deg)'
              }}
              style={{
                background: 'rgba(30, 41, 59, 0.5)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                borderRadius: '20px',
                padding: '32px',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                transition: 'border-color 0.3s ease, transform 0.3s ease',
                transformStyle: 'preserve-3d',
                boxShadow:
                  '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  background: feat.bg,
                  border: `1px solid ${feat.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '28px',
                  marginBottom: '20px'
                }}
              >
                {feat.icon}
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f8fafc', marginBottom: '10px' }}>
                {feat.title}
              </h3>
              <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                {feat.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* SECTION 3: How it works (3 steps) */}
      <section
        id="how-it-works"
        style={{
          padding: '100px 48px',
          background: '#0a0f1e',
          textAlign: 'center',
          boxSizing: 'border-box',
          scrollMarginTop: '80px'
        }}
      >
        <div style={{ marginBottom: '64px' }}>
          <h2 style={{ fontSize: '40px', fontWeight: 700, color: '#f8fafc', margin: '0 0 12px' }}>
            How It Works
          </h2>
          <p style={{ fontSize: '16px', color: '#64748b', margin: 0 }}>
            Three simple steps to transform raw spreadsheets into deployable machine learning pipelines.
          </p>
        </div>

        <div
          style={{
            maxWidth: '1000px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'stretch',
            justifyContent: 'center',
            gap: '24px',
            flexWrap: 'wrap'
          }}
        >
          {steps.map((step, idx) => (
            <React.Fragment key={idx}>
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.15 }}
                whileHover={{
                  y: -6,
                  boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
                  borderColor: 'rgba(59, 130, 246, 0.4)'
                }}
                style={{
                  flex: '1 1 260px',
                  maxWidth: '300px',
                  background: 'rgba(30, 41, 59, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: '20px',
                  padding: '36px 28px',
                  backdropFilter: 'blur(20px)',
                  textAlign: 'center',
                  position: 'relative',
                  boxShadow:
                    '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
                }}
              >
                <div
                  style={{
                    fontSize: '64px',
                    fontWeight: 900,
                    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    opacity: 0.4,
                    lineHeight: 1,
                    marginBottom: '12px'
                  }}
                >
                  {step.num}
                </div>
                <div style={{ fontSize: '32px', marginBottom: '14px' }}>{step.icon}</div>
                <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', marginBottom: '12px' }}>
                  {step.title}
                </h3>
                <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                  {step.desc}
                </p>
              </motion.div>

              {idx < steps.length - 1 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#334155',
                    fontSize: '28px',
                    padding: '0 4px'
                  }}
                >
                  →
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* SECTION 4: CTA Banner */}
      <section
        style={{
          padding: '80px 48px',
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(139, 92, 246, 0.1))',
          borderTop: '1px solid rgba(59, 130, 246, 0.1)',
          borderBottom: '1px solid rgba(59, 130, 246, 0.1)',
          textAlign: 'center',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '36px', fontWeight: 700, color: '#f8fafc', margin: '0 0 12px' }}>
            Ready to unlock your data?
          </h2>
          <p style={{ fontSize: '16px', color: '#94a3b8', margin: '0 0 32px' }}>
            Join researchers, analysts, and students using Glass Box for transparent, explainable AI.
          </p>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block' }}>
            <Link
              to="/signup"
              style={{
                display: 'inline-block',
                padding: '16px 40px',
                background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                color: 'white',
                fontSize: '16px',
                fontWeight: 700,
                borderRadius: '10px',
                textDecoration: 'none',
                boxShadow: '0 8px 30px rgba(59, 130, 246, 0.4)'
              }}
            >
              Get Started Free →
            </Link>
          </motion.div>
        </div>
      </section>

      <Footer />
    </motion.div>
  )
}

export default LandingPage
