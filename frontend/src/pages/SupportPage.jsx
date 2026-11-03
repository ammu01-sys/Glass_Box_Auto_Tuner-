// Support page offering contact messaging, project institution channels, student emails, and rapid navigation links.
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { sendSupportInquiry } from '../api/client'

function SupportPage() {
  const [name, setName] = useState('Amna Ahmad')
  const [email, setEmail] = useState('amna14ahmad@gmail.com')
  const [subject, setSubject] = useState('General Question')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [lastSent, setLastSent] = useState(null)
  const [apiResponse, setApiResponse] = useState(null)

  // Pre-fill user details if logged in
  useEffect(() => {
    try {
      const userStr = localStorage.getItem('glassbox_user')
      if (userStr) {
        const u = JSON.parse(userStr)
        if (u.full_name || u.name) setName(u.full_name || u.name)
        if (u.email) setEmail(u.email)
      }
    } catch {}
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSending(true)

    const payload = {
      name,
      email,
      subject,
      message,
      sentAt: new Date().toISOString()
    }

    try {
      const existing = JSON.parse(localStorage.getItem('glass_box_inquiries') || '[]')
      localStorage.setItem('glass_box_inquiries', JSON.stringify([payload, ...existing]))
    } catch (err) {
      console.error('Failed to cache inquiry:', err)
    }

    // 1. Dispatch to backend API router to record in database & relay to recipients
    try {
      const res = await sendSupportInquiry({ name, email, subject, message })
      if (res && res.status === 'ok') {
        setApiResponse(res)
      }
    } catch (err) {
      console.warn('Backend inquiry dispatch error:', err)
    }

    setLastSent(payload)
    setSubmitted(true)
    setSending(false)

    // 2. Open Gmail Web compose with pre-filled message in new tab
    const mailtoSubject = encodeURIComponent(`[Glass Box Support] ${subject} from ${name}`)
    const mailtoBody = encodeURIComponent(`From: ${name} (${email})\nSubject: ${subject}\n\nMessage:\n${message}`)
    const recipients = 'amna14ahmad@gmail.com,b-28168@student.usa.edu.pk,b-28071@student.usa.edu.pk'
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${recipients}&su=${mailtoSubject}&body=${mailtoBody}`

    try {
      window.open(gmailUrl, '_blank')
    } catch {}
  }

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    background: 'rgba(15, 23, 42, 0.8)',
    border: '1px solid #1e293b',
    borderRadius: '10px',
    color: '#f8fafc',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s ease'
  }

  const labelStyle = {
    fontSize: '13px',
    color: '#94a3b8',
    marginBottom: '6px',
    display: 'block',
    fontWeight: 500
  }

  const cardStyle = {
    background: 'rgba(30, 41, 59, 0.7)',
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    borderRadius: '20px',
    padding: '24px',
    boxShadow:
      '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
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
          Get Support
        </h1>
        <p style={{ fontSize: '18px', color: '#64748b', maxWidth: '600px', margin: '0 auto' }}>
          We're here to help you get the most out of Glass Box.
        </p>
      </section>

      {/* 2-COLUMN LAYOUT */}
      <section
        style={{
          maxWidth: '1100px',
          margin: '0 auto',
          padding: '0 24px 100px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '32px',
          alignItems: 'start',
          boxSizing: 'border-box'
        }}
      >
        {/* Left column: Contact form card */}
        <div
          style={{
            ...cardStyle,
            padding: '40px'
          }}
        >
          <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', marginBottom: '8px' }}>
            Send us a message
          </h2>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              marginBottom: '22px',
              fontSize: '12px',
              color: '#94a3b8',
              lineHeight: 1.5
            }}
          >
            <span style={{ color: '#60a5fa', fontWeight: 600 }}>Recipient Notice: </span>
            Your message will be sent directly to the project team:
            <div style={{ marginTop: '4px', color: '#cbd5e1', fontWeight: 500 }}>
              • <strong>Amna Ahmad:</strong> amna14ahmad@gmail.com / b-28168@student.usa.edu.pk<br />
              • <strong>Aliha Shakeel:</strong> b-28071@student.usa.edu.pk
            </div>
          </div>

          {submitted ? (
            <div
              style={{
                padding: '32px 24px',
                borderRadius: '16px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                textAlign: 'center',
                lineHeight: 1.6
              }}
            >
              <div style={{ fontSize: '40px', marginBottom: '10px' }}>✓</div>
              <div style={{ fontWeight: 700, fontSize: '20px', color: '#f8fafc', marginBottom: '6px' }}>
                Message Dispatched!
              </div>
              <div style={{ fontSize: '13px', color: '#cbd5e1', marginBottom: '18px', maxWidth: '500px', margin: '0 auto 18px' }}>
                {apiResponse?.message || 'Your inquiry has been successfully recorded in the database and prepared for delivery to:'}
                <div
                  style={{
                    marginTop: '10px',
                    padding: '12px 16px',
                    background: 'rgba(15, 23, 42, 0.75)',
                    borderRadius: '10px',
                    textAlign: 'left',
                    fontSize: '13px',
                    color: '#93c5fd',
                    border: '1px solid rgba(59, 130, 246, 0.2)'
                  }}
                >
                  <div style={{ marginBottom: '4px' }}>• <strong>Amna Ahmad:</strong> amna14ahmad@gmail.com, b-28168@student.usa.edu.pk</div>
                  <div>• <strong>Aliha Shakeel:</strong> b-28071@student.usa.edu.pk</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {lastSent && (
                  <>
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=amna14ahmad@gmail.com,b-28168@student.usa.edu.pk,b-28071@student.usa.edu.pk&su=${encodeURIComponent(`[Glass Box Support] ${lastSent.subject} from ${lastSent.name}`)}&body=${encodeURIComponent(`From: ${lastSent.name} (${lastSent.email})\nSubject: ${lastSent.subject}\n\nMessage:\n${lastSent.message}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '10px 18px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                        color: 'white',
                        textDecoration: 'none',
                        fontSize: '13px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 4px 14px rgba(239, 68, 68, 0.35)'
                      }}
                      title="Open and send directly in Google Mail Web"
                    >
                      🚀 Open in Gmail Web
                    </a>

                    <a
                      href={`mailto:amna14ahmad@gmail.com,b-28168@student.usa.edu.pk,b-28071@student.usa.edu.pk?subject=${encodeURIComponent(`[Glass Box Support] ${lastSent.subject} from ${lastSent.name}`)}&body=${encodeURIComponent(`From: ${lastSent.name} (${lastSent.email})\nSubject: ${lastSent.subject}\n\nMessage:\n${lastSent.message}`)}`}
                      style={{
                        padding: '10px 18px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                        color: 'white',
                        textDecoration: 'none',
                        fontSize: '13px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)'
                      }}
                      title="Open your default system mail application"
                    >
                      ✉️ Open in Desktop Mail App
                    </a>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false)
                    setMessage('')
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(52, 211, 153, 0.4)',
                    color: '#34d399',
                    padding: '9px 18px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 500
                  }}
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={labelStyle}>Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amna Ahmad"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={{
                    ...inputStyle,
                    cursor: 'pointer',
                    background: '#0f172a'
                  }}
                >
                  <option value="General Question">General Question</option>
                  <option value="Bug Report">Bug Report</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Message</label>
                <textarea
                  required
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your inquiry or the issue you encountered..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={sending}
                style={{
                  padding: '14px',
                  background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                  color: 'white',
                  fontSize: '15px',
                  fontWeight: 600,
                  borderRadius: '10px',
                  border: 'none',
                  cursor: sending ? 'wait' : 'pointer',
                  boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)',
                  marginTop: '8px',
                  opacity: sending ? 0.7 : 1
                }}
              >
                {sending ? 'Sending message...' : 'Send Message →'}
              </motion.button>
            </form>
          )}
        </div>

        {/* Right column: Contact info cards (stacked) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Card 1: Email */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px'
                }}
              >
                📧
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f8fafc', margin: '0 0 4px' }}>
                  Email
                </h3>
                <div style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
                  <div>
                    <strong>Amna Ahmad:</strong>{' '}
                    <a href="mailto:amna14ahmad@gmail.com" style={{ color: '#38bdf8', textDecoration: 'none' }}>
                      amna14ahmad@gmail.com
                    </a>{' '}
                    /{' '}
                    <a href="mailto:b-28168@student.usa.edu.pk" style={{ color: '#94a3b8', textDecoration: 'none' }}>
                      b-28168@student.usa.edu.pk
                    </a>
                  </div>
                  <div>
                    <strong>Aliha Shakeel:</strong>{' '}
                    <a href="mailto:b-28071@student.usa.edu.pk" style={{ color: '#38bdf8', textDecoration: 'none' }}>
                      b-28071@student.usa.edu.pk
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: University */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(59, 130, 246, 0.2))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px'
                }}
              >
                🏛
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f8fafc', margin: '0 0 4px' }}>
                  University
                </h3>
                <div style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5 }}>
                  University of South Asia<br />
                  Department of Computer Science<br />
                  Lahore, Pakistan
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Project */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(52, 211, 153, 0.2))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px'
                }}
              >
                📋
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f8fafc', margin: '0 0 4px' }}>
                  Project
                </h3>
                <div style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5 }}>
                  FYP Batch 2026 / 2027<br />
                  Supervised by faculty at USA
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Quick Links */}
          <div style={cardStyle}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f8fafc', marginBottom: '14px' }}>
              Quick Links
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link
                to="/faq"
                style={{
                  color: '#38bdf8',
                  fontSize: '13px',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <span>Read Frequently Asked Questions</span>
                <span>→</span>
              </Link>
              <Link
                to="/about"
                style={{
                  color: '#a78bfa',
                  fontSize: '13px',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <span>Learn about our Mission & Team</span>
                <span>→</span>
              </Link>
              <Link
                to="/services"
                style={{
                  color: '#34d399',
                  fontSize: '13px',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <span>Explore all ML Capabilities</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </motion.div>
  )
}

export default SupportPage
