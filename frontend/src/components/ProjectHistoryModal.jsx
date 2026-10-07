import React, { useState, useEffect } from 'react'
import { getSessionHistory } from '../api/client'
import GlassBoxLogo from './GlassBoxLogo'

function ProjectHistoryModal({ isOpen, onClose, onSelectDataset }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen) {
      loadHistory()
    }
  }, [isOpen])

  const loadHistory = async () => {
    setLoading(true)
    setError(null)
    const res = await getSessionHistory()
    if (res && res.status === 'ok') {
      setHistory(res.history || [])
    } else {
      setError(res?.message || 'Failed to load project history')
    }
    setLoading(false)
  }

  if (!isOpen) return null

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
          maxWidth: '680px',
          maxHeight: '85vh',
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

        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <GlassBoxLogo size={36} showGlow={true} />
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: '#ffffff' }}>
              Project & Session History
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: '2px 0 0' }}>
              All cached SQLite datasets and trained model experiments. Resume anytime.
            </p>
          </div>
        </div>

        {/* List Content */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px', minHeight: '220px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
              <div style={{ fontSize: '24px', marginBottom: '10px' }}>⏳</div>
              Loading saved projects from database...
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#f87171' }}>
              ⚠️ {error}
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748b' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>📂</div>
              <p style={{ fontSize: '15px', fontWeight: 600, color: '#94a3b8', margin: '0 0 6px' }}>
                No Saved Projects Yet
              </p>
              <p style={{ fontSize: '13px', margin: 0 }}>
                Upload a dataset or launch the Titanic Demo to start your first session.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {history.map((item) => (
                <div
                  key={item.dataset_id}
                  style={{
                    padding: '16px 20px',
                    borderRadius: '14px',
                    background: 'rgba(15, 23, 42, 0.65)',
                    border: '1px solid rgba(51, 65, 85, 0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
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

                    <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#94a3b8' }}>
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

                  <button
                    onClick={() => {
                      onSelectDataset(item.dataset_id)
                      onClose()
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                      boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)'
                    }}
                  >
                    Resume →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProjectHistoryModal
