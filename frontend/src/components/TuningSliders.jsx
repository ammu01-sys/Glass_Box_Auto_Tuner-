import React, { useState, useEffect, useCallback } from 'react'
import { tuneModels, quickTune } from '../api/client'
import LossLandscape3D from './LossLandscape3D'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const MODEL_NAMES = {
  logistic_regression: 'Logistic Regression',
  random_forest: 'Random Forest',
  decision_tree: 'Decision Tree',
  svm: 'Support Vector Machine (SVM)',
  linear_regression: 'Linear Regression'
}

function formatModelName(name) {
  if (!name) return 'Model'
  return MODEL_NAMES[name] || name.replace(/_/g, ' ').toUpperCase()
}

// Default slider bounds per model
const SLIDER_CONFIGS = {
  logistic_regression: [
    { name: 'C', label: 'Regularization Strength (C)', min: 0.01, max: 10.0, step: 0.01, isFloat: true },
    { name: 'max_iter', label: 'Max Iterations', min: 100, max: 1000, step: 50, isFloat: false }
  ],
  random_forest: [
    { name: 'n_estimators', label: 'Number of Trees (n_estimators)', min: 10, max: 300, step: 10, isFloat: false },
    { name: 'max_depth', label: 'Max Depth', min: 2, max: 20, step: 1, isFloat: false },
    { name: 'min_samples_split', label: 'Min Samples Split', min: 2, max: 10, step: 1, isFloat: false }
  ],
  decision_tree: [
    { name: 'max_depth', label: 'Max Tree Depth', min: 1, max: 20, step: 1, isFloat: false },
    { name: 'min_samples_split', label: 'Min Samples Split', min: 2, max: 10, step: 1, isFloat: false }
  ],
  svm: [
    { name: 'C', label: 'Penalty Parameter (C)', min: 0.01, max: 10.0, step: 0.05, isFloat: true },
    { name: 'gamma', label: 'Kernel Coefficient (gamma)', min: 0.001, max: 1.0, step: 0.01, isFloat: true }
  ],
  decision_tree_regressor: [
    { name: 'max_depth', label: 'Max Tree Depth', min: 1, max: 20, step: 1, isFloat: false },
    { name: 'min_samples_split', label: 'Min Samples Split', min: 2, max: 10, step: 1, isFloat: false }
  ]
}

