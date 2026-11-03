// Global navigation bar for public pages with brand identity, animated links, and user authentication menu.
import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import GlassBoxLogo from './GlassBoxLogo'

function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Check login state
  // Check login state and listen for storage updates
  useEffect(() => {
    const updateActiveUser = () => {
      try {
        const userStr = localStorage.getItem('glassbox_user')
        const avatarStr = localStorage.getItem('glassbox_avatar')
        if (userStr) {
          const u = JSON.parse(userStr)
          if (!u.picture && avatarStr) u.picture = avatarStr
          setCurrentUser(u)
        } else {
          setCurrentUser(null)
        }
      } catch {
        setCurrentUser(null)
      }
    }

    updateActiveUser()
    window.addEventListener('storage', updateActiveUser)
    return () => window.removeEventListener('storage', updateActiveUser)
  }, [location.pathname])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = () => {
    localStorage.removeItem('glassbox_auth_token')
    localStorage.removeItem('glassbox_user')
    setCurrentUser(null)
    setDropdownOpen(false)
    navigate('/')
  }

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'About', path: '/about' },
    { label: 'Services', path: '/services' },
    { label: 'FAQ', path: '/faq' },
    { label: 'Support', path: '/support' }
  ]

  const getInitials = (name) => {
    if (!name) return 'GB'
    const parts = name.trim().split(' ')
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        height: '72px',
        background: 'rgba(9, 17, 35, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        padding: '0 48px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 200,
        boxSizing: 'border-box'
      }}
    >
      {/* Left: Logo */}
      <Link
        to="/"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          textDecoration: 'none'
        }}
      >
        <GlassBoxLogo size={38} showGlow={true} />
        <div>
          <div
            style={{
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '3px',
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
      </Link>

      {/* Center: Nav links */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '36px' }}>
        {navLinks.map((item) => {
          const isActive = location.pathname === item.path
          return (
            <NavLinkItem key={item.path} item={item} isActive={isActive} />
          )
        })}
      </nav>

      {/* Right: Auth buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {currentUser ? (
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setDropdownOpen(!dropdownOpen)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                border: '2px solid rgba(59, 130, 246, 0.4)',
                boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)',
                userSelect: 'none',
                overflow: 'hidden'
              }}
            >
              {currentUser.picture ? (
                <img
                  src={currentUser.picture}
                  alt={currentUser.full_name || 'Profile'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                getInitials(currentUser.full_name || currentUser.name || currentUser.email)
              )}
            </motion.div>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    position: 'absolute',
                    top: '46px',
                    right: 0,
                    width: '180px',
                    background: 'rgba(15, 23, 42, 0.95)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
                    padding: '8px',
                    zIndex: 250
                  }}
                >
                  <div
                    onClick={() => {
                      setDropdownOpen(false)
                      navigate('/profile')
                    }}
                    style={{
                      padding: '8px 12px 6px',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                      marginBottom: '6px',
                      cursor: 'pointer',
                      borderRadius: '6px',
                      transition: 'background 0.2s ease'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    title="View Profile Settings"
                  >
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                      {currentUser.full_name || currentUser.name || 'User'}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentUser.email}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setDropdownOpen(false)
                      navigate('/dashboard')
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 12px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#cbd5e1',
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.15)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    📊 Dashboard
                  </button>

                  <button
                    onClick={() => {
                      setDropdownOpen(false)
                      navigate('/profile')
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 12px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#cbd5e1',
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.15)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    👤 Profile
                  </button>

                  <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)', margin: '6px 0' }} />

                  <button
                    onClick={handleSignOut}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 12px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#f87171',
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    🚪 Sign Out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/login"
                style={{
                  border: '1px solid #334155',
                  background: 'transparent',
                  color: '#94a3b8',
                  padding: '8px 20px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 500,
                  textDecoration: 'none',
                  display: 'inline-block',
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
                Log In
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/signup"
                style={{
                  background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                  color: 'white',
                  padding: '8px 20px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-block',
                  boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)'
                }}
              >
                Get Started
              </Link>
            </motion.div>
          </>
        )}
      </div>
    </header>
  )
}

function NavLinkItem({ item, isActive }) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <Link
      to={item.path}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        color: isActive ? '#f8fafc' : '#94a3b8',
        fontSize: '14px',
        fontWeight: isActive ? 600 : 500,
        textDecoration: 'none',
        position: 'relative',
        cursor: 'pointer',
        padding: '6px 0',
        transition: 'color 0.2s ease'
      }}
    >
      <span>{item.label}</span>
      <motion.div
        initial={false}
        animate={{
          width: isActive || isHovered ? '100%' : '0%'
        }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          height: '2px',
          background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
          borderRadius: '1px'
        }}
      />
    </Link>
  )
}

export default Navbar
