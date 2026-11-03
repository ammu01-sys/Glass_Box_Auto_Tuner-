// 4-column footer component displaying brand information, product links, project details, and legal modals.
import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import GlassBoxLogo from './GlassBoxLogo'

const legalContent = {
  privacy: {
    icon: '🛡️',
    tag: 'Data Privacy & Security',
    title: 'Privacy Policy',
    intro: 'Your datasets, session models, and account details remain strictly confidential and under your complete control.',
    sections: [
      {
        heading: 'Strict Dataset Isolation',
        text: 'Uploaded CSV datasets are processed exclusively within your private session. Your raw data is never exposed publicly, never shared across accounts, and never used to train external global models.'
      },
      {
        heading: 'Zero Third-Party Sharing',
        text: 'Glass Box does not sell, rent, or syndicate user datasets, engineered features, or trained weights to advertisers or commercial third-party aggregators.'
      },
      {
        heading: 'Local & SQLite Persistence',
        text: 'Dataset statistics, preprocessing logs, and model checkpoints are securely stored in your local or isolated SQLite workspace database.'
      },
      {
        heading: 'Total Right to Erasure',
        text: 'You maintain 100% data sovereignty. Through the Project & Session History dashboard, you can permanently delete any cached dataset, session, and trained model with a single click at any time.'
      },
      {
        heading: 'Encrypted Authentication',
        text: 'Google OAuth credentials and authentication tokens are securely handled and kept strictly within your authorized browser session.'
      }
    ]
  },
  terms: {
    icon: '📜',
    tag: 'Academic & Platform Usage',
    title: 'Terms of Service',
    intro: 'Standard guidelines governing the fair, academic, and research use of the Glass Box platform.',
    sections: [
      {
        heading: 'Academic & Educational Mission',
        text: 'Glass Box was designed and engineered as a Final Year Project at the University of South Asia to advance transparent, explainable AutoML for researchers, students, and practitioners.'
      },
      {
        heading: 'Zero Vendor Lock In',
        text: 'All trained pipelines, serialized .pkl weights, audit workbooks, and ejected Python scripts are 100% your intellectual property, free to be modified and deployed anywhere without restriction.'
      },
      {
        heading: 'Responsible Compute Usage',
        text: 'Users agree not to upload malicious binaries or attempt to deliberately overwhelm shared Bayesian hyperparameter optimization (Optuna) compute services.'
      },
      {
        heading: 'Software Disclaimer',
        text: 'Provided as is under open research principles. While the engine enforces strict fold safe leakage prevention, users are encouraged to audit models before deployment in high stakes clinical or financial contexts.'
      }
    ]
  },
  ethics: {
    icon: '⚖️',
    tag: 'Transparent & Accountable AI',
    title: 'AI Ethics & Transparency',
    intro: 'Our core philosophy rejecting opaque black box machine learning in favor of interpretable, human-aligned AI.',
    sections: [
      {
        heading: 'Anti Black Box Philosophy',
        text: 'We believe no high impact model should operate as an unexplainable black box. Glass Box automatically generates SHAP (Shapley Additive Explanations) and LIME local rule attributions for every prediction.'
      },
      {
        heading: 'Fold Safe Leakage Prevention',
        text: 'All scalers, imputers, and encoders are encapsulated strictly within cross-validation folds using scikit-learn ColumnTransformer, eliminating artificial performance inflation.'
      },
      {
        heading: 'Fairness & Bias Auditing',
        text: 'Global feature importance charts allow developers and auditors to detect sensitive proxy variables and mitigate algorithmic bias before deployment.'
      },
      {
        heading: 'Human in the Loop Governance',
        text: 'Glass Box empowers human decision-makers rather than replacing them. Real-time tuning sliders, model leaderboards, and transparent preprocessing logs keep humans in full control.'
      }
    ]
  }
}

