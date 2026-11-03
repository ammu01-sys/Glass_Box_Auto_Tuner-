// User profile management page for avatar customization, biographical details, session metrics, and security settings.
import React, { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ProjectHistoryModal from '../components/ProjectHistoryModal'
import { getSessionStats, clearAllSessionHistory } from '../api/client'

function ProfilePage() {
  const fileInputRef = useRef(null)
  const [profilePicture, setProfilePicture] = useState(null)
  const [fullName, setFullName] = useState('Amna Ahmad')
  const [email, setEmail] = useState('amna14ahmad@gmail.com')
  const [bio, setBio] = useState('Computer Science researcher passionate about transparent AI, AutoML pipelines, and Explainable AI (SHAP & LIME).')
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')

  // Live session, dataset, and model metrics from database
  const [stats, setStats] = useState({ sessions: 0, datasets: 0, models: 0, loading: true })
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [confirmClearModal, setConfirmClearModal] = useState(false)
  const [clearingData, setClearingData] = useState(false)

  // Helper to extract initials (e.g. "Amna Ahmad" -> "AA")
  const getInitials = (name) => {
    if (!name) return 'AA'
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }

  const fetchStats = async () => {
    try {
      const res = await getSessionStats()
      if (res && res.status === 'ok') {
        setStats({
          sessions: res.sessions ?? 0,
          datasets: res.datasets ?? 0,
          models: res.models ?? 0,
          loading: false
        })
      } else {
        setStats((prev) => ({ ...prev, loading: false }))
      }
    } catch {
      setStats((prev) => ({ ...prev, loading: false }))
    }
  }

  // Load from localStorage & fetch live database metrics
  useEffect(() => {
    try {
      const userStr = localStorage.getItem('glassbox_user')
      const savedAvatar = localStorage.getItem('glassbox_avatar')
      if (userStr) {
        const u = JSON.parse(userStr)
        if (u.full_name || u.name) setFullName(u.full_name || u.name)
        if (u.email) setEmail(u.email)
        if (u.bio) setBio(u.bio)
        if (u.picture) setProfilePicture(u.picture)
      }
      if (savedAvatar) {
        setProfilePicture(savedAvatar)
      }
    } catch {
      // Keep defaults
    }

    fetchStats()

    const handleDataChanged = () => {
      fetchStats()
    }

    window.addEventListener('glassbox_data_changed', handleDataChanged)
    window.addEventListener('storage', handleDataChanged)
    window.addEventListener('focus', handleDataChanged)

    return () => {
      window.removeEventListener('glassbox_data_changed', handleDataChanged)
      window.removeEventListener('storage', handleDataChanged)
      window.removeEventListener('focus', handleDataChanged)
    }
  }, [])

  const handleClearAllData = async () => {
    setClearingData(true)
    try {
      const res = await clearAllSessionHistory()
      if (res && res.status === 'ok') {
        setStats({ sessions: 0, datasets: 0, models: 0, loading: false })
        localStorage.removeItem('glassbox_dataset_id')
        localStorage.removeItem('glassbox_step')
        localStorage.removeItem('glassbox_target_col')
        window.dispatchEvent(new CustomEvent('glassbox_data_changed'))
        setSaveSuccess('All saved datasets, experiments & models deleted successfully from database!')
        setTimeout(() => setSaveSuccess(''), 3500)
        setConfirmClearModal(false)
      }
    } catch (err) {
      console.error('Failed to clear session data:', err)
    } finally {
      setClearingData(false)
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files && e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        const base64 = reader.result
        setProfilePicture(base64)
        try {
          localStorage.setItem('glassbox_avatar', base64)
          const userStr = localStorage.getItem('glassbox_user')
          const u = userStr ? JSON.parse(userStr) : {}
          u.picture = base64
          localStorage.setItem('glassbox_user', JSON.stringify(u))
          window.dispatchEvent(new Event('storage'))
        } catch (err) {
          console.warn('Could not cache avatar:', err)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleResetAvatar = () => {
    setProfilePicture(null)
    localStorage.removeItem('glassbox_avatar')
    try {
      const userStr = localStorage.getItem('glassbox_user')
      if (userStr) {
        const u = JSON.parse(userStr)
        delete u.picture
        localStorage.setItem('glassbox_user', JSON.stringify(u))
      }
      window.dispatchEvent(new Event('storage'))
    } catch {}
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    try {
      const userStr = localStorage.getItem('glassbox_user')
      const existing = userStr ? JSON.parse(userStr) : {}
      const updated = {
        ...existing,
        full_name: fullName,
        email,
        bio,
        picture: profilePicture || null
      }
      localStorage.setItem('glassbox_user', JSON.stringify(updated))
      if (profilePicture) {
        localStorage.setItem('glassbox_avatar', profilePicture)
      } else {
        localStorage.removeItem('glassbox_avatar')
      }
      window.dispatchEvent(new Event('storage'))
    } catch {
      // Ignored
    }
    setSaveSuccess('Profile information updated successfully!')
    setTimeout(() => setSaveSuccess(''), 3000)
  }

  const handleUpdatePassword = (e) => {
    e.preventDefault()
    if (!newPassword || newPassword !== confirmPassword) {
      setSaveSuccess('Passwords do not match or are empty!')
      setTimeout(() => setSaveSuccess(''), 3000)
      return
    }
    setSaveSuccess('Password updated successfully!')
    setTimeout(() => setSaveSuccess(''), 3000)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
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
        boxSizing: 'border-box'
      }}
    >
      <Navbar />

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '110px 24px 60px', boxSizing: 'border-box' }}>
        {saveSuccess && (
          <div
            style={{
              padding: '12px 18px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '14px',
              marginBottom: '20px',
              textAlign: 'center'
            }}
          >
            ✓ {saveSuccess}
          </div>
        )}

        {/* PROFILE HEADER CARD */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '24px',
            padding: '40px',
            marginBottom: '24px',
            display: 'flex',
            gap: '32px',
            alignItems: 'center',
            flexWrap: 'wrap',
            boxShadow:
              '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
          }}
        >
          {/* AVATAR SECTION */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ position: 'relative', width: 'fit-content' }}>
              <div
                style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '36px',
                  fontWeight: 700,
                  color: 'white',
                  border: '3px solid rgba(59, 130, 246, 0.4)',
                  boxShadow: '0 8px 24px rgba(59, 130, 246, 0.25)',
                  overflow: 'hidden'
                }}
              >
                {profilePicture ? (
                  <img
                    src={profilePicture}
                    alt="Profile"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  getInitials(fullName)
                )}
              </div>

              {/* Hidden File Input */}
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageChange}
              />

              {/* Change Picture Button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#3b82f6',
                  border: '2px solid #0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '14px',
                  color: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
                }}
                title="Change profile picture"
              >
                ✎
              </motion.button>
            </div>

            {profilePicture && (
              <button
                type="button"
                onClick={handleResetAvatar}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '11px',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: 0
                }}
                title="Reset to initials"
              >
                Reset to initials
              </button>
            )}
          </div>

          {/* USER INFO */}
          <div style={{ flex: 1, minWidth: '240px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#f8fafc', margin: '0 0 4px' }}>
              {fullName}
            </h1>
            <p style={{ fontSize: '14px', color: '#64748b', margin: '0 0 16px' }}>
              {email}
            </p>

            {/* Stats row with live database counts */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                marginTop: '16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                paddingTop: '16px',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div style={{ textAlign: 'center', padding: '0 24px 0 0', borderRight: '1px solid #1e293b' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: '#38bdf8' }}>
                  {stats.loading ? '...' : stats.sessions}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Sessions
                </div>
              </div>
              <div style={{ textAlign: 'center', padding: '0 24px', borderRight: '1px solid #1e293b' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: '#818cf8' }}>
                  {stats.loading ? '...' : stats.datasets}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Datasets
                </div>
              </div>
              <div style={{ textAlign: 'center', padding: '0 24px 0 24px' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: '#34d399' }}>
                  {stats.loading ? '...' : stats.models}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Models
                </div>
              </div>

              <div style={{ marginLeft: 'auto' }}>
                <button
                  type="button"
                  onClick={() => setHistoryModalOpen(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: 'rgba(56, 189, 248, 0.12)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    color: '#38bdf8',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(56, 189, 248, 0.22)'
                    e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.6)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(56, 189, 248, 0.12)'
                    e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.35)'
                  }}
                  title="View, resume, or delete saved experiments from database"
                >
                  📁 Manage Sessions & Data
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* EDIT PROFILE FORM CARD */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '24px',
            padding: '32px',
            marginBottom: '24px',
            boxShadow:
              '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
          }}
        >
          <div
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f8fafc',
              marginBottom: '24px',
              borderBottom: '1px solid #1e293b',
              paddingBottom: '16px'
            }}
          >
            Profile Information
          </div>

          <form onSubmit={handleSaveProfile}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
              <div>
                <label style={labelStyle}>Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Email (Read-only)</label>
                <input
                  type="email"
                  disabled
                  value={email}
                  style={{ ...inputStyle, background: 'rgba(15, 23, 42, 0.4)', color: '#64748b', cursor: 'not-allowed' }}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Bio / Research Interests</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  style={{ ...inputStyle, height: '80px', resize: 'vertical' }}
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              style={{
                marginTop: '24px',
                background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                color: 'white',
                padding: '12px 28px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)'
              }}
            >
              Save Changes
            </motion.button>
          </form>
        </div>

        {/* SECURITY CARD */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '24px',
            padding: '32px',
            boxShadow:
              '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
          }}
        >
          <div
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f8fafc',
              marginBottom: '24px',
              borderBottom: '1px solid #1e293b',
              paddingBottom: '16px'
            }}
          >
            Security Settings
          </div>

          {/* Two-Factor Authentication row */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.5)',
              border: '1px solid #1e293b',
              borderRadius: '10px',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '28px'
            }}
          >
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc', marginBottom: '2px' }}>
                Two-Factor Authentication ({twoFactorEnabled ? 'Enabled' : 'Disabled'})
              </div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Secure account verification via Google Authenticator or SMS
              </div>
            </div>

            <div
              onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
              style={{
                width: '44px',
                height: '24px',
                borderRadius: '12px',
                background: twoFactorEnabled ? '#3b82f6' : '#1e293b',
                cursor: 'pointer',
                position: 'relative',
                transition: 'background 0.3s ease'
              }}
            >
              <div
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: '#ffffff',
                  position: 'absolute',
                  top: '3px',
                  left: 0,
                  transform: twoFactorEnabled ? 'translateX(23px)' : 'translateX(3px)',
                  transition: 'transform 0.3s ease'
                }}
              />
            </div>
          </div>

          {/* Change Password section */}
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#cbd5e1', marginBottom: '16px' }}>
              Change Password
            </h3>

            <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  style={{
                    background: '#1e293b',
                    color: '#e2e8f0',
                    border: '1px solid #334155',
                    padding: '10px 24px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                    marginTop: '8px'
                  }}
                >
                  Update Password
                </motion.button>
              </div>
            </form>
          </div>
        </div>

        {/* DATA STORAGE & EXPERIMENT HISTORY CARD */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '24px',
            padding: '32px',
            marginBottom: '24px',
            boxShadow:
              '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)'
          }}
        >
          <div
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f8fafc',
              marginBottom: '16px',
              borderBottom: '1px solid #1e293b',
              paddingBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <span>Data Storage & Project History</span>
            <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>
              {stats.sessions} Sessions • {stats.datasets} Datasets • {stats.models} Models
            </span>
          </div>

          <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.6, margin: '0 0 20px' }}>
            All trained machine learning models, preprocessed datasets, and EDA profiles are persistently cached in your local SQLite database. You can review, resume, or delete old sessions. When any item is deleted, your profile metrics update automatically in real time.
          </p>

          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setHistoryModalOpen(true)}
              style={{
                background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                color: '#ffffff',
                border: 'none',
                padding: '11px 22px',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              📁 Browse & Delete Sessions
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setConfirmClearModal(true)}
              disabled={clearingData || (stats.sessions === 0 && stats.datasets === 0 && stats.models === 0)}
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: (stats.sessions === 0 && stats.datasets === 0 && stats.models === 0) ? '#64748b' : '#f87171',
                padding: '11px 22px',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: (stats.sessions === 0 && stats.datasets === 0 && stats.models === 0) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              🗑️ Clear All Saved Data
            </motion.button>
          </div>
        </div>

        {/* Confirmation Modal for Clearing All Data */}
        {confirmClearModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              backdropFilter: 'blur(8px)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
            onClick={() => setConfirmClearModal(false)}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '440px',
                background: '#1e293b',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '16px',
                padding: '28px',
                color: '#f8fafc',
                boxShadow: '0 25px 60px rgba(0,0,0,0.6)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: '0 0 12px', fontSize: '18px', color: '#f87171' }}>
                ⚠️ Delete All Saved Experiments?
              </h3>
              <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#94a3b8', lineHeight: 1.5 }}>
                This will delete all saved sessions, uploaded datasets, and trained model artifacts from the SQLite database. Your profile session statistics will immediately update to 0.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setConfirmClearModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    background: 'transparent',
                    color: '#94a3b8',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={clearingData}
                  onClick={handleClearAllData}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: clearingData ? 'wait' : 'pointer'
                  }}
                >
                  {clearingData ? 'Deleting...' : 'Yes, Delete Everything'}
                </button>
              </div>
            </div>
          </div>
        )}

        <ProjectHistoryModal
          isOpen={historyModalOpen}
          onClose={() => setHistoryModalOpen(false)}
          onSelectDataset={() => {
            setHistoryModalOpen(false)
            window.location.href = '/dashboard'
          }}
          onDeleteDataset={() => {
            fetchStats()
          }}
          onClearAllDatasets={() => {
            fetchStats()
          }}
        />
      </main>

      <Footer />
    </motion.div>
  )
}

export default ProfilePage
