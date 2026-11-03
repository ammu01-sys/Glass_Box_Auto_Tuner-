// Main AutoML Workbench dashboard orchestrating the 6-step machine learning pipeline from upload to export.
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { checkHealth, getSessionState, authGetMe } from './api/client'
import UploadPanel from './components/UploadPanel'
import EDADashboard from './components/EDADashboard'
import Leaderboard from './components/Leaderboard'
import TuningSliders from './components/TuningSliders'
import XAIPanel from './components/XAIPanel'
import ExportButton from './components/ExportButton'
import GlassBoxLogo from './components/GlassBoxLogo'
import LandingPage from './pages/LandingPage'
import AuthModal from './components/AuthModal'
import ProjectHistoryModal from './components/ProjectHistoryModal'

const steps = [
  { id: 0, label: 'Upload', icon: '📁' },
  { id: 1, label: 'EDA', icon: '📊' },
  { id: 2, label: 'Leaderboard', icon: '🏆' },
  { id: 3, label: 'Tuning', icon: '⚙️' },
  { id: 4, label: 'Explainability', icon: '🔍' },
  { id: 5, label: 'Export', icon: '📦' },
]

function App() {
  const navigate = useNavigate()
  const [view, setView] = useState('workbench') // 'landing' or 'workbench'
  const [sessionId, setSessionId] = useState(null)
  const [datasetId, setDatasetId] = useState(null)
  const [filename, setFilename] = useState(null)
  const [rows, setRows] = useState(null)
  const [columns, setColumns] = useState(null)
  const [taskType, setTaskType] = useState(null)
  const [targetCol, setTargetCol] = useState(null)
  const [edaData, setEdaData] = useState(null)
  const [preprocessLog, setPreprocessLog] = useState(null)
  const [leaderboard, setLeaderboard] = useState(null)
  const [bestModel, setBestModel] = useState(null)
  const [tuningResults, setTuningResults] = useState(null)
  const [explainData, setExplainData] = useState(null)
  const [currentStep, setCurrentStep] = useState(0)
  const [apiStatus, setApiStatus] = useState('checking')

  // Auth & History Modals
  const [currentUser, setCurrentUser] = useState(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [restoringSession, setRestoringSession] = useState(false)

  // 1. Initial health & auth check
  useEffect(() => {
    async function initApp() {
      const res = await checkHealth()
      setApiStatus(res && res.status === 'ok' ? 'connected' : 'offline')

      // Check existing auth token and cached user
      const cachedUser = localStorage.getItem('glassbox_user')
      const savedAvatar = localStorage.getItem('glassbox_avatar')
      const token = localStorage.getItem('glassbox_auth_token')

      let activeUser = null
      if (cachedUser) {
        try {
          activeUser = JSON.parse(cachedUser)
        } catch {}
      }

      if (token) {
        const userRes = await authGetMe()
        if (userRes && userRes.status === 'ok') {
          activeUser = { ...userRes.user, ...(activeUser || {}) }
        }
      }

      if (activeUser) {
        if (!activeUser.picture && savedAvatar) {
          activeUser.picture = savedAvatar
        }
        setCurrentUser(activeUser)
      } else {
        const defaultProfile = {
          full_name: 'Amna Ahmad',
          email: 'amna14ahmad@gmail.com',
          picture: savedAvatar || null
        }
        setCurrentUser(defaultProfile)
      }

      // Auto-Restore Session if datasetId was saved in localStorage
      const savedDatasetId = localStorage.getItem('glassbox_dataset_id')
      const savedTarget = localStorage.getItem('glassbox_target_col')
      const savedStep = parseInt(localStorage.getItem('glassbox_step') || '0', 10)

      if (savedDatasetId) {
        setRestoringSession(true)
        const stateRes = await getSessionState(savedDatasetId, savedTarget)
        if (stateRes && stateRes.status === 'ok') {
          setDatasetId(stateRes.dataset_id)
          setSessionId(stateRes.session_id)
          setFilename(stateRes.filename)
          setRows(stateRes.rows)
          setColumns(stateRes.columns || [])
          setTaskType(stateRes.task_type)
          setTargetCol(stateRes.target_column || savedTarget)
          
          if (stateRes.eda_data) {
            setEdaData(stateRes.eda_data)
          }
          if (stateRes.leaderboard && stateRes.leaderboard.length > 0) {
            setLeaderboard(stateRes.leaderboard)
            setBestModel(stateRes.best_model)
          }

          setCurrentStep(savedStep)
          setView('workbench')
        }
        setRestoringSession(false)
      }
    }
    initApp()
  }, [])

  // 2. Sync dataset state to localStorage on changes
  useEffect(() => {
    if (datasetId) {
      localStorage.setItem('glassbox_dataset_id', datasetId)
      localStorage.setItem('glassbox_step', String(currentStep))
      if (targetCol) localStorage.setItem('glassbox_target_col', targetCol)
    }
  }, [datasetId, currentStep, targetCol])

  // Sync user state from storage changes (e.g. from Profile page)
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const userStr = localStorage.getItem('glassbox_user')
        const savedAvatar = localStorage.getItem('glassbox_avatar')
        if (userStr) {
          const u = JSON.parse(userStr)
          if (!u.picture && savedAvatar) u.picture = savedAvatar
          setCurrentUser(u)
        }
      } catch {}
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  // Load a specific dataset from project history or demo launcher
  const handleLoadDataset = async (targetDatasetId) => {
    setRestoringSession(true)
    const stateRes = await getSessionState(targetDatasetId)
    if (stateRes && stateRes.status === 'ok') {
      setDatasetId(stateRes.dataset_id)
      setSessionId(stateRes.session_id)
      setFilename(stateRes.filename)
      setRows(stateRes.rows)
      setColumns(stateRes.columns || [])
      setTaskType(stateRes.task_type)
      setTargetCol(stateRes.target_column)
      
      if (stateRes.eda_data) {
        setEdaData(stateRes.eda_data)
        setCurrentStep(1) // Go to EDA
      } else {
        setCurrentStep(0)
      }

      if (stateRes.leaderboard && stateRes.leaderboard.length > 0) {
        setLeaderboard(stateRes.leaderboard)
        setBestModel(stateRes.best_model)
        setCurrentStep(2) // Jump to Leaderboard if models already trained
      }

      localStorage.setItem('glassbox_dataset_id', targetDatasetId)
      localStorage.setItem('glassbox_step', stateRes.leaderboard ? '2' : '1')
      setView('workbench')
    } else {
      alert('Could not restore session: ' + (stateRes?.message || 'Unknown error'))
    }
    setRestoringSession(false)
  }

  // Handle Demo Dataset loaded from Landing Page
  const handleDemoLoaded = (demoData) => {
    setDatasetId(demoData.dataset_id)
    setSessionId(demoData.session_id)
    setFilename(demoData.filename)
    setRows(demoData.rows)
    setColumns(demoData.columns)
    setCurrentStep(0)
    setView('workbench')
    localStorage.setItem('glassbox_dataset_id', demoData.dataset_id)
    localStorage.setItem('glassbox_step', '0')
  }

  // Reset current project session
  const handleResetSession = () => {
    if (window.confirm('Start a new session? Your previous experiments remain saved in Project History.')) {
      localStorage.removeItem('glassbox_dataset_id')
      localStorage.removeItem('glassbox_step')
      localStorage.removeItem('glassbox_target_col')
      setDatasetId(null)
      setSessionId(null)
      setFilename(null)
      setRows(null)
      setColumns(null)
      setTaskType(null)
      setTargetCol(null)
      setEdaData(null)
      setLeaderboard(null)
      setBestModel(null)
      setTuningResults(null)
      setExplainData(null)
      setCurrentStep(0)
    }
  }

  const handleDeleteDataset = (deletedId) => {
    if (datasetId === deletedId) {
      localStorage.removeItem('glassbox_dataset_id')
      localStorage.removeItem('glassbox_step')
      localStorage.removeItem('glassbox_target_col')
      setDatasetId(null)
      setSessionId(null)
      setFilename(null)
      setRows(null)
      setColumns(null)
      setTaskType(null)
      setTargetCol(null)
      setEdaData(null)
      setLeaderboard(null)
      setBestModel(null)
      setTuningResults(null)
      setExplainData(null)
      setCurrentStep(0)
    }
  }

  const handleClearAllDatasets = () => {
    localStorage.removeItem('glassbox_dataset_id')
    localStorage.removeItem('glassbox_step')
    localStorage.removeItem('glassbox_target_col')
    setDatasetId(null)
    setSessionId(null)
    setFilename(null)
    setRows(null)
    setColumns(null)
    setTaskType(null)
    setTargetCol(null)
    setEdaData(null)
    setLeaderboard(null)
    setBestModel(null)
    setTuningResults(null)
    setExplainData(null)
    setCurrentStep(0)
  }

  const handleLogout = () => {
    localStorage.removeItem('glassbox_auth_token')
    localStorage.removeItem('glassbox_user')
    setCurrentUser(null)
  }

  const isStepUnlocked = (stepId) => {
    switch (stepId) {
      case 0:
        return true
      case 1:
        return Boolean(datasetId && taskType)
      case 2:
        return Boolean(edaData)
      case 3:
        return Boolean(leaderboard)
      case 4:
        return Boolean(tuningResults)
      case 5:
        return Boolean(explainData)
      default:
        return false
    }
  }

  const getContinueTooltip = () => {
    if (currentStep === 0 && !isStepUnlocked(1)) {
      return 'Upload and preprocess a dataset to continue'
    }
    if (currentStep === 1 && !isStepUnlocked(2)) {
      return 'Complete EDA analysis to unlock Leaderboard'
    }
    if (currentStep === 2 && !isStepUnlocked(3)) {
      return 'Train models on the Leaderboard to unlock Tuning'
    }
    if (currentStep === 3 && !isStepUnlocked(4)) {
      return 'Run model tuning to unlock Explainability'
    }
    if (currentStep === 4 && !isStepUnlocked(5)) {
      return 'Generate model explanations to unlock Export'
    }
    if (currentStep === 5) {
      return 'You are on the final export step'
    }
    return ''
  }

  const canContinue = currentStep < steps.length - 1 && isStepUnlocked(currentStep + 1)

  // Step Indicator component
  const renderStepIndicator = () => {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
        {steps.map((step, index) => {
          const unlocked = isStepUnlocked(step.id)
          const isCurrent = currentStep === step.id
          const isCompleted = isStepUnlocked(step.id + 1) || currentStep > step.id

          return (
            <React.Fragment key={step.id}>
              <button
                onClick={() => unlocked && setCurrentStep(step.id)}
                disabled={!unlocked}
                title={step.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: isCurrent
                    ? '1.5px solid #38bdf8'
                    : unlocked
                    ? '1px solid #334155'
                    : '1px solid transparent',
                  background: isCurrent
                    ? 'rgba(56, 189, 248, 0.15)'
                    : isCompleted
                    ? 'rgba(59, 130, 246, 0.1)'
                    : 'transparent',
                  color: isCurrent
                    ? '#38bdf8'
                    : isCompleted
                    ? '#93c5fd'
                    : unlocked
                    ? '#94a3b8'
                    : '#475569',
                  fontSize: '12px',
                  fontWeight: isCurrent ? 700 : 500,
                  cursor: unlocked ? 'pointer' : 'not-allowed',
                  boxShadow: isCurrent ? '0 0 14px rgba(56, 189, 248, 0.3)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <span>{step.icon}</span>
                <span>{step.label}</span>
              </button>

              {index < steps.length - 1 && (
                <div
                  style={{
                    width: '16px',
                    height: '2px',
                    backgroundColor: isCompleted ? '#3b82f6' : '#334155',
                    margin: '0 2px'
                  }}
                />
              )}
            </React.Fragment>
          )
        })}
      </div>
    )
  }

  // Active step component rendering
  const renderActiveStep = () => {
    if (restoringSession) {
      return (
        <div style={{ textAlign: 'center', padding: '100px 20px', color: '#94a3b8' }}>
          <GlassBoxLogo size={56} showGlow={true} />
          <p style={{ marginTop: '20px', fontSize: '16px', color: '#38bdf8', fontWeight: 600 }}>
            Restoring session state from database...
          </p>
        </div>
      )
    }

    switch (currentStep) {
      case 0:
        return (
          <UploadPanel
            datasetId={datasetId}
            setDatasetId={setDatasetId}
            sessionId={sessionId}
            setSessionId={setSessionId}
            filename={filename}
            setFilename={setFilename}
            rows={rows}
            setRows={setRows}
            columns={columns}
            setColumns={setColumns}
            taskType={taskType}
            setTaskType={setTaskType}
            targetCol={targetCol}
            setTargetCol={setTargetCol}
            setEdaData={setEdaData}
            setPreprocessLog={setPreprocessLog}
            onComplete={() => setCurrentStep(1)}
          />
        )
      case 1:
        return (
          <EDADashboard
            datasetId={datasetId}
            targetCol={targetCol}
            edaData={edaData}
            setEdaData={setEdaData}
            taskType={taskType}
            onComplete={() => setCurrentStep(2)}
          />
        )
      case 2:
        return (
          <Leaderboard
            datasetId={datasetId}
            targetCol={targetCol}
            leaderboard={leaderboard}
            setLeaderboard={setLeaderboard}
            bestModel={bestModel}
            setBestModel={setBestModel}
            onComplete={() => setCurrentStep(3)}
          />
        )
      case 3:
        return (
          <TuningSliders
            datasetId={datasetId}
            targetCol={targetCol}
            bestModel={bestModel}
            tuningResults={tuningResults}
            setTuningResults={setTuningResults}
            onComplete={() => setCurrentStep(4)}
          />
        )
      case 4:
        return (
          <XAIPanel
            datasetId={datasetId}
            targetCol={targetCol}
            explainData={explainData}
            setExplainData={setExplainData}
            bestModel={bestModel}
            onComplete={() => setCurrentStep(5)}
          />
        )
      case 5:
        return (
          <ExportButton
            datasetId={datasetId}
            targetCol={targetCol}
            bestModel={bestModel}
            taskType={taskType}
            filename={filename}
          />
        )
      default:
        return null
    }
  }

  // If in landing page view, render LandingPage
  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onLaunchWorkbench={() => setView('workbench')}
          onDemoLoaded={handleDemoLoaded}
          onOpenAuth={() => setAuthModalOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenHistory={() => setHistoryModalOpen(true)}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={(user) => setCurrentUser(user)}
        />
        <ProjectHistoryModal
          isOpen={historyModalOpen}
          onClose={() => setHistoryModalOpen(false)}
          onSelectDataset={handleLoadDataset}
          onDeleteDataset={handleDeleteDataset}
          onClearAllDatasets={handleClearAllDatasets}
        />
      </>
    )
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        boxSizing: 'border-box'
      }}
    >
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(0.95); }
          }
          .back-btn:hover {
            border-color: #64748b !important;
            color: #f8fafc !important;
          }
          .continue-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(59,130,246,0.4) !important;
          }
          .nav-btn:hover {
            background: rgba(51, 65, 85, 0.8) !important;
            color: #ffffff !important;
          }
        `}
      </style>

      {/* HEADER redesign */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '72px',
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(99, 102, 241, 0.2)',
          boxShadow: '0 1px 40px rgba(0,0,0,0.4)',
          padding: '0 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 100,
          boxSizing: 'border-box'
        }}
      >
        {/* Left section: Logo container & Home link */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
            title="Return to Landing Page"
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
          </div>

          <button
            onClick={() => navigate('/')}
            className="nav-btn"
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              background: 'rgba(30, 41, 59, 0.6)',
              border: '1px solid #334155',
              color: '#94a3b8',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.2s ease'
            }}
          >
            🏠 Home
          </button>
        </div>

        {/* Center section: Step indicator */}
        <div>{renderStepIndicator()}</div>

        {/* Right section: Project History, Auth, Reset & API status badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => setHistoryModalOpen(true)}
            className="nav-btn"
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              background: 'rgba(30, 41, 59, 0.6)',
              border: '1px solid #334155',
              color: '#94a3b8',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
            title="Browse past experiments"
          >
            📁 History
          </button>

          {datasetId && (
            <button
              onClick={handleResetSession}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                background: 'transparent',
                border: '1px solid #475569',
                color: '#94a3b8',
                fontSize: '12px',
                cursor: 'pointer'
              }}
              title="Start a new dataset session"
            >
              🔄 New Project
            </button>
          )}

          {currentUser ? (
            <button
              type="button"
              onClick={() => navigate('/profile')}
              title="Open Profile Settings"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 12px 4px 6px',
                borderRadius: '16px',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38bdf8',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                textDecoration: 'none'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(56, 189, 248, 0.22)'
                e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.6)'
                e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(56, 189, 248, 0.12)'
                e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.35)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              {currentUser.picture ? (
                <img
                  src={currentUser.picture}
                  alt={currentUser.full_name || 'Profile'}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <span
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: 700
                  }}
                >
                  {(currentUser.full_name || currentUser.email || 'A').slice(0, 1).toUpperCase()}
                </span>
              )}
              <span>{currentUser.full_name || currentUser.email}</span>
            </button>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'rgba(59, 130, 246, 0.2)',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                color: '#60a5fa',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Sign In
            </button>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '20px',
              border:
                apiStatus === 'connected'
                  ? '1px solid rgba(16,185,129,0.3)'
                  : '1px solid rgba(239,68,68,0.3)',
              backgroundColor:
                apiStatus === 'connected'
                  ? 'rgba(16,185,129,0.08)'
                  : 'rgba(239,68,68,0.08)'
            }}
          >
            <div
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: apiStatus === 'connected' ? '#10b981' : '#ef4444',
                boxShadow:
                  apiStatus === 'connected'
                    ? '0 0 6px #10b981'
                    : '0 0 6px #ef4444',
                animation: 'pulse 2s infinite'
              }}
            />
            <span
              style={{
                fontSize: '11px',
                color: apiStatus === 'connected' ? '#10b981' : '#ef4444',
                fontWeight: 500
              }}
            >
              {apiStatus === 'connected' ? 'Connected' : 'Offline'}
            </span>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main
        style={{
          paddingTop: '96px',
          paddingBottom: '80px',
          minHeight: '100vh',
          backgroundColor: '#0f172a',
          backgroundImage:
            'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            paddingLeft: '24px',
            paddingRight: '24px'
          }}
        >
          {renderActiveStep()}
        </div>
      </main>

      {/* BOTTOM NAV redesign */}
      <footer
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '64px',
          backgroundColor: 'rgba(15,23,42,0.95)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(99,102,241,0.15)',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 100,
          boxSizing: 'border-box'
        }}
      >
        {/* Back button */}
        <button
          className="back-btn"
          onClick={() => currentStep > 0 && setCurrentStep(currentStep - 1)}
          disabled={currentStep === 0}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: '1px solid #334155',
            background: 'transparent',
            color: '#94a3b8',
            fontSize: '14px',
            cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            opacity: currentStep === 0 ? 0.3 : 1,
            transition: 'all 0.2s ease'
          }}
        >
          ← Back
        </button>

        {/* Center text */}
        <div
          style={{
            fontSize: '13px',
            color: '#475569',
            letterSpacing: '0.5px',
            fontWeight: 600
          }}
        >
          STEP {currentStep + 1} OF 6
        </div>

        {/* Continue button */}
        <div title={!canContinue ? getContinueTooltip() : ''}>
          <button
            className="continue-btn"
            onClick={() => canContinue && setCurrentStep(currentStep + 1)}
            disabled={!canContinue}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              border: 'none',
              background: canContinue
                ? 'linear-gradient(135deg, #3b82f6, #6366f1)'
                : '#1e293b',
              color: canContinue ? 'white' : '#475569',
              fontSize: '14px',
              fontWeight: 600,
              cursor: canContinue ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: canContinue
                ? '0 4px 15px rgba(59,130,246,0.3)'
                : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            Continue →
          </button>
        </div>
      </footer>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(user) => setCurrentUser(user)}
      />
      <ProjectHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        onSelectDataset={handleLoadDataset}
        onDeleteDataset={handleDeleteDataset}
        onClearAllDatasets={handleClearAllDatasets}
      />
    </div>
  )
}

export default App