function Footer() {
  const location = useLocation()
  const navigate = useNavigate()
  const [activeModal, setActiveModal] = useState(null)

  // ESC key and scroll lock handler for legal dialogs
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setActiveModal(null)
    }
    if (activeModal) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [activeModal])

  const handleSectionScroll = (e, sectionId) => {
    e.preventDefault()
    if (location.pathname === '/') {
      const el = document.getElementById(sectionId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        window.history.pushState(null, '', `/#${sectionId}`)
      } else {
        window.location.hash = sectionId
      }
    } else {
      navigate(`/#${sectionId}`)
    }
  }

  const headingStyle = {
    fontSize: '15px',
    fontWeight: 700,
    color: '#f8fafc',
    marginBottom: '20px',
    letterSpacing: '0.5px'
  }

  return (
    <footer
      style={{
        background: '#060b14',
        padding: '64px 48px 24px',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        position: 'relative',
        zIndex: 10,
        boxSizing: 'border-box'
      }}
    >
      <style>{`
        .gb-footer-link {
          color: #94a3b8;
          font-size: 14px;
          text-decoration: none;
          transition: all 0.2s ease;
          display: block;
          margin-bottom: 12px;
          cursor: pointer;
        }
        .gb-footer-link:hover {
          color: #60a5fa !important;
          transform: translateX(3px);
        }
      `}</style>
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '40px'
        }}
      >
        {/* Col 1: Brand */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <GlassBoxLogo size={36} showGlow={true} />
            <div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  letterSpacing: '2.5px',
                  background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  lineHeight: 1.1
                }}
              >
                GLASS BOX
              </div>
              <div
                style={{
                  fontSize: '10px',
                  color: '#64748b',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  marginTop: '2px'
                }}
              >
                Auto-Tuner & EDA Engine
              </div>
            </div>
          </div>
          <p
            style={{
              color: '#475569',
              fontSize: '13px',
              lineHeight: 1.6,
              margin: '0 0 8px'
            }}
          >
            University of South Asia • FYP 2026 / 2027
          </p>
          <p
            style={{
              color: '#334155',
              fontSize: '12px',
              lineHeight: 1.5,
              margin: 0
            }}
          >
            Empowering students, researchers, and engineers with transparent, explainable machine learning.
          </p>
        </div>

        {/* Col 2: Product */}
        <div>
          <h4 style={headingStyle}>Product</h4>
          <Link to="/dashboard" className="gb-footer-link">Dashboard</Link>
          <a
            href="/#how-it-works"
            onClick={(e) => handleSectionScroll(e, 'how-it-works')}
            className="gb-footer-link"
          >
            How It Works
          </a>
          <a
            href="/#features"
            onClick={(e) => handleSectionScroll(e, 'features')}
            className="gb-footer-link"
          >
            Features
          </a>
          <Link to="/services" className="gb-footer-link">ML Services</Link>
        </div>

        {/* Col 3: Project */}
        <div>
          <h4 style={headingStyle}>Project</h4>
          <Link to="/about" className="gb-footer-link">About</Link>
          <Link to="/services" className="gb-footer-link">Services</Link>
          <Link to="/support" className="gb-footer-link">Support</Link>
          <Link to="/faq" className="gb-footer-link">FAQ</Link>
        </div>

        {/* Col 4: Legal & Ethics */}
        <div>
          <h4 style={headingStyle}>Legal & Ethics</h4>
          <a
            href="#privacy"
            onClick={(e) => {
              e.preventDefault()
              setActiveModal('privacy')
            }}
            className="gb-footer-link"
          >
            Privacy Policy
          </a>
          <a
            href="#terms"
            onClick={(e) => {
              e.preventDefault()
              setActiveModal('terms')
            }}
            className="gb-footer-link"
          >
            Terms of Service
          </a>
          <a
            href="#ethics"
            onClick={(e) => {
              e.preventDefault()
              setActiveModal('ethics')
            }}
            className="gb-footer-link"
          >
            AI Ethics & Transparency
          </a>
        </div>
      </div>

      {/* Bottom bar */}
      <div
        style={{
          maxWidth: '1200px',
          margin: '40px auto 0',
          paddingTop: '20px',
          borderTop: '1px solid rgba(255,255,255,0.04)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <span style={{ fontSize: '12px', color: '#475569' }}>
          © 2027 Glass Box. University of South Asia
        </span>
        <span style={{ fontSize: '12px', color: '#334155' }}>
          Final Year Project • Amna Ahmad & Aliha Shakeel
        </span>
      </div>

      {/* Modal Dialog for Privacy, Terms, and AI Ethics */}
      <AnimatePresence>
        {activeModal && legalContent[activeModal] && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(3, 7, 18, 0.8)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              boxSizing: 'border-box'
            }}
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'linear-gradient(180deg, #0f172a 0%, #0a0f1d 100%)',
                border: '1px solid rgba(59, 130, 246, 0.25)',
                borderRadius: '20px',
                width: '100%',
                maxWidth: '600px',
                maxHeight: '85vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.85), 0 0 30px rgba(59, 130, 246, 0.15)',
                overflow: 'hidden'
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: '24px 28px 16px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px'
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      color: '#60a5fa',
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase',
                      marginBottom: '8px'
                    }}
                  >
                    <span>{legalContent[activeModal].icon}</span>
                    <span>{legalContent[activeModal].tag}</span>
                  </div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '22px',
                      fontWeight: 800,
                      color: '#f8fafc',
                      letterSpacing: '-0.3px'
                    }}
                  >
                    {legalContent[activeModal].title}
                  </h3>
                  <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#94a3b8', lineHeight: 1.5 }}>
                    {legalContent[activeModal].intro}
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    color: '#94a3b8',
                    width: '32px',
                    height: '32px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px',
                    flexShrink: 0,
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff'
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#94a3b8'
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div
                style={{
                  padding: '24px 28px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                {legalContent[activeModal].sections.map((sec, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(30, 41, 59, 0.4)',
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      borderRadius: '12px',
                      padding: '14px 16px'
                    }}
                  >
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#38bdf8',
                        marginBottom: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span style={{ color: '#10b981' }}>✓</span>
                      {sec.heading}
                    </div>
                    <div style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6 }}>
                      {sec.text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: '16px 28px',
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                  background: 'rgba(15, 23, 42, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  Glass Box • Transparent Machine Learning
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  style={{
                    background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    padding: '8px 20px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                    transition: 'opacity 0.2s'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
                >
                  Understood
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </footer>
  )
}

export default Footer
