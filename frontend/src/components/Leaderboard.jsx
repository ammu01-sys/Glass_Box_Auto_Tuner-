import React, { useState, useEffect } from 'react'
import { trainModels } from '../api/client'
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

const MODEL_LABELS = {
  logistic_regression: 'Logistic Regression',
  decision_tree: 'Decision Tree',
  random_forest: 'Random Forest',
  knn: 'K-Nearest Neighbors (KNN)',
  svm: 'Support Vector Machine (SVM)',
  linear_regression: 'Linear Regression'
}

function formatModelName(name) {
  if (!name) return 'Unknown Model'
  return MODEL_LABELS[name] || name.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

function Leaderboard({
  datasetId,
  targetCol,
  taskType,
  leaderboard,
  setLeaderboard,
  bestModel,
  setBestModel,
  onComplete
}) {
  const [loading, setLoading] = useState(!leaderboard || leaderboard.length === 0)
  const [error, setError] = useState(null)
  const [trainingLog, setTrainingLog] = useState([])

  const isClassification = taskType !== 'regression'

  useEffect(() => {
    async function runTraining() {
      if ((!leaderboard || leaderboard.length === 0) && datasetId) {
        setLoading(true)
        setError(null)
        setTrainingLog(['Ingesting preprocessed feature matrix...', 'Executing 5-Fold Stratified Cross-Validation...'])

        const res = await trainModels(datasetId, targetCol)
        if (res && res.status === 'ok' && res.leaderboard) {
          setLeaderboard(res.leaderboard)
          if (res.best_model) {
            setBestModel(res.best_model)
          } else if (res.leaderboard.length > 0) {
            setBestModel(res.leaderboard[0].model_name)
          }
        } else {
          setError(res?.message || res?.detail || 'Failed to train baseline models')
        }
        setLoading(false)
      } else {
        setLoading(false)
      }
    }
    runTraining()
  }, [datasetId, targetCol, leaderboard, setLeaderboard, setBestModel])

  if (loading) {
    return (
      <div
        style={{
          backgroundColor: '#1e293b',
          borderRadius: '16px',
          padding: '60px 40px',
          border: '1px solid #334155',
          textAlign: 'center',
          color: '#f8fafc',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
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
        <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
          Training AutoML Baseline Models...
        </h3>
        <p style={{ color: '#94a3b8', fontSize: '14px', maxWidth: '500px', margin: '0 auto 16px' }}>
          Running 5-Fold Cross Validation across {isClassification ? '5 classification' : '3 regression'} candidate models and evaluating generalization performance.
        </p>
        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', textAlign: 'left', background: '#0f172a', padding: '12px 20px', borderRadius: '8px', border: '1px solid #334155' }}>
          <div style={{ fontSize: '12px', color: '#10b981' }}>✓ Feature matrix extracted (target leakage prevented)</div>
          <div style={{ fontSize: '12px', color: '#60a5fa' }}>• Cross-validating Logistic Regression, Random Forest, Decision Tree, KNN, SVM...</div>
        </div>
      </div>
    )
  }

  if (error || !leaderboard || leaderboard.length === 0) {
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
          Model Training Error
        </h3>
        <p style={{ color: '#fca5a5', fontSize: '14px', marginBottom: '20px' }}>
          {error || 'No leaderboard results available. Please ensure data preprocessing has been run.'}
        </p>
        <button
          onClick={async () => {
            if (datasetId) {
              setLoading(true)
              setError(null)
              const res = await trainModels(datasetId, targetCol)
              if (res && res.status === 'ok' && res.leaderboard) {
                setLeaderboard(res.leaderboard)
                setBestModel(res.best_model || res.leaderboard[0].model_name)
              } else {
                setError(res?.message || 'Failed to train baseline models')
              }
              setLoading(false)
            }
          }}
          style={{
            padding: '10px 24px',
            borderRadius: '8px',
            border: 'none',
            background: '#3b82f6',
            color: 'white',
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          Retry Training
        </button>
      </div>
    )
  }

  const winner = leaderboard.find((m) => m.is_best) || leaderboard[0]
  const primaryMetricName = isClassification ? 'CV Accuracy' : 'CV R² Score'

  // Prepare chart comparison
  const chartLabels = leaderboard.map((m) => formatModelName(m.model_name))
  const chartScores = leaderboard.map((m) =>
    isClassification ? (m.cv_accuracy * 100).toFixed(1) : (m.cv_r2 * 100).toFixed(1)
  )
  const chartColors = leaderboard.map((m) =>
    m.model_name === winner.model_name ? 'rgba(16, 185, 129, 0.85)' : 'rgba(59, 130, 246, 0.75)'
  )

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: `${primaryMetricName} (%)`,
        data: chartScores,
        backgroundColor: chartColors,
        borderColor: leaderboard.map((m) =>
          m.model_name === winner.model_name ? '#10b981' : '#3b82f6'
        ),
        borderWidth: 1,
        borderRadius: 6
      }
    ]
  }

  const chartOptions = {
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
        padding: 10,
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}%`
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8', font: { size: 11 } },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
      },
      y: {
        ticks: {
          color: '#94a3b8',
          font: { size: 11 },
          callback: (v) => `${v}%`
        },
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        suggestedMin: 50,
        suggestedMax: 100
      }
    }
  }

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
      {/* 1. TOP WINNER HERO CARD */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))',
          borderRadius: '16px',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          padding: '28px 32px',
          boxShadow: '0 10px 40px rgba(16, 185, 129, 0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 700,
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              🏆 Top Recommended Baseline Model
            </span>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Target: <strong style={{ color: '#94a3b8' }}>{targetCol}</strong>
            </span>
          </div>

          <h2 style={{ fontSize: '26px', fontWeight: 800, color: '#f8fafc', margin: '4px 0' }}>
            {formatModelName(winner.model_name)}
          </h2>

          <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>
            Rank #1 based on 5-fold cross-validated generalization score with low variance.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <div
            style={{
              background: '#0f172a',
              padding: '12px 20px',
              borderRadius: '12px',
              border: '1px solid #334155',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#10b981' }}>
              {isClassification
                ? `${(winner.cv_accuracy * 100).toFixed(1)}%`
                : `${(winner.cv_r2 * 100).toFixed(1)}%`}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginTop: '2px' }}>
              {primaryMetricName}
            </div>
          </div>

          {isClassification && winner.cv_f1 !== null && (
            <div
              style={{
                background: '#0f172a',
                padding: '12px 20px',
                borderRadius: '12px',
                border: '1px solid #334155',
                textAlign: 'center'
              }}
            >
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#3b82f6' }}>
                {(winner.cv_f1 * 100).toFixed(1)}%
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginTop: '2px' }}>
                Weighted F1
              </div>
            </div>
          )}

          {isClassification && winner.cv_roc_auc !== null && (
            <div
              style={{
                background: '#0f172a',
                padding: '12px 20px',
                borderRadius: '12px',
                border: '1px solid #334155',
                textAlign: 'center'
              }}
            >
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#8b5cf6' }}>
                {(winner.cv_roc_auc * 100).toFixed(1)}%
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginTop: '2px' }}>
                ROC-AUC
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. LEADERBOARD TABLE & OVERFITTING BADGES */}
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
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
            Model Evaluation Leaderboard
          </h3>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            5-Fold Cross Validation results across all candidate architectures sorted by test performance.
          </p>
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
                <th style={{ padding: '12px 14px' }}>Rank</th>
                <th style={{ padding: '12px 14px' }}>Model Architecture</th>
                <th style={{ padding: '12px 14px' }}>{primaryMetricName}</th>
                {isClassification ? (
                  <>
                    <th style={{ padding: '12px 14px' }}>Weighted F1</th>
                    <th style={{ padding: '12px 14px' }}>ROC-AUC</th>
                  </>
                ) : (
                  <>
                    <th style={{ padding: '12px 14px' }}>RMSE</th>
                  </>
                )}
                <th style={{ padding: '12px 14px' }}>CV Std Dev (±)</th>
                <th style={{ padding: '12px 14px' }}>Train Score</th>
                <th style={{ padding: '12px 14px' }}>Generalization Status</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((m) => {
                const isWinner = m.is_best || m.model_name === winner.model_name
                const trainScoreVal = (m.train_score * 100).toFixed(1)
                const cvScoreVal = isClassification
                  ? (m.cv_accuracy * 100).toFixed(1)
                  : (m.cv_r2 * 100).toFixed(1)
                const gap = (parseFloat(trainScoreVal) - parseFloat(cvScoreVal)).toFixed(1)

                return (
                  <tr
                    key={m.model_name}
                    style={{
                      borderBottom: '1px solid rgba(51, 65, 85, 0.4)',
                      backgroundColor: isWinner ? 'rgba(16, 185, 129, 0.04)' : 'transparent',
                      color: '#f8fafc'
                    }}
                  >
                    {/* Rank */}
                    <td style={{ padding: '14px', fontWeight: 700 }}>
                      <span
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '12px',
                          background: isWinner ? '#10b981' : '#334155',
                          color: '#ffffff'
                        }}
                      >
                        {m.rank}
                      </span>
                    </td>

                    {/* Model Name */}
                    <td style={{ padding: '14px', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>{formatModelName(m.model_name)}</span>
                        {isWinner && (
                          <span
                            style={{
                              fontSize: '10px',
                              background: 'rgba(16, 185, 129, 0.2)',
                              color: '#10b981',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontWeight: 700
                            }}
                          >
                            BEST
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Primary CV Metric */}
                    <td style={{ padding: '14px', fontWeight: 700, color: isWinner ? '#10b981' : '#60a5fa' }}>
                      {cvScoreVal}%
                    </td>

                    {/* Classification or Regression auxiliary metrics */}
                    {isClassification ? (
                      <>
                        <td style={{ padding: '14px', color: '#94a3b8' }}>
                          {m.cv_f1 !== null ? `${(m.cv_f1 * 100).toFixed(1)}%` : '—'}
                        </td>
                        <td style={{ padding: '14px', color: '#94a3b8' }}>
                          {m.cv_roc_auc !== null ? `${(m.cv_roc_auc * 100).toFixed(1)}%` : '—'}
                        </td>
                      </>
                    ) : (
                      <td style={{ padding: '14px', color: '#94a3b8' }}>
                        {m.cv_rmse !== null ? m.cv_rmse.toFixed(3) : '—'}
                      </td>
                    )}

                    {/* CV Stability (Std Dev) */}
                    <td style={{ padding: '14px', color: '#94a3b8' }}>
                      ±{(m.cv_std * 100).toFixed(2)}%
                    </td>

                    {/* Train Score */}
                    <td style={{ padding: '14px', color: '#94a3b8' }}>
                      {trainScoreVal}%
                    </td>

                    {/* Overfitting Warning / Generalization Status */}
                    <td style={{ padding: '14px' }}>
                      {m.is_overfitting ? (
                        <span
                          title={`Train score (${trainScoreVal}%) exceeds CV test score (${cvScoreVal}%) by +${gap}%, indicating memorization.`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#ef4444',
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 600
                          }}
                        >
                          ⚠ Overfitting Risk (+{gap}%)
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'rgba(16, 185, 129, 0.1)',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            color: '#10b981',
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 600
                          }}
                        >
                          ✓ Good Generalization
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. VISUAL COMPARISON CHART */}
      <div
        style={{
          background: '#1e293b',
          borderRadius: '16px',
          border: '1px solid #334155',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
            Cross-Validation Performance Comparison
          </h3>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            Side-by-side comparison of test score generalization across candidate models.
          </p>
        </div>

        <div style={{ height: '240px', width: '100%' }}>
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* 4. CALL TO ACTION TO STEP 4 (TUNING) */}
      {onComplete && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
          <div style={{ fontSize: '13px', color: '#64748b' }}>
            Selected <strong>{formatModelName(winner.model_name)}</strong> for hyperparameter auto-tuning.
          </div>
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
            Proceed to Hyperparameter Tuning →
          </button>
        </div>
      )}
    </div>
  )
}

export default Leaderboard
