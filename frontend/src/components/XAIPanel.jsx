import React, { useState, useEffect } from 'react'
import { getExplanation } from '../api/client'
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
  logistic_regression_tuned: 'Logistic Regression (Tuned)',
  decision_tree: 'Decision Tree',
  decision_tree_tuned: 'Decision Tree (Tuned)',
  random_forest: 'Random Forest',
  random_forest_tuned: 'Random Forest (Tuned)',
  knn: 'K-Nearest Neighbors (KNN)',
  knn_tuned: 'K-Nearest Neighbors (Tuned)',
  svm: 'Support Vector Machine (SVM)',
  svm_tuned: 'Support Vector Machine (Tuned)',
  linear_regression: 'Linear Regression'
}

function formatModelName(name) {
  if (!name) return 'Model'
  return MODEL_LABELS[name] || name.replace(/_/g, ' ').toUpperCase()
}

function XAIPanel({
  datasetId,
  targetCol,
  explainData,
  setExplainData,
  bestModel,
  onComplete
}) {
  const [loading, setLoading] = useState(!explainData)
  const [error, setError] = useState(null)
  const [instanceIdx, setInstanceIdx] = useState(0)
  const [activeTab, setActiveTab] = useState('global') // 'global' (SHAP) or 'local' (LIME)
  const [isFetchingInstance, setIsFetchingInstance] = useState(false)

  // Fetch initial explanation
  useEffect(() => {
    async function fetchXAI() {
      if (!explainData && datasetId) {
        setLoading(true)
        setError(null)
        const res = await getExplanation(datasetId, targetCol, instanceIdx)
        if (res && res.status === 'ok') {
          setExplainData(res)
        } else {
          setError(res?.message || 'Failed to compute SHAP and LIME explanations')
        }
        setLoading(false)
      } else {
        setLoading(false)
      }
    }
    fetchXAI()
  }, [datasetId, targetCol, explainData, setExplainData, instanceIdx])

  // Change instance for local explanation
  const handleInstanceChange = async (newIdx) => {
    if (!datasetId) return
    const safeIdx = Math.max(0, newIdx)
    setInstanceIdx(safeIdx)
    setIsFetchingInstance(true)
    const res = await getExplanation(datasetId, targetCol, safeIdx)
    if (res && res.status === 'ok') {
      setExplainData(res)
    }
    setIsFetchingInstance(false)
  }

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
          Generating Explainable AI Diagnostics...
        </h3>
        <p style={{ color: '#94a3b8', fontSize: '14px', maxWidth: '500px', margin: '0 auto 16px' }}>
          Calculating global SHAP Shapley values and local instance-level LIME surrogate decision rules.
        </p>
        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', textAlign: 'left', background: '#0f172a', padding: '12px 20px', borderRadius: '8px', border: '1px solid #334155' }}>
          <div style={{ fontSize: '12px', color: '#10b981' }}>✓ Model predictions passed through trained pipeline</div>
          <div style={{ fontSize: '12px', color: '#60a5fa' }}>• Computing feature attribution weights across test sample...</div>
        </div>
      </div>
    )
  }

  if (error || !explainData || !explainData.shap) {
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
          Explainability Engine Error
        </h3>
        <p style={{ color: '#fca5a5', fontSize: '14px', marginBottom: '20px' }}>
          {error || 'Unable to generate SHAP and LIME explanations. Please verify that model training has completed.'}
        </p>
        <button
          onClick={async () => {
            if (datasetId) {
              setLoading(true)
              setError(null)
              const res = await getExplanation(datasetId, targetCol, instanceIdx)
              if (res && res.status === 'ok') {
                setExplainData(res)
              } else {
                setError(res?.message || 'Failed to generate explanations')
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
          Retry Explanation Generation
        </button>
      </div>
    )
  }

  const shapData = explainData.shap
  const limeData = explainData.lime
  const modelNameUsed = explainData.model_name || bestModel
  const totalInstances = explainData.total_test_instances || 179

  // 1. Global SHAP Feature Importance Chart Data (Horizontal Bar)
  const shapFeatures = shapData.feature_importance || []
  const topShap = shapFeatures.slice(0, 10)
  
  const shapChartData = {
    labels: topShap.map(f => f.feature),
    datasets: [
      {
        label: 'Mean |SHAP Value| (Impact)',
        data: topShap.map(f => f.importance),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: '#3b82f6',
        borderWidth: 1,
        borderRadius: 4
      }
    ]
  }

  const shapChartOptions = {
    indexAxis: 'y',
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
          label: (ctx) => `Impact: ${ctx.raw.toFixed(4)}`
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8', font: { size: 11 } },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
      },
      y: {
        ticks: { color: '#f8fafc', font: { size: 12, weight: '500' } },
        grid: { display: false }
      }
    }
  }

  // 2. Local LIME Contribution Chart Data
  const limeRules = limeData?.explanation || []
  const limeLabels = limeRules.map(r => r.feature_rule)
  const limeWeights = limeRules.map(r => r.weight)
  const limeColors = limeWeights.map(w => w >= 0 ? 'rgba(16, 185, 129, 0.85)' : 'rgba(239, 68, 68, 0.85)')

  const limeChartData = {
    labels: limeLabels,
    datasets: [
      {
        label: 'Feature Weight',
        data: limeWeights,
        backgroundColor: limeColors,
        borderColor: limeWeights.map(w => w >= 0 ? '#10b981' : '#ef4444'),
        borderWidth: 1,
        borderRadius: 4
      }
    ]
  }

  const limeChartOptions = {
    indexAxis: 'y',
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
        ticks: { color: '#94a3b8', font: { size: 11 } },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
      },
      y: {
        ticks: { color: '#f8fafc', font: { size: 11 } },
        grid: { display: false }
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
      {/* 1. TOP HERO: EXPLAINABILITY OVERVIEW */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))',
          borderRadius: '16px',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          padding: '28px 32px',
          boxShadow: '0 10px 40px rgba(139, 92, 246, 0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <span
              style={{
                background: 'rgba(139, 92, 246, 0.15)',
                color: '#a78bfa',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 700,
                border: '1px solid rgba(139, 92, 246, 0.3)'
              }}
            >
              🔍 Transparent Glass Box XAI
            </span>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Target: <strong style={{ color: '#94a3b8' }}>{explainData.target_column || targetCol}</strong>
            </span>
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#f8fafc', margin: '4px 0' }}>
            {formatModelName(modelNameUsed)} Interpretability
          </h2>

          <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>
            Unified global feature attributions (SHAP) and local instance decision rules (LIME).
          </p>
        </div>

        {/* Tab Toggle Buttons */}
        <div
          style={{
            display: 'flex',
            background: '#0f172a',
            padding: '4px',
            borderRadius: '10px',
            border: '1px solid #334155'
          }}
        >
          <button
            onClick={() => setActiveTab('global')}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'global' ? '#3b82f6' : 'transparent',
              color: activeTab === 'global' ? '#ffffff' : '#94a3b8',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            📊 Global SHAP
          </button>
          <button
            onClick={() => setActiveTab('local')}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'local' ? '#3b82f6' : 'transparent',
              color: activeTab === 'local' ? '#ffffff' : '#94a3b8',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            🔬 Local LIME
          </button>
        </div>
      </div>

      {/* 2. TAB CONTENT: GLOBAL SHAP */}
      {activeTab === 'global' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Chart & Insights Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '20px'
            }}
          >
            {/* Feature Importance Chart */}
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
                  Global Feature Importance (SHAP)
                </h3>
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 0' }}>
                  Mean absolute impact of each feature on model output magnitude.
                </p>
              </div>

              <div style={{ height: '300px', width: '100%' }}>
                <Bar data={shapChartData} options={shapChartOptions} />
              </div>
            </div>

            {/* Key Explainability Findings */}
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
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: '0 0 16px' }}>
                  Model Decision Insights
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {topShap.slice(0, 4).map((f, i) => (
                    <div
                      key={f.feature}
                      style={{
                        background: '#0f172a',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        border: '1px solid #334155',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            background: '#334155',
                            color: '#60a5fa',
                            fontSize: '11px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          #{i + 1}
                        </span>
                        <span style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                          {f.feature}
                        </span>
                      </div>
                      <span style={{ fontSize: '13px', color: '#60a5fa', fontWeight: 700 }}>
                        {f.importance.toFixed(4)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(59, 130, 246, 0.08)',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  marginTop: '16px',
                  fontSize: '12px',
                  color: '#94a3b8'
                }}
              >
                💡 <strong style={{ color: '#f8fafc' }}>Glass Box Takeaway:</strong>{' '}
                {topShap[0] ? topShap[0].feature : 'Primary feature'} exerts the strongest overall influence on whether the model predicts positive vs negative outcomes.
              </div>
            </div>
          </div>

          {/* Full SHAP Values Table */}
          <div
            style={{
              background: '#1e293b',
              borderRadius: '16px',
              border: '1px solid #334155',
              padding: '24px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: '0 0 16px' }}>
              Complete Feature Impact Breakdown
            </h3>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #334155', color: '#64748b' }}>
                    <th style={{ padding: '10px 14px' }}>Rank</th>
                    <th style={{ padding: '10px 14px' }}>Feature Name</th>
                    <th style={{ padding: '10px 14px' }}>Mean |SHAP Value|</th>
                    <th style={{ padding: '10px 14px' }}>Relative Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {shapFeatures.map((f, i) => {
                    const maxImp = shapFeatures[0]?.importance || 1
                    const pct = ((f.importance / maxImp) * 100).toFixed(1)
                    return (
                      <tr key={f.feature} style={{ borderBottom: '1px solid rgba(51, 65, 85, 0.4)', color: '#f8fafc' }}>
                        <td style={{ padding: '10px 14px', color: '#64748b' }}>#{i + 1}</td>
                        <td style={{ padding: '10px 14px', fontWeight: 600 }}>{f.feature}</td>
                        <td style={{ padding: '10px 14px', color: '#60a5fa', fontWeight: 700 }}>
                          {f.importance.toFixed(5)}
                        </td>
                        <td style={{ padding: '10px 14px', width: '220px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ flex: 1, height: '6px', background: '#0f172a', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: '#3b82f6', borderRadius: '3px' }} />
                            </div>
                            <span style={{ fontSize: '11px', color: '#94a3b8', width: '35px' }}>{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. TAB CONTENT: LOCAL LIME INSTANCE EXPLANATIONS */}
      {activeTab === 'local' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Instance Selector & Prediction Bar */}
          <div
            style={{
              background: '#1e293b',
              borderRadius: '16px',
              border: '1px solid #334155',
              padding: '20px 24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px'
            }}
          >
            {/* Instance Navigator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>
                Test Instance:
              </span>
              <button
                onClick={() => handleInstanceChange(instanceIdx - 1)}
                disabled={instanceIdx <= 0}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: '#0f172a',
                  color: instanceIdx <= 0 ? '#475569' : '#f8fafc',
                  cursor: instanceIdx <= 0 ? 'not-allowed' : 'pointer',
                  fontSize: '13px'
                }}
              >
                ◀ Prev
              </button>

              <span
                style={{
                  background: '#0f172a',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  color: '#60a5fa',
                  fontWeight: 700,
                  fontSize: '13px'
                }}
              >
                Sample #{instanceIdx}
              </span>

              <button
                onClick={() => handleInstanceChange(instanceIdx + 1)}
                disabled={instanceIdx >= totalInstances - 1}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: '#0f172a',
                  color: instanceIdx >= totalInstances - 1 ? '#475569' : '#f8fafc',
                  cursor: instanceIdx >= totalInstances - 1 ? 'not-allowed' : 'pointer',
                  fontSize: '13px'
                }}
              >
                Next ▶
              </button>

              {isFetchingInstance && (
                <span style={{ fontSize: '12px', color: '#60a5fa' }}>Evaluating...</span>
              )}
            </div>

            {/* Prediction Probability Badge */}
            {limeData && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>
                    Model Prediction
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: limeData.prediction === 1 ? '#10b981' : '#f8fafc' }}>
                    Class {limeData.prediction} {limeData.prediction === 1 ? '(Survived)' : '(Did not survive)'}
                  </div>
                </div>

                {limeData.probabilities && limeData.probabilities.length >= 2 && (
                  <div
                    style={{
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      color: '#10b981',
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700
                    }}
                  >
                    {(limeData.probabilities[limeData.prediction] * 100).toFixed(1)}% Confidence
                  </div>
                )}
              </div>
            )}
          </div>

          {/* LIME Contribution Chart & Table */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '20px'
            }}
          >
            {/* LIME Bar Chart */}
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
                  LIME Local Decision Rules
                </h3>
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 0' }}>
                  Green pushes prediction towards positive outcome; Red pushes towards negative outcome.
                </p>
              </div>

              <div style={{ height: '280px', width: '100%' }}>
                <Bar data={limeChartData} options={limeChartOptions} />
              </div>
            </div>

            {/* LIME Rule Breakdown Table */}
            <div
              style={{
                background: '#1e293b',
                borderRadius: '16px',
                border: '1px solid #334155',
                padding: '24px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: '0 0 16px' }}>
                Rule Contributions for Sample #{instanceIdx}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {limeRules.map((rule, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#0f172a',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #334155',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span style={{ fontSize: '13px', color: '#f8fafc', fontFamily: 'monospace' }}>
                      {rule.feature_rule}
                    </span>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: rule.weight >= 0 ? '#10b981' : '#ef4444'
                      }}
                    >
                      {rule.weight >= 0 ? `+${rule.weight.toFixed(4)}` : rule.weight.toFixed(4)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Local Sample Raw Feature Values */}
          {shapData.instance_explanation && (
            <div
              style={{
                background: '#1e293b',
                borderRadius: '16px',
                border: '1px solid #334155',
                padding: '24px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: '0 0 16px' }}>
                Sample #{instanceIdx} Raw Features & SHAP Waterfall Contributions
              </h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                  gap: '12px'
                }}
              >
                {(shapData.waterfall || []).map(item => (
                  <div
                    key={item.feature}
                    style={{
                      background: '#0f172a',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #334155',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>
                      {item.feature}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', margin: '4px 0' }}>
                      {item.feature_value}
                    </div>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: item.shap_value >= 0 ? '#10b981' : '#ef4444'
                      }}
                    >
                      SHAP: {item.shap_value >= 0 ? `+${item.shap_value.toFixed(3)}` : item.shap_value.toFixed(3)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. PROCEED TO STEP 6 (EXPORT) CTA */}
      {onComplete && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
          <div style={{ fontSize: '13px', color: '#64748b' }}>
            Explanations computed with complete fold-isolated pipeline state.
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
            Proceed to Export & Reports →
          </button>
        </div>
      )}
    </div>
  )
}

export default XAIPanel
