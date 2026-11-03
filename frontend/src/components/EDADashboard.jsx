import React, { useState, useEffect } from 'react'
import { getEDA } from '../api/client'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

function EDADashboard({
  datasetId,
  targetCol,
  edaData,
  setEdaData,
  taskType,
  columns,
  onComplete
}) {
  const [loading, setLoading] = useState(!edaData)
  const [error, setError] = useState(null)
  const [selectedColumn, setSelectedColumn] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    async function fetchEDA() {
      if (!edaData && datasetId) {
        setLoading(true)
        setError(null)
        const res = await getEDA(datasetId, targetCol)
        if (res && res.status !== 'error') {
          const data = res.eda || res
          setEdaData(data)
        } else {
          setError(res?.message || 'Failed to load EDA data from backend')
        }
        setLoading(false)
      } else {
        setLoading(false)
      }
    }
    fetchEDA()
  }, [datasetId, targetCol, edaData, setEdaData])

  // Extract properties safely
  const data = edaData?.eda || edaData
  const summary = data?.summary
  const correlation = data?.correlation
  const distributions = data?.distributions
  const targetAnalysis = data?.target_analysis
  const qualityScore = data?.quality_score

  const allColumns = data?.correlation?.columns || columns || Object.keys(distributions || {})

  useEffect(() => {
    if (!selectedColumn && allColumns && allColumns.length > 0) {
      // Default to target column or first numeric column
      setSelectedColumn(targetCol && allColumns.includes(targetCol) ? targetCol : allColumns[0])
    }
  }, [allColumns, selectedColumn, targetCol])

  if (loading) {
    return (
      <div
        style={{
          backgroundColor: '#1e293b',
          borderRadius: '16px',
          padding: '60px 40px',
          border: '1px solid #334155',
          textAlign: 'center',
          color: '#f8fafc'
        }}
      >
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
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
          Generating Exploratory Data Analysis...
        </h3>
        <p style={{ color: '#94a3b8', fontSize: '14px' }}>
          Computing statistical summaries, correlation matrices, and distribution profiles.
        </p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div
        style={{
          backgroundColor: '#1e293b',
          borderRadius: '16px',
          padding: '40px',
          border: '1px solid #ef4444',
          textAlign: 'center',
          color: '#f8fafc'
        }}
      >
        <div style={{ fontSize: '32px', marginBottom: '16px', color: '#ef4444' }}>⚠</div>
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
          Unable to Load EDA Insights
        </h3>
        <p style={{ color: '#fca5a5', fontSize: '14px', marginBottom: '20px' }}>
          {error || 'No exploratory data found. Please run preprocessing first.'}
        </p>
        <button
          onClick={async () => {
            if (datasetId) {
              setLoading(true)
              setError(null)
              const res = await getEDA(datasetId, targetCol)
              if (res && res.status !== 'error') {
                setEdaData(res.eda || res)
              } else {
                setError(res?.message || 'Failed to reload EDA data')
              }
              setLoading(false)
            }
          }}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            background: '#3b82f6',
            color: 'white',
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          Retry Analysis
        </button>
      </div>
    )
  }

  // Prepare chart data for selected column
  const distInfo = distributions ? distributions[selectedColumn] : null
  let chartData = null
  let chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#f8fafc',
        bodyColor: '#94a3b8',
        borderColor: '#334155',
        borderWidth: 1,
        padding: 10
      }
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8', font: { size: 11 }, maxRotation: 45 },
        grid: { color: 'rgba(51, 65, 85, 0.4)' }
      },
      y: {
        ticks: { color: '#94a3b8', font: { size: 11 } },
        grid: { color: 'rgba(51, 65, 85, 0.4)' }
      }
    }
  }

  if (distInfo) {
    if (distInfo.type === 'numeric' && distInfo.counts && distInfo.bin_edges) {
      const labels = distInfo.bin_edges.slice(0, -1).map((edge, i) => {
        const nextEdge = distInfo.bin_edges[i + 1]
        return `${edge} to ${nextEdge}`
      })
      chartData = {
        labels,
        datasets: [
          {
            label: 'Frequency',
            data: distInfo.counts,
            backgroundColor: 'rgba(59, 130, 246, 0.75)',
            borderColor: '#3b82f6',
            borderWidth: 1,
            borderRadius: 4
          }
        ]
      }
    } else if (distInfo.counts) {
      // Binary or categorical
      const labels = Object.keys(distInfo.counts)
      const values = Object.values(distInfo.counts)
      chartData = {
        labels,
        datasets: [
          {
            label: 'Count',
            data: values,
            backgroundColor: [
              'rgba(59, 130, 246, 0.75)',
              'rgba(139, 92, 246, 0.75)',
              'rgba(16, 185, 129, 0.75)',
              'rgba(245, 158, 11, 0.75)',
              'rgba(239, 68, 68, 0.75)'
            ],
            borderColor: '#334155',
            borderWidth: 1,
            borderRadius: 4
          }
        ]
      }
    }
  }

  // Filter summary table rows
  const numericStats = summary?.numeric_summary || {}
  const categoricalStats = summary?.categorical_summary || {}
  const dtypes = summary?.dtypes || {}
  const missingPct = summary?.missing_pct || {}

  const allSummaryKeys = Array.from(
    new Set([...Object.keys(numericStats), ...Object.keys(categoricalStats), ...Object.keys(dtypes)])
  ).filter((col) => col.toLowerCase().includes(searchTerm.toLowerCase()))

  // Quality score color helpers
  const score = qualityScore?.score ?? 100
  const qualityLabel = qualityScore?.label || 'Good'
  const scoreColor =
    score >= 90 ? '#10b981' : score >= 75 ? '#3b82f6' : score >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        paddingBottom: '40px',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      {/* 1. TOP STATS & QUALITY SCORE HERO */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px'
        }}
      >
        {/* Data Quality Card */}
        <div
          style={{
            background: '#1e293b',
            borderRadius: '16px',
            border: '1px solid #334155',
            padding: '24px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#94a3b8',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  fontWeight: 600
                }}
              >
                Data Quality Score
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '6px' }}>
                <span style={{ fontSize: '36px', fontWeight: 800, color: scoreColor }}>
                  {score}
                </span>
                <span style={{ fontSize: '16px', color: '#64748b' }}>/ 100</span>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: `${scoreColor}20`,
                    color: scoreColor,
                    border: `1px solid ${scoreColor}40`,
                    marginLeft: '4px'
                  }}
                >
                  {qualityLabel}
                </span>
              </div>
            </div>

            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: `conic-gradient(${scoreColor} ${score * 3.6}deg, #334155 0deg)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: '#1e293b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#f8fafc'
                }}
              >
                {score}%
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px solid #334155',
              fontSize: '12px',
              color: '#94a3b8'
            }}
          >
            {qualityScore?.details || 'Dataset verified and prepared for machine learning.'}
          </div>
        </div>

        {/* Dataset Profile Summary */}
        <div
          style={{
            background: '#1e293b',
            borderRadius: '16px',
            border: '1px solid #334155',
            padding: '24px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
            alignItems: 'center'
          }}
        >
          <div style={{ textAlign: 'center', padding: '8px', background: '#0f172a', borderRadius: '10px' }}>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#3b82f6' }}>
              {summary?.shape?.rows ?? 'N/A'}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginTop: '4px' }}>
              Total Rows
            </div>
          </div>

          <div style={{ textAlign: 'center', padding: '8px', background: '#0f172a', borderRadius: '10px' }}>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#8b5cf6' }}>
              {summary?.shape?.columns ?? 'N/A'}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginTop: '4px' }}>
              Features
            </div>
          </div>

          <div style={{ textAlign: 'center', padding: '8px', background: '#0f172a', borderRadius: '10px' }}>
            <div
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#10b981',
                textTransform: 'capitalize'
              }}
            >
              {taskType || 'Classification'}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginTop: '4px' }}>
              Task Type
            </div>
          </div>
        </div>
      </div>

      {/* 2. TARGET VARIABLE & CLASS IMBALANCE ALERT */}
      {targetAnalysis && (
        <div
          style={{
            background: '#1e293b',
            borderRadius: '16px',
            border: '1px solid #334155',
            padding: '24px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div>
              <span style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>
                Target Variable Analysis:
              </span>{' '}
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#60a5fa',
                  background: 'rgba(59,130,246,0.1)',
                  padding: '3px 10px',
                  borderRadius: '12px',
                  border: '1px solid rgba(59,130,246,0.2)'
                }}
              >
                {data.target_column || targetCol}
              </span>
            </div>

            {targetAnalysis.class_balance_ratio && (
              <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                Balance Ratio:{' '}
                <strong style={{ color: '#f8fafc' }}>{targetAnalysis.class_balance_ratio}:1</strong>
              </div>
            )}
          </div>

          {targetAnalysis.is_imbalanced && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '8px',
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.25)',
                color: '#f59e0b',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '16px'
              }}
            >
              <span>⚠</span>
              <span>{targetAnalysis.imbalance_warning}</span>
            </div>
          )}

          {targetAnalysis.class_distribution && (
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px', textTransform: 'uppercase' }}>
                Class Frequencies
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {Object.entries(targetAnalysis.class_distribution).map(([className, count]) => {
                  const total = Object.values(targetAnalysis.class_distribution).reduce((a, b) => a + b, 0)
                  const pct = total > 0 ? ((count / total) * 100).toFixed(1) : 0
                  return (
                    <div
                      key={className}
                      style={{
                        flex: '1 1 180px',
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        padding: '12px 16px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                        <span style={{ color: '#94a3b8' }}>Class {className}</span>
                        <span style={{ color: '#f8fafc', fontWeight: 600 }}>{count} rows</span>
                      </div>
                      <div
                        style={{
                          height: '6px',
                          background: '#334155',
                          borderRadius: '3px',
                          marginTop: '8px',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, #3b82f6, #6366f1)',
                            borderRadius: '3px'
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', textAlign: 'right' }}>
                        {pct}% of data
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {targetAnalysis.type === 'regression' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                gap: '12px',
                marginTop: '12px'
              }}
            >
              {[
                { label: 'Mean', val: targetAnalysis.mean },
                { label: 'Median', val: targetAnalysis.median },
                { label: 'Std Dev', val: targetAnalysis.std },
                { label: 'Min', val: targetAnalysis.min },
                { label: 'Max', val: targetAnalysis.max },
                { label: 'Skewness', val: targetAnalysis.skewness }
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: '#0f172a',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>
                    {item.val ?? 'N/A'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. FEATURE DISTRIBUTIONS (HISTOGRAMS & BAR CHARTS) */}
      <div
        style={{
          background: '#1e293b',
          borderRadius: '16px',
          border: '1px solid #334155',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
              Feature Distribution Analysis
            </h3>
            <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
              Inspect distribution histograms and frequency spread per column.
            </p>
          </div>

          {/* Column Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '12px', color: '#94a3b8' }}>Select Feature:</label>
            <select
              value={selectedColumn || ''}
              onChange={(e) => setSelectedColumn(e.target.value)}
              style={{
                background: '#0f172a',
                border: '1px solid #334155',
                color: '#f8fafc',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '13px',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {allColumns &&
                allColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Chart View */}
        {chartData ? (
          <div style={{ height: '260px', width: '100%' }}>
            <Bar data={chartData} options={chartOptions} />
          </div>
        ) : (
          <div
            style={{
              height: '180px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              fontSize: '14px'
            }}
          >
            No distribution data available for this column.
          </div>
        )}

        {/* Selected Column Numeric Stats Quick Bar */}
        {selectedColumn && numericStats[selectedColumn] && (
          <div
            style={{
              marginTop: '20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
              gap: '8px',
              background: '#0f172a',
              padding: '12px',
              borderRadius: '10px',
              border: '1px solid #334155'
            }}
          >
            {[
              { label: 'Mean', val: numericStats[selectedColumn].mean },
              { label: 'Median', val: numericStats[selectedColumn].median },
              { label: 'Std Dev', val: numericStats[selectedColumn].std },
              { label: 'Min', val: numericStats[selectedColumn].min },
              { label: 'Max', val: numericStats[selectedColumn].max },
              { label: '25% (Q1)', val: numericStats[selectedColumn].q25 },
              { label: '75% (Q3)', val: numericStats[selectedColumn].q75 }
            ].map((stat) => (
              <div key={stat.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                  {stat.val ?? 'N/A'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. CORRELATION HEATMAP MATRIX */}
      {correlation && correlation.columns && correlation.columns.length > 0 && (
        <div
          style={{
            background: '#1e293b',
            borderRadius: '16px',
            border: '1px solid #334155',
            padding: '24px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            overflowX: 'auto'
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
              Feature Correlation Matrix
            </h3>
            <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
              Pairwise Pearson correlation coefficients between numeric features (-1.0 to +1.0).
            </p>
          </div>

          <div style={{ overflowX: 'auto', minWidth: '100%' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'separate',
                borderSpacing: '3px',
                textAlign: 'center',
                fontSize: '12px'
              }}
            >
              <thead>
                <tr>
                  <th style={{ padding: '8px', color: '#64748b', textAlign: 'left' }}>Feature</th>
                  {correlation.columns.map((col) => (
                    <th
                      key={col}
                      style={{
                        padding: '8px 4px',
                        color: '#94a3b8',
                        fontWeight: 600,
                        maxWidth: '80px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                      title={col}
                    >
                      {col.length > 8 ? `${col.slice(0, 7)}…` : col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlation.matrix.map((row, rIdx) => {
                  const rowName = correlation.columns[rIdx]
                  return (
                    <tr key={rowName}>
                      <td
                        style={{
                          padding: '8px 12px',
                          color: '#f8fafc',
                          fontWeight: 600,
                          textAlign: 'left',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {rowName}
                      </td>
                      {row.map((val, cIdx) => {
                        const colName = correlation.columns[cIdx]
                        const isSelf = rIdx === cIdx
                        let bg = '#0f172a'
                        let textColor = '#94a3b8'

                        if (isSelf) {
                          bg = 'rgba(59, 130, 246, 0.4)'
                          textColor = '#ffffff'
                        } else if (val > 0) {
                          const intensity = Math.min(1, Math.max(0.1, val))
                          bg = `rgba(59, 130, 246, ${intensity * 0.7})`
                          textColor = intensity > 0.4 ? '#ffffff' : '#94a3b8'
                        } else if (val < 0) {
                          const intensity = Math.min(1, Math.max(0.1, Math.abs(val)))
                          bg = `rgba(239, 68, 68, ${intensity * 0.7})`
                          textColor = intensity > 0.4 ? '#ffffff' : '#94a3b8'
                        }

                        return (
                          <td
                            key={`${rIdx}-${cIdx}`}
                            title={`${rowName} ↔ ${colName}: ${val}`}
                            style={{
                              padding: '8px 4px',
                              background: bg,
                              color: textColor,
                              borderRadius: '4px',
                              fontWeight: Math.abs(val) > 0.3 ? 700 : 400,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {val.toFixed(2)}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. STATISTICAL SUMMARY TABLE */}
      <div
        style={{
          background: '#1e293b',
          borderRadius: '16px',
          border: '1px solid #334155',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
              Statistical Column Profiles
            </h3>
            <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
              Full descriptive summary metrics for numeric and categorical features.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search columns..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '13px',
              color: '#f8fafc',
              outline: 'none',
              width: '180px'
            }}
          />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '13px'
            }}
          >
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', color: '#64748b' }}>
                <th style={{ padding: '10px 12px' }}>Column</th>
                <th style={{ padding: '10px 12px' }}>Type</th>
                <th style={{ padding: '10px 12px' }}>Mean</th>
                <th style={{ padding: '10px 12px' }}>Median</th>
                <th style={{ padding: '10px 12px' }}>Std Dev</th>
                <th style={{ padding: '10px 12px' }}>Min</th>
                <th style={{ padding: '10px 12px' }}>Max</th>
                <th style={{ padding: '10px 12px' }}>25%</th>
                <th style={{ padding: '10px 12px' }}>75%</th>
                <th style={{ padding: '10px 12px' }}>Missing</th>
              </tr>
            </thead>
            <tbody>
              {allSummaryKeys.map((colName) => {
                const stat = numericStats[colName]
                const dtype = dtypes[colName] || 'numeric'
                const missing = missingPct[colName] ? `${missingPct[colName]}%` : '0%'

                return (
                  <tr
                    key={colName}
                    style={{
                      borderBottom: '1px solid rgba(51, 65, 85, 0.4)',
                      color: '#f8fafc'
                    }}
                  >
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>{colName}</td>
                    <td style={{ padding: '10px 12px', color: '#a78bfa' }}>{dtype}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.mean ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.median ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.std ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.min ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.max ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.q25 ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{stat ? stat.q75 ?? 'N/A' : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: missing === '0%' ? '#10b981' : '#f59e0b' }}>
                      {missing}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. NEXT STEP CALL TO ACTION */}
      {onComplete && (
        <div style={{ textAlign: 'right', marginTop: '8px' }}>
          <button
            onClick={onComplete}
            style={{
              padding: '12px 28px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              color: 'white',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 15px rgba(59,130,246,0.3)',
              transition: 'all 0.2s'
            }}
          >
            Proceed to Model Leaderboard →
          </button>
        </div>
      )}
    </div>
  )
}

export default EDADashboard