function TuningSliders({
  datasetId,
  targetCol,
  bestModel,
  tuningResults,
  setTuningResults,
  onComplete
}) {
  const [loading, setLoading] = useState(!tuningResults)
  const [error, setError] = useState(null)
  const [activeModel, setActiveModel] = useState(bestModel || 'logistic_regression')
  
  // Real-time slider states
  const [sliderParams, setSliderParams] = useState({})
  const [liveEvaluation, setLiveEvaluation] = useState(null)
  const [isEvaluating, setIsEvaluating] = useState(false)

  // Run Optuna tuning if not yet completed
  useEffect(() => {
    async function runAutoTune() {
      if (!tuningResults && datasetId) {
        setLoading(true)
        setError(null)
        const res = await tuneModels(datasetId, targetCol, 10)
        if (res && res.status === 'ok' && res.tuning_results) {
          setTuningResults(res)
          const primaryTuned = res.tuning_results[0]
          if (primaryTuned) {
            setActiveModel(primaryTuned.model_name)
            setSliderParams(primaryTuned.best_params || {})
          }
        } else {
          setError(res?.message || 'Hyperparameter optimization failed')
        }
        setLoading(false)
      } else if (tuningResults) {
        setLoading(false)
        const currentSummary = (tuningResults.tuning_results || []).find(r => r.model_name === activeModel) || tuningResults.tuning_results?.[0]
        if (currentSummary && Object.keys(sliderParams).length === 0) {
          setSliderParams(currentSummary.best_params || {})
        }
      }
    }
    runAutoTune()
  }, [datasetId, targetCol, tuningResults, setTuningResults, activeModel])

  // Get active model summary & trials
  const resultsList = tuningResults?.tuning_results || []
  const currentResult = resultsList.find(r => r.model_name === activeModel) || resultsList[0]

  // Sync initial slider values when switching models
  useEffect(() => {
    if (currentResult && currentResult.best_params) {
      setSliderParams(prev => ({
        ...currentResult.best_params,
        ...prev
      }))
    }
  }, [currentResult])

  // Debounced Quick-Tune evaluation for Real-Time Sliders
  const executeQuickTune = useCallback(
    async (paramsToEvaluate) => {
      if (!datasetId || !activeModel || Object.keys(paramsToEvaluate).length === 0) return
      setIsEvaluating(true)
      const res = await quickTune(datasetId, targetCol, activeModel, paramsToEvaluate)
      if (res && res.status === 'ok') {
        setLiveEvaluation(res)
      }
      setIsEvaluating(false)
    },
    [datasetId, targetCol, activeModel]
  )

  const handleSliderChange = (name, val) => {
    const nextParams = { ...sliderParams, [name]: val }
    setSliderParams(nextParams)

    // Debounce 250ms
    if (window._tuneDebounce) clearTimeout(window._tuneDebounce)
    window._tuneDebounce = setTimeout(() => {
      executeQuickTune(nextParams)
    }, 250)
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
          Running Bayesian Hyperparameter Optimization...
        </h3>
        <p style={{ color: '#94a3b8', fontSize: '14px', maxWidth: '520px', margin: '0 auto 16px' }}>
          Optuna TPE Sampler is exploring optimal hyperparameter combinations across 5-fold cross validation without data leakage.
        </p>
        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', textAlign: 'left', background: '#0f172a', padding: '12px 20px', borderRadius: '8px', border: '1px solid #334155' }}>
          <div style={{ fontSize: '12px', color: '#10b981' }}>✓ Pipeline: ColumnTransformer + Imputer + Scaler inside each fold</div>
          <div style={{ fontSize: '12px', color: '#60a5fa' }}>• Sampling tree depths, regularization terms, and estimators...</div>
        </div>
      </div>
    )
  }

  if (error || !currentResult) {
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
          Optimization Error
        </h3>
        <p style={{ color: '#fca5a5', fontSize: '14px', marginBottom: '20px' }}>
          {error || 'No hyperparameter search results returned. Please ensure models are trained first.'}
        </p>
        <button
          onClick={async () => {
            if (datasetId) {
              setLoading(true)
              setError(null)
              const res = await tuneModels(datasetId, targetCol, 20)
              if (res && res.status === 'ok') {
                setTuningResults(res)
              } else {
                setError(res?.message || 'Tuning retry failed')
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
          Retry Hyperparameter Search
        </button>
      </div>
    )
  }

  // Calculate scores
  const baselinePct = (currentResult.baseline_score * 100).toFixed(2)
  const bestPct = (currentResult.best_score * 100).toFixed(2)
  const livePct = liveEvaluation ? (liveEvaluation.cv_score * 100).toFixed(2) : bestPct
  const improvement = (parseFloat(bestPct) - parseFloat(baselinePct)).toFixed(2)

  // Optimization history chart data
  const history = currentResult.trial_history || []
  const chartLabels = history.map(t => `Trial ${t.trial_number}`)
  const chartScores = history.map(t => (t.score * 100).toFixed(2))

  const historyChartData = {
    labels: chartLabels,
    datasets: [
      {
        label: 'Trial Accuracy (%)',
        data: chartScores,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointBackgroundColor: history.map(t => 
          (t.score * 100).toFixed(2) === bestPct ? '#10b981' : '#3b82f6'
        ),
        pointRadius: history.map(t => 
          (t.score * 100).toFixed(2) === bestPct ? 6 : 3
        )
      }
    ]
  }

  const historyChartOptions = {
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
          label: (ctx) => `Score: ${ctx.raw}%`
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8', font: { size: 10 }, maxTicksLimit: 15 },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
      },
      y: {
        ticks: { color: '#94a3b8', font: { size: 11 }, callback: (v) => `${v}%` },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
      }
    }
  }

  const activeSliders = SLIDER_CONFIGS[activeModel] || [
    { name: 'max_depth', label: 'Max Depth', min: 2, max: 20, step: 1, isFloat: false },
    { name: 'n_estimators', label: 'Estimators', min: 10, max: 200, step: 10, isFloat: false }
  ]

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
      {/* 1. TOP HERO: BASELINE VS TUNED COMPARISON */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))',
          borderRadius: '16px',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          padding: '28px 32px',
          boxShadow: '0 10px 40px rgba(59, 130, 246, 0.08)',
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
                background: 'rgba(59, 130, 246, 0.15)',
                color: '#60a5fa',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 700,
                border: '1px solid rgba(59, 130, 246, 0.3)'
              }}
            >
              ⚙️ Hyperparameter Auto-Tuner
            </span>

            {/* Model Switcher if multiple models tuned */}
            {resultsList.length > 1 && (
              <select
                value={activeModel}
                onChange={(e) => setActiveModel(e.target.value)}
                style={{
                  background: '#0f172a',
                  border: '1px solid #334155',
                  color: '#f8fafc',
                  borderRadius: '8px',
                  padding: '4px 10px',
                  fontSize: '12px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                {resultsList.map(r => (
                  <option key={r.model_name} value={r.model_name}>
                    {formatModelName(r.model_name)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#f8fafc', margin: '4px 0' }}>
            {formatModelName(activeModel)} Optimization
          </h2>

          <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>
            Bayesian search evaluated {currentResult.trial_count || 20} trials using 5-Fold Cross-Validation.
          </p>
        </div>

        {/* Score comparison pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Baseline */}
          <div
            style={{
              background: '#0f172a',
              padding: '14px 20px',
              borderRadius: '12px',
              border: '1px solid #334155',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginBottom: '2px' }}>
              Baseline Score
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#94a3b8' }}>
              {baselinePct}%
            </div>
          </div>

          {/* Arrow */}
          <div style={{ fontSize: '20px', color: '#64748b' }}>➔</div>

          {/* Tuned Score */}
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.08)',
              padding: '14px 24px',
              borderRadius: '12px',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '11px', color: '#10b981', textTransform: 'uppercase', marginBottom: '2px', fontWeight: 600 }}>
              Tuned Score
            </div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#10b981' }}>
              {bestPct}%
            </div>
            {parseFloat(improvement) > 0 && (
              <div style={{ fontSize: '11px', color: '#10b981', fontWeight: 600, marginTop: '2px' }}>
                +{improvement}% Gain
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. REAL-TIME TUNING SLIDERS (INNOVATION 1) & LIVE METRICS */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px'
        }}
      >
        {/* Sliders Panel */}
        <div
          style={{
            background: '#1e293b',
            borderRadius: '16px',
            border: '1px solid #334155',
            padding: '24px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                Real-Time Hyperparameter Sliders
              </h3>
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 0' }}>
                Drag sliders to re-evaluate the model in sub-second time.
              </p>
            </div>
            {isEvaluating && (
              <span style={{ fontSize: '11px', color: '#60a5fa', background: 'rgba(59,130,246,0.1)', padding: '2px 8px', borderRadius: '10px' }}>
                Re-scoring...
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {activeSliders.map(slider => {
              const currentVal = sliderParams[slider.name] ?? slider.min
              return (
                <div key={slider.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                    <span style={{ color: '#f8fafc', fontWeight: 500 }}>{slider.label}</span>
                    <span style={{ color: '#60a5fa', fontWeight: 700, fontFamily: 'monospace' }}>
                      {slider.isFloat ? Number(currentVal).toFixed(3) : currentVal}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={currentVal}
                    onChange={(e) => handleSliderChange(slider.name, slider.isFloat ? parseFloat(e.target.value) : parseInt(e.target.value))}
                    style={{
                      width: '100%',
                      accentColor: '#3b82f6',
                      cursor: 'pointer'
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', marginTop: '2px' }}>
                    <span>{slider.min}</span>
                    <span>{slider.max}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Best Parameters Pill Badges */}
          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #334155' }}>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase' }}>
              Optimal Parameters Found by Optuna:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {Object.entries(currentResult.best_params || {}).map(([k, v]) => (
                <span
                  key={k}
                  style={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    padding: '4px 10px',
                    fontSize: '12px',
                    color: '#f8fafc'
                  }}
                >
                  <span style={{ color: '#94a3b8' }}>{k}:</span>{' '}
                  <strong style={{ color: '#10b981' }}>{typeof v === 'number' ? (v < 1 && v > 0 ? v.toFixed(4) : v) : String(v)}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Live Diagnostics Card */}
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
              Live Model Diagnostics
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div style={{ background: '#0f172a', padding: '12px', borderRadius: '10px', border: '1px solid #334155' }}>
                <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Current CV Score</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#60a5fa', marginTop: '4px' }}>
                  {livePct}%
                </div>
              </div>

              <div style={{ background: '#0f172a', padding: '12px', borderRadius: '10px', border: '1px solid #334155' }}>
                <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Train Score</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>
                  {liveEvaluation ? `${(liveEvaluation.train_score * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>
            </div>

            {/* Overfitting alert */}
            <div style={{ marginTop: '16px' }}>
              {liveEvaluation?.is_overfitting ? (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: 'rgba(239,68,68,0.1)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    color: '#ef4444',
                    fontSize: '12px'
                  }}
                >
                  ⚠ Overfitting detected with current slider configuration. Reduce tree depth or increase regularization.
                </div>
              ) : (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: 'rgba(16,185,129,0.1)',
                    border: '1px solid rgba(16,185,129,0.3)',
                    color: '#10b981',
                    fontSize: '12px'
                  }}
                >
                  ✓ Balanced generalization: validation fold score tracks closely with training performance.
                </div>
              )}
            </div>
          </div>

          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '16px' }}>
            * Evaluated with leak-free 5-fold cross validation.
          </div>
        </div>
      </div>

      {/* 3. 3D HYPERPARAMETER LOSS & PERFORMANCE LANDSCAPE */}
      <LossLandscape3D
        datasetId={datasetId}
        targetCol={targetCol}
        activeModel={activeModel}
        tuningResults={tuningResults}
        sliderParams={sliderParams}
        liveEvaluation={liveEvaluation}
      />

      {/* 4. OPTUNA TRIAL OPTIMIZATION HISTORY PLOT */}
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
            Optuna Bayesian Search Progression
          </h3>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            Objective trajectory across trials with highest validation score highlighted in green.
          </p>
        </div>

        <div style={{ height: '240px', width: '100%' }}>
          <Line data={historyChartData} options={historyChartOptions} />
        </div>
      </div>

      {/* 4. PROCEED TO EXPLAINABILITY CTA */}
      {onComplete && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
          <div style={{ fontSize: '13px', color: '#64748b' }}>
            Ready to generate global SHAP & local LIME explanations for <strong>{formatModelName(activeModel)}</strong>.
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
            Proceed to Explainability (SHAP & LIME) →
          </button>
        </div>
      )}
    </div>
  )
}

export default TuningSliders
