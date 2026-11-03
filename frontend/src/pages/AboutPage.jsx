// About page describing project origins, University of South Asia academic context, core values, team, and tech stack.
import React from 'react'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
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

function AboutPage() {
  const team = [
    {
      name: 'Amna Ahmad',
      role: 'Lead Developer & Designer',
      regNo: 'B-28168',
      email: 'b-28168@student.usa.edu.pk',
      initials: 'AA'
    },
    {
      name: 'Aliha Shakeel',
      role: 'ML Engineer & Analyst',
      regNo: 'B-28071',
      email: 'b-28071@student.usa.edu.pk',
      initials: 'AS'
    }
  ]

  const values = [
    {
      icon: '🔍',
      title: 'Transparency',
      desc: 'Eliminating the black-box nature of machine learning by exposing exact pipeline transformations and feature attributions.'
    },
    {
      icon: '🌍',
      title: 'Accessibility',
      desc: 'Democratizing data science with intuitive no-code drag-and-drop workflows and real-time parameter tuning.'
    },
    {
      icon: '🛡️',
      title: 'Trust',
      desc: 'Rigorous fold-safe cross-validation and strict leakage prevention to ensure every evaluation metric is genuinely reliable.'
    }
  ]

  const technologies = [
    { name: 'FastAPI', icon: '⚡' },
    { name: 'React', icon: '⚛️' },
    { name: 'Scikit-learn', icon: '🤖' },
    { name: 'SHAP', icon: '🎯' },
    { name: 'LIME', icon: '🔬' },
    { name: 'Optuna', icon: '🎛️' },
    { name: 'SQLite', icon: '💾' },
    { name: 'Three.js', icon: '🌐' },
    { name: 'Framer Motion', icon: '✨' },
    { name: 'Python', icon: '🐍' },
    { name: 'Pandas', icon: '🐼' },
    { name: 'Docker', icon: '🐳' }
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

      {/* HERO SECTION */}
      <section
        style={{
          padding: '140px 48px 80px',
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
          About Glass Box
        </h1>
        <p
          style={{
            fontSize: '18px',
            color: '#64748b',
            maxWidth: '600px',
            margin: '20px auto 0',
            lineHeight: 1.7
          }}
        >
          Built as a Final Year Project at the University of South Asia, Glass Box makes
          machine learning transparent and accessible to everyone.
        </p>
      </section>

      {/* MISSION SECTION (2 Columns) */}
      <section
        style={{
          padding: '80px 48px',
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '48px',
          alignItems: 'center',
          boxSizing: 'border-box'
        }}
      >
        <div>
          <span
            style={{
              fontSize: '13px',
              textTransform: 'uppercase',
              color: '#38bdf8',
              fontWeight: 700,
              letterSpacing: '1.5px'
            }}
          >
            Our Philosophy
          </span>
          <h2
            style={{
              fontSize: '36px',
              fontWeight: 800,
              color: '#f8fafc',
              margin: '12px 0 24px',
              lineHeight: 1.2
            }}
          >
            Demystifying AI through{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #38bdf8, #818cf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              Open Transparency
            </span>
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '15px', lineHeight: 1.8, marginBottom: '20px' }}>
            Traditional AutoML platforms treat machine learning as an impenetrable black box: data goes in,
            predictions come out, but nobody knows why. This lack of visibility breeds mistrust and conceals
            harmful preprocessing data leakage.
          </p>
          <p style={{ color: '#94a3b8', fontSize: '15px', lineHeight: 1.8 }}>
            Glass Box reverses this paradigm by making every algorithm, decision rule, and hyperparameter
            tangible and inspectable in real-time. Whether you are validating model safety for high-stakes decisions
            or learning data science fundamentals, Glass Box puts you in full control.
          </p>
        </div>

        {/* 3 Value Cards Stacked */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {values.map((v, i) => (
            <div
              key={i}
              style={{
                background: 'rgba(30, 41, 59, 0.7)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                gap: '20px',
                alignItems: 'flex-start',
                boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(59, 130, 246, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px',
                  flexShrink: 0
                }}
              >
                {v.icon}
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#f8fafc', margin: '0 0 6px' }}>
                  {v.title}
                </h3>
                <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                  {v.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TEAM SECTION */}
      <section
        style={{
          padding: '80px 48px',
          background: '#0a0f1e',
          textAlign: 'center',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ marginBottom: '48px' }}>
          <h2 style={{ fontSize: '36px', fontWeight: 800, color: '#f8fafc', margin: '0 0 12px' }}>
            Meet the Team
          </h2>
          <p style={{ fontSize: '15px', color: '#64748b', margin: 0 }}>
            Under the guidance of our Project Supervisor • University of South Asia
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '32px',
            flexWrap: 'wrap',
            maxWidth: '800px',
            margin: '0 auto'
          }}
        >
          {team.map((m, idx) => (
            <motion.div
              key={idx}
              whileHover={{ y: -6, boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}
              style={{
                background: 'rgba(30, 41, 59, 0.7)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '24px',
                padding: '36px 32px',
                width: '280px',
                textAlign: 'center',
                boxShadow:
                  '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)',
                boxSizing: 'border-box'
              }}
            >
              <div
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                  margin: '0 auto 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '28px',
                  fontWeight: 700,
                  color: 'white',
                  border: '2px solid rgba(59, 130, 246, 0.3)'
                }}
              >
                {m.initials}
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc', margin: '0 0 6px' }}>
                {m.name}
              </h3>
              <div style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 600, marginBottom: '6px' }}>
                {m.role}
              </div>
              <div style={{ fontSize: '12px', color: '#a78bfa', marginBottom: '12px', fontWeight: 500 }}>
                {m.regNo}
              </div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {m.email}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TECH STACK SECTION */}
      <section
        style={{
          padding: '80px 48px 100px',
          maxWidth: '1200px',
          margin: '0 auto',
          textAlign: 'center',
          boxSizing: 'border-box'
        }}
      >
        <h2 style={{ fontSize: '36px', fontWeight: 800, color: '#f8fafc', marginBottom: '40px' }}>
          Built With
        </h2>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '16px'
          }}
        >
          {technologies.map((t, idx) => (
            <motion.div
              key={idx}
              variants={itemVariants}
              whileHover={{ y: -4, borderColor: 'rgba(59, 130, 246, 0.4)' }}
              style={{
                background: 'rgba(30, 41, 59, 0.6)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                borderRadius: '14px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#f8fafc',
                boxShadow: '0 8px 24px rgba(0,0,0,0.2)'
              }}
            >
              <span style={{ fontSize: '18px' }}>{t.icon}</span>
              <span>{t.name}</span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <Footer />
    </motion.div>
  )
}

export default AboutPage
