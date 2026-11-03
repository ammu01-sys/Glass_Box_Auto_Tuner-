// Project & Session History modal allowing users to inspect, resume, or delete saved experiments from the SQLite database.
import React, { useState, useEffect } from 'react'
import { getSessionHistory, deleteSessionHistoryItem, clearAllSessionHistory } from '../api/client'
import GlassBoxLogo from './GlassBoxLogo'

function ProjectHistoryModal({ isOpen, onClose, onSelectDataset, onDeleteDataset, onClearAllDatasets }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [confirmClearAll, setConfirmClearAll] = useState(false)
  const [clearingAll, setClearingAll] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (isOpen) {
      loadHistory()
      setConfirmDeleteId(null)
      setConfirmClearAll(false)
      setSuccessMsg(null)
      setSearchQuery('')
    }
  }, [isOpen])

  const loadHistory = async () => {
    setLoading(true)
    setError(null)
    const res = await getSessionHistory()
    if (res && res.status === 'ok') {
      setHistory(res.history || [])
    } else {
      setError(res?.message || 'Failed to load project history from database')
    }
    setLoading(false)
  }

  const handleDeleteItem = async (datasetId, filename) => {
    setDeletingId(datasetId)
    setError(null)
    try {
      const res = await deleteSessionHistoryItem(datasetId)
      if (res && res.status === 'ok') {
        setHistory((prev) => prev.filter((item) => item.dataset_id !== datasetId))
        setSuccessMsg(`Deleted "${filename || 'dataset'}" from database ✓`)
        setTimeout(() => setSuccessMsg(null), 3500)
        window.dispatchEvent(new CustomEvent('glassbox_data_changed'))
        if (onDeleteDataset) onDeleteDataset(datasetId)
      } else {
        setError(res?.message || 'Failed to delete dataset from database')
      }
    } catch (err) {
      setError(err.message || 'Error occurred while deleting dataset')
    } finally {
      setDeletingId(null)
      setConfirmDeleteId(null)
    }
  }

  const handleClearAll = async () => {
    setClearingAll(true)
    setError(null)
    try {
      const res = await clearAllSessionHistory()
      if (res && res.status === 'ok') {
        setHistory([])
        setSuccessMsg('All session history deleted from database ✓')
        setTimeout(() => setSuccessMsg(null), 3500)
        setConfirmClearAll(false)
        window.dispatchEvent(new CustomEvent('glassbox_data_changed'))
        if (onClearAllDatasets) onClearAllDatasets()
      } else {
        setError(res?.message || 'Failed to clear history from database')
      }
    } catch (err) {
      setError(err.message || 'Error occurred while clearing history')
    } finally {
      setClearingAll(false)
    }
  }

  if (!isOpen) return null

  const filteredHistory = history.filter((item) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      item.filename?.toLowerCase().includes(q) ||
      item.task_type?.toLowerCase().includes(q) ||
      item.best_model?.toLowerCase().includes(q)
    )
  })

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
          maxWidth: '720px',
          maxHeight: '88vh',
          background: 'rgba(30, 41, 59, 0.98)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          borderRadius: '20px',
          padding: '28px 32px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.7), 0 0 35px rgba(56, 189, 248, 0.15)',
          color: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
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

        {/* Title Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
          <GlassBoxLogo size={36} showGlow={true} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: '#ffffff' }}>
                Project & Session History
              </h2>
              {history.length > 0 && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '10px',
                    background: 'rgba(56, 189, 248, 0.15)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.3)'
                  }}
                >
                  {history.length} {history.length === 1 ? 'saved session' : 'saved sessions'}
                </span>
              )}
            </div>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: '3px 0 0' }}>
              All cached SQLite datasets and trained model experiments. Resume or delete anytime.
            </p>
          </div>
        </div>

        {/* Notifications & Status */}
        {successMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '13px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>✓</span> {successMsg}
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '13px',
              marginBottom: '14px'
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Confirm Clear All Banner */}
        {confirmClearAll && (
          <div
            style={{
              padding: '14px 18px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '13px', color: '#fca5a5' }}>
                Permanently delete all session history?
              </div>
              <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '2px' }}>
                This will delete all saved datasets, models, and experiments from the SQLite database.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                disabled={clearingAll}
                onClick={handleClearAll}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  background: '#ef4444',
                  color: 'white',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: clearingAll ? 'wait' : 'pointer'
                }}
              >
                {clearingAll ? 'Deleting from DB...' : 'Yes, Delete All'}
              </button>
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => setConfirmClearAll(false)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#cbd5e1',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Toolbar: Search & Clear All */}
        {history.length > 0 && !confirmClearAll && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '16px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by filename, task, or model..."
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 32px',
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(51, 65, 85, 0.8)',
                  borderRadius: '8px',
                  color: '#f8fafc',
                  fontSize: '12px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: '12px',
                  color: '#64748b'
                }}
              >
                🔍
              </span>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background-color 0.2s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)')}
            >
              <span>🗑</span>
              <span>Clear All History</span>
            </button>
          </div>
        )}

        {/* List Content */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px', minHeight: '220px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
              <div style={{ fontSize: '24px', marginBottom: '10px' }}>⏳</div>
              Loading saved projects from SQLite database...
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748b' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>📂</div>
              <p style={{ fontSize: '15px', fontWeight: 600, color: '#94a3b8', margin: '0 0 6px' }}>
                No Saved Projects in History
              </p>
              <p style={{ fontSize: '13px', margin: 0 }}>
                Upload a dataset or launch the Titanic Demo to start a new experiment.
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
              <p style={{ fontSize: '14px', color: '#94a3b8' }}>No experiments matched "{searchQuery}"</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  background: 'transparent',
                  border: '1px solid #3b82f6',
                  color: '#3b82f6',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredHistory.map((item) => {
                const isConfirming = confirmDeleteId === item.dataset_id
                const isDeleting = deletingId === item.dataset_id

                return (
                  <div
                    key={item.dataset_id}
                    style={{
                      padding: '16px 20px',
                      borderRadius: '14px',
                      background: isConfirming
                        ? 'rgba(239, 68, 68, 0.08)'
                        : 'rgba(15, 23, 42, 0.65)',
                      border: isConfirming
                        ? '1px solid rgba(239, 68, 68, 0.4)'
                        : '1px solid rgba(51, 65, 85, 0.8)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '16px' }}>📄</span>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: '15px',
                            color: '#ffffff',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {item.filename}
                        </span>
                        {item.task_type && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              background:
                                item.task_type === 'classification'
                                  ? 'rgba(56, 189, 248, 0.15)'
                                  : 'rgba(167, 139, 250, 0.15)',
                              color: item.task_type === 'classification' ? '#38bdf8' : '#a78bfa',
                              border: `1px solid ${
                                item.task_type === 'classification'
                                  ? 'rgba(56, 189, 248, 0.3)'
                                  : 'rgba(167, 139, 250, 0.3)'
                              }`
                            }}
                          >
                            {item.task_type}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '14px', fontSize: '12px', color: '#94a3b8', flexWrap: 'wrap' }}>
                        <span>
                          <strong style={{ color: '#cbd5e1' }}>{item.row_count || 0}</strong> rows
                        </span>
                        <span>•</span>
                        <span>
                          <strong style={{ color: '#cbd5e1' }}>{item.column_count || 0}</strong> cols
                        </span>
                        {item.models_trained > 0 && (
                          <>
                            <span>•</span>
                            <span>
                              <strong style={{ color: '#34d399' }}>{item.models_trained}</strong> models trained
                            </span>
                          </>
                        )}
                        {item.best_model && (
                          <>
                            <span>•</span>
                            <span style={{ color: '#fbbf24' }}>
                              Best: <strong>{item.best_model}</strong> ({item.best_score})
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons: Resume or Delete */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      {isConfirming ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteItem(item.dataset_id, item.filename)}
                            style={{
                              padding: '7px 12px',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#ef4444',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: isDeleting ? 'wait' : 'pointer'
                            }}
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            style={{
                              padding: '7px 10px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              background: 'transparent',
                              color: '#cbd5e1',
                              fontSize: '12px',
                              cursor: 'pointer'
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          {/* Resume Button */}
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDataset(item.dataset_id)
                              onClose()
                            }}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '8px',
                              border: 'none',
                              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                              color: '#ffffff',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)',
                              transition: 'transform 0.15s ease'
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.02)')}
                            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                          >
                            Resume →
                          </button>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.dataset_id)}
                            title="Delete this project from SQLite database"
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              background: 'rgba(239, 68, 68, 0.08)',
                              color: '#f87171',
                              fontSize: '13px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'
                              e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)'
                              e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)'
                            }}
                          >
                            🗑
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProjectHistoryModal
