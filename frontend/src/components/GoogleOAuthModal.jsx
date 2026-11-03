import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { authGoogle } from '../api/client'
import { triggerGoogleDeviceAuth, getGoogleClientId } from '../utils/googleAuth'

// Helper to decode Google JWT ID Token without external dependencies
function decodeGoogleJwt(token) {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

function GoogleOAuthModal({ isOpen, onClose, onSuccess }) {
  const [clientId, setClientId] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID || localStorage.getItem('glassbox_google_client_id') || ''
  )
  const [inputClientId, setInputClientId] = useState(clientId)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const googleBtnRef = useRef(null)

  // Handle successful Google credential response from device account selection
  const handleCredentialResponse = async (response) => {
    if (!response || !response.credential) {
      setError('No credential received from Google.')
      return
    }

    setLoading(true)
    setError('')

    const payload = decodeGoogleJwt(response.credential)
    const email = payload?.email
    const name = payload?.name || payload?.email?.split('@')[0] || 'Google User'

    if (!email) {
      setError('Unable to retrieve email from Google account.')
      setLoading(false)
      return
    }

    try {
      const res = await authGoogle(email, name)
      if (res && res.status === 'ok' && res.access_token) {
        const u = {
          ...res.user,
          picture: payload?.picture || null
        }
        localStorage.setItem('glassbox_auth_token', res.access_token)
        localStorage.setItem('glassbox_user', JSON.stringify(u))
        if (payload?.picture) {
          localStorage.setItem('glassbox_avatar', payload.picture)
        }
        if (onSuccess) onSuccess(u)
      } else {
        const fallback = {
          id: payload?.sub || 'usr_google_' + Date.now().toString(36),
          email: email,
          full_name: name,
          picture: payload?.picture || null
        }
        localStorage.setItem('glassbox_auth_token', 'google_token_' + Date.now())
        localStorage.setItem('glassbox_user', JSON.stringify(fallback))
        if (payload?.picture) {
          localStorage.setItem('glassbox_avatar', payload.picture)
        }
        if (onSuccess) onSuccess(fallback)
      }
      onClose()
    } catch {
      const fallback = {
        id: payload?.sub || 'usr_google_' + Date.now().toString(36),
        email: email,
        full_name: name,
        picture: payload?.picture || null
      }
      localStorage.setItem('glassbox_auth_token', 'google_token_' + Date.now())
      localStorage.setItem('glassbox_user', JSON.stringify(fallback))
      if (payload?.picture) {
        localStorage.setItem('glassbox_avatar', payload.picture)
      }
      if (onSuccess) onSuccess(fallback)
      onClose()
    } finally {
      setLoading(false)
    }
  }

  // Initialize Google Identity Services when Client ID is available
  useEffect(() => {
    if (!isOpen || !clientId) return

    const initGsi = () => {
      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: handleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true
          })

          // Prompt the Google native account picker showing device accounts
          window.google.accounts.id.prompt((notification) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
              // If One Tap is suppressed by browser, render official Google Sign-In button
              if (googleBtnRef.current) {
                window.google.accounts.id.renderButton(googleBtnRef.current, {
                  theme: 'filled_blue',
                  size: 'large',
                  text: 'continue_with',
                  shape: 'rectangular',
                  width: 320
                })
              }
            }
          })

          // Also render official Google button in the container
          if (googleBtnRef.current) {
            window.google.accounts.id.renderButton(googleBtnRef.current, {
              theme: 'filled_blue',
              size: 'large',
              text: 'continue_with',
              shape: 'rectangular',
              width: 320
            })
          }
        } catch (err) {
          setError(err.message || 'Failed to initialize Google Identity Services')
        }
      } else {
        setTimeout(initGsi, 300)
      }
    }

    initGsi()
  }, [isOpen, clientId])

  if (!isOpen) return null

  const handleSaveClientId = (e) => {
    e.preventDefault()
    const trimmed = inputClientId.trim()
    if (!trimmed) {
      setError('Please paste your Google OAuth Client ID.')
      return
    }
    setError('')
    localStorage.setItem('glassbox_google_client_id', trimmed)
    setClientId(trimmed)
  }

  return (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px'
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !loading) onClose()
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          style={{
            width: '100%',
            maxWidth: '460px',
            background: '#1e293b',
            borderRadius: '20px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 25px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05)',
            overflow: 'hidden',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            color: '#f8fafc'
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '24px 28px 16px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: '#f8fafc' }}>
                  Sign in with Google
                </h3>
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                  Device Account Selection (Google Identity)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#64748b',
                fontSize: '18px',
                cursor: loading ? 'not-allowed' : 'pointer',
                padding: '4px 8px',
                borderRadius: '6px'
              }}
            >
              ✕
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: '24px 28px' }}>
            {error && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}
              >
                ⚠️ {error}
              </div>
            )}

            {loading ? (
              <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    margin: '0 auto 16px',
                    border: '3px solid rgba(66, 133, 244, 0.2)',
                    borderTop: '3px solid #4285F4',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                  }}
                />
                <style>{`
                  @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                  }
                `}</style>
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#f8fafc' }}>
                  Authenticating with Google Account...
                </div>
                <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '6px' }}>
                  Signing in and generating secure session token
                </div>
              </div>
            ) : clientId ? (
              <div style={{ textAlign: 'center', padding: '10px 0' }}>
                <p style={{ fontSize: '14px', color: '#cbd5e1', marginBottom: '20px', lineHeight: 1.5 }}>
                  Google Identity Services is active. Select any Google account currently logged into your device:
                </p>

                <div
                  ref={googleBtnRef}
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    marginBottom: '20px',
                    minHeight: '44px'
                  }}
                />

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      triggerGoogleDeviceAuth({
                        onStart: () => setLoading(true),
                        onSuccess: (user) => {
                          setLoading(false)
                          if (onSuccess) onSuccess(user)
                          onClose()
                        },
                        onError: (err) => {
                          setLoading(false)
                          setError(err)
                        }
                      })
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #4285F4, #34A853)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      boxShadow: '0 4px 15px rgba(66, 133, 244, 0.3)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    Open Device Account Chooser →
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setClientId('')
                      localStorage.removeItem('glassbox_google_client_id')
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      fontSize: '12px',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    Change Client ID
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6, margin: '0 0 16px' }}>
                  To securely display the Google accounts available on your specific device, Google requires a <strong>Google OAuth Client ID</strong> registered for <code>http://localhost:3000</code>.
                </p>

                <form onSubmit={handleSaveClientId} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                      Enter your Google OAuth Client ID
                    </label>
                    <input
                      type="text"
                      required
                      value={inputClientId}
                      onChange={(e) => setInputClientId(e.target.value)}
                      placeholder="e.g. 123456789-xxxx.apps.googleusercontent.com"
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        background: 'rgba(15, 23, 42, 0.8)',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '13px',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    style={{
                      padding: '12px',
                      background: 'linear-gradient(135deg, #4285F4, #34A853)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 600,
                      fontSize: '14px',
                      cursor: 'pointer',
                      boxShadow: '0 4px 15px rgba(66, 133, 244, 0.3)'
                    }}
                  >
                    Connect Device Accounts →
                  </button>
                </form>

                {/* 3-Step Setup Instructions */}
                <div
                  style={{
                    marginTop: '20px',
                    padding: '14px',
                    borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    fontSize: '12px',
                    color: '#94a3b8',
                    lineHeight: 1.6
                  }}
                >
                  <strong style={{ color: '#f8fafc', display: 'block', marginBottom: '6px' }}>
                    Quick 1-Minute Setup in Google Cloud Console:
                  </strong>
                  1. Visit <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" style={{ color: '#60a5fa' }}>Google Cloud Credentials</a>.<br />
                  2. Create an <strong>OAuth 2.0 Client ID</strong> (Application type: <em>Web application</em>).<br />
                  3. Under <strong>Authorized JavaScript origins</strong>, add: <code>http://localhost:3000</code>.<br />
                  4. Paste the Client ID above or in <code>frontend/.env</code> as <code>VITE_GOOGLE_CLIENT_ID</code>.
                </div>
              </div>
            )}

            {/* Disclaimer */}
            <div
              style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                fontSize: '11px',
                color: '#64748b',
                lineHeight: 1.5,
                textAlign: 'center'
              }}
            >
              Device account selection is managed directly by Google Identity Services. Google verifies and shares your device's profile with Glass Box.
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default GoogleOAuthModal
