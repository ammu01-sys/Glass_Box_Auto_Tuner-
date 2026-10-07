import React, { useState, useRef } from 'react'
import { uploadDataset, preprocessDataset, getEDA } from '../api/client'

function UploadPanel({
  datasetId,
  setDatasetId,
  sessionId,
  setSessionId,
  filename,
  setFilename,
  rows,
  setRows,
  columns,
  setColumns,
  taskType,
  setTaskType,
  targetCol,
  setTargetCol,
  setEdaData,
  setPreprocessLog,
  onComplete
}) {
  const [uploadState, setUploadState] = useState(
    datasetId ? (taskType ? 'done' : 'uploaded') : 'idle'
  )
  const [errorMessage, setErrorMessage] = useState('')
  const [missingValues, setMissingValues] = useState({})
  const [preprocessingLog, setPreprocessingLog] = useState([])
  const [cleanedShape, setCleanedShape] = useState(null)
  const [logExpanded, setLogExpanded] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const fileInputRef = useRef(null)

  const handleFile = async (file) => {
    if (!file) return

    const lowerName = file.name.toLowerCase()
    if (!lowerName.endsWith('.csv') && !lowerName.endsWith('.xlsx')) {
      setUploadState('error')
      setErrorMessage('Only .csv and .xlsx files accepted')
      return
    }

    setUploadState('uploading')
    setFilename(file.name)
    setErrorMessage('')

    const result = await uploadDataset(file)
    if (!result || result.status === 'error') {
      setUploadState('error')
      setErrorMessage(result?.message || 'Failed to upload dataset')
      return
    }

    setDatasetId(result.dataset_id)
    setSessionId(result.session_id)
    setFilename(result.filename)
    setRows(result.rows)
    setColumns(result.columns)
    setMissingValues(result.missing_summary || {})

    if (result.columns && result.columns.length > 0) {
      setTargetCol(result.columns[result.columns.length - 1])
    }

    setUploadState('uploaded')
  }

  const handlePreprocess = async () => {
    if (!datasetId || !targetCol) return

    setUploadState('preprocessing')
    setErrorMessage('')

    const result = await preprocessDataset(datasetId, targetCol)
    if (!result || result.status === 'error') {
      setUploadState('error')
      setErrorMessage(result?.message || 'Preprocessing failed')
      return
    }

    const detectedTask = result.task_type
    setTaskType(detectedTask)

    const log = result.log || []
    setPreprocessLog(log)
    setPreprocessingLog(log)

    if (result.cleaned_shape) {
      setCleanedShape({
        rows: result.cleaned_shape[0],
        cols: result.cleaned_shape[1]
      })
    }

    // Call EDA engine
    const edaResult = await getEDA(datasetId, targetCol)
    if (edaResult && edaResult.status !== 'error') {
      setEdaData(edaResult.eda || edaResult)
    }

    setUploadState('done')

    if (onComplete) {
      onComplete()
    }
  }

  const cleanedRows = cleanedShape ? cleanedShape.rows : rows
  const cleanedCols = cleanedShape ? cleanedShape.cols : columns ? columns.length : 0

  return (
    <div
      style={{
        maxWidth: '680px',
        margin: '0 auto',
        padding: '40px 24px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#f8fafc',
        boxSizing: 'border-box'
      }}
    >
      <style>
        {`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          .browse-btn:hover {
            border-color: #3b82f6 !important;
            color: #60a5fa !important;
            background: rgba(59,130,246,0.05) !important;
          }
          .preprocess-btn:hover {
            transform: translateY(-1px);
            box-shadow: 0 6px 25px rgba(59,130,246,0.4) !important;
          }
        `}
      </style>

      {/* PAGE TITLE section (above card) */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 700,
            color: '#f8fafc',
            marginBottom: '8px'
          }}
        >
          Upload Your Dataset
        </h1>
        <p
          style={{
            fontSize: '15px',
            color: '#64748b',
            lineHeight: 1.6,
            maxWidth: '480px',
            margin: '0 auto'
          }}
        >
          Start by uploading a CSV or Excel file. Glass Box will automatically clean, analyze, and model your data.
        </p>
      </div>

      {/* MAIN CARD */}
      <div
        style={{
          background: '#1e293b',
          borderRadius: '20px',
          border: '1px solid #334155',
          overflow: 'hidden',
          boxShadow: '0 25px 50px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.02)'
        }}
      >
        {/* SECTION A — shown when uploadState === 'idle' or 'error' */}
        {(uploadState === 'idle' || uploadState === 'error') && (
          <div style={{ padding: '32px' }}>
            {uploadState === 'error' && errorMessage && (
              <div
                style={{
                  marginBottom: '16px',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <span style={{ color: '#ef4444', fontSize: '16px' }}>⚠</span>
                <span style={{ color: '#fca5a5', fontSize: '14px' }}>{errorMessage}</span>
              </div>
            )}

            <div
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFile(e.dataTransfer.files[0])
                }
              }}
              style={{
                padding: '64px 48px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                borderRadius: '16px',
                ...(dragOver
                  ? {
                      background: 'rgba(59,130,246,0.05)',
                      border: '2px solid #3b82f6',
                      boxShadow: 'inset 0 0 30px rgba(59,130,246,0.05)'
                    }
                  : {
                      backgroundImage: `repeating-linear-gradient(0deg, #334155, #334155 8px, transparent 8px, transparent 16px),
                                        repeating-linear-gradient(90deg, #334155, #334155 8px, transparent 8px, transparent 16px),
                                        repeating-linear-gradient(180deg, #334155, #334155 8px, transparent 8px, transparent 16px),
                                        repeating-linear-gradient(270deg, #334155, #334155 8px, transparent 8px, transparent 16px)`,
                      backgroundSize: '1px 100%, 100% 1px, 1px 100%, 100% 1px',
                      backgroundPosition: '0 0, 0 0, 100% 0, 0 100%',
                      backgroundRepeat: 'no-repeat'
                    })
              }}
            >
              <div
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '20px',
                  background:
                    'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(99,102,241,0.15))',
                  border: '1px solid rgba(59,130,246,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 24px',
                  fontSize: '32px',
                  color: '#60a5fa'
                }}
              >
                ⬆
              </div>

              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 600,
                  color: '#f8fafc',
                  marginBottom: '8px'
                }}
              >
                Drop your dataset here
              </div>

              <div style={{ fontSize: '14px', color: '#64748b' }}>
                Supports CSV and Excel files up to 50MB
              </div>

              <div
                style={{
                  margin: '24px auto',
                  width: '48px',
                  height: '1px',
                  background: '#334155'
                }}
              />

              <div
                className="browse-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 24px',
                  borderRadius: '8px',
                  border: '1px solid #334155',
                  background: 'rgba(255,255,255,0.03)',
                  color: '#94a3b8',
                  fontSize: '14px',
                  transition: 'all 0.2s'
                }}
              >
                📂 Browse Files
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx"
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFile(e.target.files[0])
                  }
                }}
              />
            </div>
          </div>
        )}

        {/* UPLOADING STATE */}
        {uploadState === 'uploading' && (
          <div style={{ padding: '64px 48px', textAlign: 'center' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                border: '3px solid #1e293b',
                borderTop: '3px solid #3b82f6',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 20px'
              }}
            />
            <div
              style={{
                fontSize: '16px',
                color: '#f8fafc',
                fontWeight: 500,
                marginBottom: '6px'
              }}
            >
              Uploading {filename}
            </div>
            <div style={{ fontSize: '13px', color: '#64748b' }}>
              Please wait...
            </div>
          </div>
        )}

        {/* SECTION B — shown when uploadState === 'uploaded' */}
        {uploadState === 'uploaded' && (
          <div>
            {/* Top strip */}
            <div
              style={{
                padding: '20px 32px',
                background: 'rgba(16,185,129,0.06)',
                borderBottom: '1px solid rgba(16,185,129,0.15)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(16,185,129,0.15)',
                  border: '1px solid rgba(16,185,129,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981',
                  fontSize: '16px'
                }}
              >
                ✓
              </div>
              <div>
                <div style={{ fontSize: '15px', color: '#f8fafc', fontWeight: 600 }}>
                  {filename}
                </div>
                <div style={{ fontSize: '12px', color: '#10b981' }}>
                  Uploaded successfully
                </div>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '28px 32px' }}>
              {/* Stats row (3 equal columns) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '16px',
                  marginBottom: '24px'
                }}
              >
                <div
                  style={{
                    background: '#0f172a',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    padding: '16px',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '28px', fontWeight: 700, color: '#3b82f6' }}>
                    {rows}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginTop: '4px'
                    }}
                  >
                    ROWS
                  </div>
                </div>

                <div
                  style={{
                    background: '#0f172a',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    padding: '16px',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '28px', fontWeight: 700, color: '#8b5cf6' }}>
                    {columns ? columns.length : 0}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginTop: '4px'
                    }}
                  >
                    COLUMNS
                  </div>
                </div>

                <div
                  style={{
                    background: '#0f172a',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    padding: '16px',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '24px', fontWeight: 700, color: '#f59e0b' }}>
                    {taskType ? (taskType.charAt(0).toUpperCase() + taskType.slice(1)) : 'Auto'}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginTop: '4px'
                    }}
                  >
                    AUTO-DETECT
                  </div>
                </div>
              </div>

              {/* Missing values section */}
              {missingValues && Object.keys(missingValues).length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '10px'
                    }}
                  >
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: '#f59e0b'
                      }}
                    />
                    <span
                      style={{
                        fontSize: '13px',
                        color: '#f59e0b',
                        fontWeight: 500
                      }}
                    >
                      Missing Values Detected
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {Object.entries(missingValues).map(([col, count]) => (
                      <span
                        key={col}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '20px',
                          background: 'rgba(245,158,11,0.08)',
                          border: '1px solid rgba(245,158,11,0.2)',
                          fontSize: '12px',
                          color: '#fbbf24'
                        }}
                      >
                        {col}: {count} missing
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Target column selector */}
              <div style={{ marginBottom: '24px' }}>
                <label
                  style={{
                    fontSize: '13px',
                    color: '#94a3b8',
                    fontWeight: 500,
                    marginBottom: '8px',
                    display: 'block'
                  }}
                >
                  Select Target Column to Predict
                </label>
                <select
                  value={targetCol || ''}
                  onChange={(e) => setTargetCol(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '14px',
                    appearance: 'none',
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 8L1 3h10z'/%3E%3C/svg%3E\")",
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 12px center',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                >
                  {columns &&
                    columns.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                </select>
              </div>

              {/* Run preprocessing button */}
              <button
                className="preprocess-btn"
                onClick={handlePreprocess}
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                  color: 'white',
                  fontSize: '15px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  letterSpacing: '0.3px',
                  boxShadow: '0 4px 20px rgba(59,130,246,0.3)',
                  transition: 'all 0.2s'
                }}
              >
                Run Preprocessing & Analysis →
              </button>
            </div>
          </div>
        )}

        {/* PREPROCESSING STATE */}
        {uploadState === 'preprocessing' && (
          <div style={{ padding: '64px 48px', textAlign: 'center' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                border: '3px solid #1e293b',
                borderTop: '3px solid #3b82f6',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 20px'
              }}
            />
            <div
              style={{
                fontSize: '16px',
                color: '#f8fafc',
                fontWeight: 500,
                marginBottom: '6px'
              }}
            >
              Preprocessing {filename}
            </div>
            <div style={{ fontSize: '13px', color: '#64748b' }}>
              Cleaning data, encoding features, running EDA analysis...
            </div>
          </div>
        )}

        {/* SECTION D — shown when uploadState === 'done' */}
        {uploadState === 'done' && (
          <div>
            {/* Top strip */}
            <div
              style={{
                padding: '20px 32px',
                background: 'rgba(59,130,246,0.06)',
                borderBottom: '1px solid rgba(59,130,246,0.15)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(59,130,246,0.15)',
                  border: '1px solid rgba(59,130,246,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#60a5fa',
                  fontSize: '16px'
                }}
              >
                ✓
              </div>
              <div>
                <div style={{ fontSize: '15px', color: '#f8fafc', fontWeight: 600 }}>
                  ✓ Ready for Analysis
                </div>
                <div style={{ fontSize: '12px', color: '#60a5fa' }}>
                  {taskType ? (taskType.charAt(0).toUpperCase() + taskType.slice(1)) : 'Classification'} task detected
                </div>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '28px 32px' }}>
              {/* Preprocessing log card */}
              <div
                style={{
                  background: '#0f172a',
                  borderRadius: '12px',
                  border: '1px solid #334155',
                  overflow: 'hidden',
                  marginBottom: '20px'
                }}
              >
                <div
                  onClick={() => setLogExpanded(!logExpanded)}
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📋</span>
                    <span style={{ fontSize: '14px', color: '#94a3b8' }}>
                      Preprocessing Steps
                    </span>
                    <span
                      style={{
                        background: 'rgba(59,130,246,0.1)',
                        color: '#60a5fa',
                        borderRadius: '20px',
                        padding: '2px 8px',
                        fontSize: '11px',
                        fontWeight: 600
                      }}
                    >
                      {preprocessingLog.length} steps
                    </span>
                  </div>
                  <div style={{ color: '#64748b', fontSize: '14px' }}>
                    {logExpanded ? '▾' : '▸'}
                  </div>
                </div>

                {logExpanded && (
                  <div style={{ borderTop: '1px solid #334155', padding: '16px' }}>
                    {preprocessingLog.map((step, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          padding: '6px 0'
                        }}
                      >
                        <div
                          style={{
                            minWidth: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            background: 'rgba(59,130,246,0.1)',
                            color: '#60a5fa',
                            fontSize: '11px',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {idx + 1}
                        </div>
                        <div
                          style={{
                            fontSize: '13px',
                            color: '#94a3b8',
                            lineHeight: 1.4
                          }}
                        >
                          {step}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cleaned shape info */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    background: '#0f172a',
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    fontSize: '13px',
                    color: '#94a3b8'
                  }}
                >
                  <span>Rows:</span>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>
                    {cleanedRows}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    background: '#0f172a',
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    fontSize: '13px',
                    color: '#94a3b8'
                  }}
                >
                  <span>Columns:</span>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>
                    {cleanedCols}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    background: 'rgba(139,92,246,0.1)',
                    borderRadius: '8px',
                    border: '1px solid rgba(139,92,246,0.2)',
                    fontSize: '13px',
                    color: '#a78bfa'
                  }}
                >
                  <span>Task:</span>
                  <span style={{ fontWeight: 600 }}>
                    {taskType
                      ? taskType.charAt(0).toUpperCase() + taskType.slice(1)
                      : 'Classification'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default UploadPanel
