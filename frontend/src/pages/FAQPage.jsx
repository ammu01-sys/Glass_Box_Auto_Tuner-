// Frequently Asked Questions page with an animated accordion answering 12 core platform and technical queries.
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

function FAQPage() {
  const [openIndex, setOpenIndex] = useState(0)

  const faqs = [
    {
      q: 'What file formats does Glass Box support?',
      a: 'Glass Box accepts CSV (.csv) and Excel (.xlsx) files up to 50MB.'
    },
    {
      q: 'Do I need to know machine learning to use Glass Box?',
      a: 'No. Glass Box is designed for beginners. Upload your file and the system handles everything automatically.'
    },
    {
      q: 'What is SHAP and LIME?',
      a: 'SHAP and LIME are Explainable AI techniques that show why your model made each prediction. SHAP gives global feature importance; LIME explains individual predictions in plain English.'
    },
    {
      q: 'What does Eject to Production mean?',
      a: 'It exports a standalone Python script that reproduces your entire pipeline, covering preprocessing, training and evaluation, outside the platform.'
    },
    {
      q: 'How accurate are the models?',
      a: 'On Titanic, the best model achieved 82.7% F1 with Optuna tuning. Accuracy depends on your dataset quality and size.'
    },
    {
      q: 'What is Optuna?',
      a: 'Optuna is a hyperparameter optimization library. Glass Box uses it to automatically find the best settings for your model.'
    },
    {
      q: 'Is my data stored permanently?',
      a: 'Data is stored locally in your session only. Nothing is sent to external servers.'
    },
    {
      q: 'Can I analyze regression problems?',
      a: 'Yes. Glass Box auto-detects whether your target column is classification or regression and selects models accordingly.'
    },
    {
      q: 'What is the 3D Loss Landscape?',
      a: "A 3D visualization of how your model's performance changes across hyperparameter combinations during Optuna tuning."
    },
    {
      q: 'Can I export my results?',
      a: 'Yes. You can download a Python script, a ZIP package, or an Excel report with full analysis details.'
    },
    {
      q: 'What browsers are supported?',
      a: 'Chrome, Firefox, and Edge. Chrome is recommended for best 3D visualization performance.'
    },
    {
      q: 'Is Glass Box free to use?',
      a: 'Yes. Glass Box is a free, open-source FYP project from University of South Asia.'
    }
  ]

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? -1 : index)
  }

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
          Frequently Asked Questions
        </h1>
        <p style={{ fontSize: '18px', color: '#64748b', maxWidth: '600px', margin: '0 auto' }}>
          Everything you need to know about Glass Box, our explainable AI algorithms, and deployment.
        </p>
      </section>

      {/* FAQ LIST (Accordion) */}
      <section style={{ maxWidth: '800px', margin: '0 auto', padding: '0 24px 100px', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={idx}
                style={{
                  background: 'rgba(30, 41, 59, 0.7)',
                  backdropFilter: 'blur(20px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  transition: 'border-color 0.2s ease',
                  boxShadow:
                    '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
                }}
              >
                {/* Question Row */}
                <div
                  onClick={() => toggleFAQ(idx)}
                  style={{
                    padding: '20px 24px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    userSelect: 'none'
                  }}
                >
                  <span style={{ fontSize: '15px', fontWeight: 600, color: '#f8fafc', paddingRight: '16px' }}>
                    {faq.q}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    style={{
                      color: '#64748b',
                      fontSize: '18px',
                      display: 'inline-block',
                      flexShrink: 0
                    }}
                  >
                    ▾
                  </motion.span>
                </div>

                {/* Answer with animated height */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeInOut' }}
                      style={{ overflow: 'hidden' }}
                    >
                      <div
                        style={{
                          padding: '16px 24px 20px',
                          fontSize: '14px',
                          color: '#94a3b8',
                          lineHeight: 1.7,
                          borderTop: '1px solid #1e293b'
                        }}
                      >
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </section>

      <Footer />
    </motion.div>
  )
}

export default FAQPage
