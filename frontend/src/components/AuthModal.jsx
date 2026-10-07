import React, { useState } from 'react'
import GlassBoxLogo from './GlassBoxLogo'
import { authLogin, authRegister } from '../api/client'

function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      let res
      if (isLogin) {
        res = await authLogin(email, password)
      } else {
        res = await authRegister(email, password, fullName)
      }

      if (res && res.status === 'ok' && res.access_token) {
        localStorage.setItem('glassbox_auth_token', res.access_token)
        localStorage.setItem('glassbox_user', JSON.stringify(res.user))
        if (onAuthSuccess) onAuthSuccess(res.user)
        onClose()
      } else {
        setError(res?.message || 'Authentication failed. Please check your credentials.')
      }
    } catch (err) {
      setError(err.message || 'Network error occurred.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setEmail('demo@glassbox.ai')
    setPassword('demo1234')
    setLoading(true)
    setError('')
    
    // Try login first, else register
    let res = await authLogin('demo@glassbox.ai', 'demo1234')
    if (!res || res.status !== 'ok') {
      res = await authRegister('demo@glassbox.ai', 'demo1234', 'Demo Researcher')
    }

    if (res && res.status === 'ok' && res.access_token) {
      localStorage.setItem('glassbox_auth_token', res.access_token)
      localStorage.setItem('glassbox_user', JSON.stringify(res.user))
      if (onAuthSuccess) onAuthSuccess(res.user)
      onClose()
    } else {
      setError(res?.message || 'Failed to login demo account')
    }
    setLoading(false)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '440px',
          background: 'rgba(30, 41, 59, 0.95)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          borderRadius: '20px',
          padding: '36px 32px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.7), 0 0 35px rgba(56, 189, 248, 0.15)',
          color: '#f8fafc',
          position: 'relative'
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '18px',
            right: '18px',
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            fontSize: '22px',
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: '6px'
          }}
        >
          ×
        </button>

        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ display: 'inline-block', marginBottom: '12px' }}>
            <GlassBoxLogo size={48} showGlow={true} />
          </div>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: 800,
              margin: '0 0 6px',
              background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '0.5px'
            }}
          >
            {isLogin ? 'Sign In to Glass Box' : 'Create Your Account'}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
            {isLogin
              ? 'Access your persistent datasets, models & experiments'
              : 'Start building explainable transparent ML pipelines'}
          </p>
        </div>

        {/* Switcher Tabs */}
        <div
          style={{
            display: 'flex',
            background: 'rgba(15, 23, 42, 0.6)',
            borderRadius: '10px',
            padding: '4px',
            marginBottom: '24px',
            border: '1px solid rgba(51, 65, 85, 0.6)'
          }}
        >
          <button
            type="button"
            onClick={() => {
              setIsLogin(true)
              setError('')
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              border: 'none',
              borderRadius: '8px',
              background: isLogin ? 'linear-gradient(135deg, #3b82f6, #6366f1)' : 'transparent',
              color: isLogin ? '#ffffff' : '#94a3b8',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLogin(false)
              setError('')
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              border: 'none',
              borderRadius: '8px',
              background: !isLogin ? 'linear-gradient(135deg, #3b82f6, #6366f1)' : 'transparent',
              color: !isLogin ? '#ffffff' : '#94a3b8',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            Register
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '8px',
              color: '#f87171',
              fontSize: '13px',
              marginBottom: '18px'
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!isLogin && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Jane Doe"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid #334155',
                  color: '#ffffff',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid #334155',
                color: '#ffffff',
                fontSize: '14px',
                boxSizing: 'border-box',
                outline: 'none'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid #334155',
                color: '#ffffff',
                fontSize: '14px',
                boxSizing: 'border-box',
                outline: 'none'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '8px',
              padding: '14px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '15px',
              cursor: loading ? 'wait' : 'pointer',
              boxShadow: '0 4px 18px rgba(59, 130, 246, 0.35)',
              transition: 'all 0.2s ease'
            }}
          >
            {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Demo Fast Login */}
        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <div style={{ position: 'relative', margin: '14px 0', borderTop: '1px solid #334155' }}>
            <span
              style={{
                position: 'absolute',
                top: '-10px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: '#1e293b',
                padding: '0 8px',
                color: '#64748b',
                fontSize: '11px',
                textTransform: 'uppercase'
              }}
            >
              Or Quick Start
            </span>
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '10px',
              border: '1px dashed rgba(56, 189, 248, 0.4)',
              background: 'rgba(56, 189, 248, 0.05)',
              color: '#38bdf8',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            ⚡ Continue as Demo Researcher (1-Click)
          </button>
        </div>
      </div>
    </div>
  )
}

export default AuthModal
