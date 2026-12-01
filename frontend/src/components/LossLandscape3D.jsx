import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { getLossLandscape } from '../api/client'

// Colormap: Deep Indigo -> Blue -> Cyan -> Emerald -> Gold
function getScoreColor(val, minVal, maxVal) {
  const range = maxVal - minVal || 1e-6
  const t = Math.max(0, Math.min(1, (val - minVal) / range))
  
  let r, g, b
  if (t < 0.25) {
    const s = t / 0.25
    r = Math.round(49 + s * (37 - 49))
    g = Math.round(46 + s * (99 - 46))
    b = Math.round(129 + s * (235 - 129))
  } else if (t < 0.5) {
    const s = (t - 0.25) / 0.25
    r = Math.round(37 + s * (6 - 37))
    g = Math.round(99 + s * (182 - 99))
    b = Math.round(235 + s * (212 - 235))
  } else if (t < 0.75) {
    const s = (t - 0.5) / 0.25
    r = Math.round(6 + s * (16 - 6))
    g = Math.round(182 + s * (185 - 182))
    b = Math.round(212 + s * (129 - 212))
  } else {
    const s = (t - 0.75) / 0.25
    r = Math.round(16 + s * (251 - 16))
    g = Math.round(185 + s * (191 - 185))
    b = Math.round(129 + s * (36 - 129))
  }
  return new THREE.Color(`rgb(${r},${g},${b})`)
}

function formatParam(val) {
  if (typeof val === 'number') {
    return Number.isInteger(val) ? val.toString() : val.toFixed(4)
  }
  return String(val)
}

function LossLandscape3D({
  datasetId,
  targetCol,
  activeModel,
  tuningResults,
  sliderParams,
  liveEvaluation
}) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const controlsRef = useRef(null)
  const animFrameIdRef = useRef(null)

  const [landscapeData, setLandscapeData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [hoveredPoint, setHoveredPoint] = useState(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

  // Interactive View Controls
  const [wireframe, setWireframe] = useState(true)
  const [showOptunaTrials, setShowOptunaTrials] = useState(true)
  const [autoRotate, setAutoRotate] = useState(false)
  const [selectedParamX, setSelectedParamX] = useState(null)
  const [selectedParamY, setSelectedParamY] = useState(null)

  // Fetch landscape evaluations from backend
  const fetchLandscape = useCallback(async () => {
    if (!datasetId || !activeModel) return
    setLoading(true)
    setError(null)
    setHoveredPoint(null)

    // Extract Optuna trials if available for this model
    const trialList = tuningResults?.tuning_results?.find(r => r.model_name === activeModel)?.trial_history || []

    const res = await getLossLandscape(
      datasetId,
      targetCol,
      activeModel,
      selectedParamX,
      selectedParamY,
      null,
      trialList
    )

    if (res && res.status === 'ok') {
      setLandscapeData(res)
      if (res.param_x && !selectedParamX) setSelectedParamX(res.param_x)
      if (res.param_y && !selectedParamY) setSelectedParamY(res.param_y)
    } else {
      setError(res?.message || 'Failed to compute hyperparameter loss landscape')
    }
    setLoading(false)
  }, [datasetId, targetCol, activeModel, selectedParamX, selectedParamY, tuningResults])

  useEffect(() => {
    fetchLandscape()
  }, [fetchLandscape])

  // Reset axes selection when model changes
  useEffect(() => {
    setSelectedParamX(null)
    setSelectedParamY(null)
  }, [activeModel])

  // Setup Three.js WebGL Scene
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !landscapeData || !landscapeData.tunable) return

    const container = containerRef.current
    const canvas = canvasRef.current
    const width = container.clientWidth || 700
    const height = 480

    // Scene & Camera
    const scene = new THREE.Scene()
    sceneRef.current = scene
    scene.background = new THREE.Color(0x0f172a) // Slate 900

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
    camera.position.set(13, 11, 14)

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement)
    controlsRef.current = controls
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.maxPolarAngle = Math.PI / 2 + 0.1
    controls.minDistance = 5
    controls.maxDistance = 40
    controls.target.set(0, 1.0, 0)
    controls.autoRotate = autoRotate
    controls.autoRotateSpeed = 1.2

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75)
    scene.add(ambientLight)

    const dirLight1 = new THREE.DirectionalLight(0x60a5fa, 1.4)
    dirLight1.position.set(12, 18, 12)
    scene.add(dirLight1)

    const dirLight2 = new THREE.DirectionalLight(0xa855f7, 0.8)
    dirLight2.position.set(-10, -5, -10)
    scene.add(dirLight2)

    // Floor Grid Helper
    const gridHelper = new THREE.GridHelper(10, 10, 0x334155, 0x1e293b)
    gridHelper.position.y = -1.5
    scene.add(gridHelper)

    // ----------------------------------------------------
    // BUILD 3D LOSS LANDSCAPE SURFACE MESH
    // ----------------------------------------------------
    const { x_values, y_values, surface_matrix, min_score, max_score } = landscapeData
    const numX = x_values.length
    const numY = y_values.length

    const interactiveObjects = []

    if (numX > 1 && numY > 1 && surface_matrix?.length === numX) {
      const geom = new THREE.BufferGeometry()
      const positions = []
      const colors = []
      const indices = []

      const spanX = 8.0
      const spanZ = 8.0
      const spanY = 3.2 // Max vertical relief

      const scoreRange = max_score - min_score || 1e-5

      // Generate Vertices
      for (let i = 0; i < numX; i++) {
        for (let j = 0; j < numY; j++) {
          const xPos = ((i / (numX - 1)) - 0.5) * spanX
          const zPos = ((j / (numY - 1)) - 0.5) * spanZ
          const score = surface_matrix[i][j]
          const normScore = (score - min_score) / scoreRange
          const yPos = -1.2 + normScore * spanY

          positions.push(xPos, yPos, zPos)

          const color = getScoreColor(score, min_score, max_score)
          colors.push(color.r, color.g, color.b)

          // Add interactive marker sphere for each evaluated grid point
          const sphereGeom = new THREE.SphereGeometry(0.13, 16, 16)
          const sphereMat = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.3,
            roughness: 0.3
          })
          const sphere = new THREE.Mesh(sphereGeom, sphereMat)
          sphere.position.set(xPos, yPos, zPos)
          sphere.userData = {
            type: 'grid',
            x: x_values[i],
            y: y_values[j],
            score: score,
            paramX: landscapeData.param_x,
            paramY: landscapeData.param_y,
            labelX: landscapeData.label_x,
            labelY: landscapeData.label_y,
            metricName: landscapeData.metric_name,
            isBest: (score === max_score)
          }
          scene.add(sphere)
          interactiveObjects.push(sphere)
        }
      }

      // Generate Quad Indices (2 Triangles per cell)
      for (let i = 0; i < numX - 1; i++) {
        for (let j = 0; j < numY - 1; j++) {
          const a = i * numY + j
          const b = (i + 1) * numY + j
          const c = i * numY + (j + 1)
          const d = (i + 1) * numY + (j + 1)

          indices.push(a, b, c)
          indices.push(c, b, d)
        }
      }

      geom.setIndex(indices)
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      geom.computeVertexNormals()

      // Surface Material
      const surfaceMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.35,
        metalness: 0.15,
        wireframe: false
      })
      const surfaceMesh = new THREE.Mesh(geom, surfaceMat)
      scene.add(surfaceMesh)

      // Wireframe overlay for topographic clarity
      if (wireframe) {
        const wireframeGeom = new THREE.WireframeGeometry(geom)
        const wireframeMat = new THREE.LineBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.18
        })
        const wireframeLines = new THREE.LineSegments(wireframeGeom, wireframeMat)
        scene.add(wireframeLines)
      }

      // ----------------------------------------------------
      // OPTUNA TRIAL TRAJECTORY OVERLAY
      // ----------------------------------------------------
      if (showOptunaTrials && landscapeData.optuna_trials?.length > 0) {
        const trialPoints = []
        const minX = Math.min(...x_values)
        const maxX = Math.max(...x_values) || 1
        const minY = Math.min(...y_values)
        const maxY = Math.max(...y_values) || 1

        landscapeData.optuna_trials.forEach(trial => {
          const normX = ((trial.x - minX) / (maxX - minX || 1) - 0.5) * spanX
          const normZ = ((trial.y - minY) / (maxY - minY || 1) - 0.5) * spanZ
          const normY = -1.2 + ((trial.score - min_score) / scoreRange) * spanY + 0.12 // slight elevation

          const trialGeom = new THREE.SphereGeometry(0.2, 16, 16)
          const trialMat = new THREE.MeshStandardMaterial({
            color: trial.is_best ? 0x10b981 : 0xf59e0b,
            emissive: trial.is_best ? 0x10b981 : 0xf59e0b,
            emissiveIntensity: 0.6,
            roughness: 0.2
          })
          const trialMesh = new THREE.Mesh(trialGeom, trialMat)
          trialMesh.position.set(normX, normY, normZ)
          trialMesh.userData = {
            type: 'optuna',
            trialNumber: trial.trial_number,
            x: trial.x,
            y: trial.y,
            score: trial.score,
            paramX: landscapeData.param_x,
            paramY: landscapeData.param_y,
            labelX: landscapeData.label_x,
            labelY: landscapeData.label_y,
            metricName: landscapeData.metric_name,
            isBest: trial.is_best
          }
          scene.add(trialMesh)
          interactiveObjects.push(trialMesh)
          trialPoints.push(new THREE.Vector3(normX, normY, normZ))
        })

        // Connect Optuna trajectory with glowing spline
        if (trialPoints.length > 1) {
          const curve = new THREE.CatmullRomCurve3(trialPoints)
          const curvePoints = curve.getPoints(trialPoints.length * 5)
          const lineGeom = new THREE.BufferGeometry().setFromPoints(curvePoints)
          const lineMat = new THREE.LineBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.45
          })
          const trajectoryLine = new THREE.Line(lineGeom, lineMat)
          scene.add(trajectoryLine)
        }
      }

      // ----------------------------------------------------
      // CURRENT SLIDER POSITION BEACON
      // ----------------------------------------------------
      if (sliderParams && landscapeData.param_x in sliderParams && landscapeData.param_y in sliderParams) {
        const sx = sliderParams[landscapeData.param_x]
        const sy = sliderParams[landscapeData.param_y]
        const minX = Math.min(...x_values)
        const maxX = Math.max(...x_values) || 1
        const minY = Math.min(...y_values)
        const maxY = Math.max(...y_values) || 1

        const sScore = liveEvaluation?.cv_score || landscapeData.best_point?.score || min_score
        const beaconX = ((sx - minX) / (maxX - minX || 1) - 0.5) * spanX
        const beaconZ = ((sy - minY) / (maxY - minY || 1) - 0.5) * spanZ
        const beaconY = -1.2 + ((sScore - min_score) / scoreRange) * spanY + 0.2

        const beaconGeom = new THREE.ConeGeometry(0.24, 0.6, 16)
        beaconGeom.rotateX(Math.PI)
        const beaconMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.8
        })
        const beacon = new THREE.Mesh(beaconGeom, beaconMat)
        beacon.position.set(beaconX, beaconY + 0.35, beaconZ)
        scene.add(beacon)
      }
    }

    // ----------------------------------------------------
    // RAYCASTER FOR HOVER TOOLTIP DETAILS
    // ----------------------------------------------------
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()

    const handleMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObjects(interactiveObjects, false)

      if (intersects.length > 0) {
        const hit = intersects[0].object
        setHoveredPoint(hit.userData)
        setTooltipPos({
          x: event.clientX - rect.left + 16,
          y: event.clientY - rect.top + 16
        })
      } else {
        setHoveredPoint(null)
      }
    }

    canvas.addEventListener('mousemove', handleMouseMove)

    // Animation Loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate)
      controls.autoRotate = autoRotate
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // Resize handler
    const handleResize = () => {
      if (!containerRef.current) return
      const newWidth = containerRef.current.clientWidth || 700
      camera.aspect = newWidth / height
      camera.updateProjectionMatrix()
      renderer.setSize(newWidth, height)
    }
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current)
      canvas.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('resize', handleResize)
      controls.dispose()
      renderer.dispose()
    }
  }, [landscapeData, wireframe, showOptunaTrials, autoRotate, sliderParams, liveEvaluation])

  // Reset Camera View
  const handleResetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset()
    }
  }

  // Non-tunable model state (e.g. Linear Regression)
  if (landscapeData && !landscapeData.tunable) {
    return (
      <div
        style={{
          background: '#1e293b',
          borderRadius: '16px',
          border: '1px solid #334155',
          padding: '32px',
          color: '#f8fafc',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          textAlign: 'center'
        }}
      >
        <div style={{ fontSize: '36px', marginBottom: '12px', color: '#60a5fa' }}>ℹ</div>
        <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0' }}>
          Linear Regression Has No Hyperparameter Surface
        </h3>
        <p style={{ color: '#94a3b8', fontSize: '14px', maxWidth: '520px', margin: '0 auto 16px' }}>
          Linear Regression finds an exact closed-form analytical solution via Ordinary Least Squares (OLS) without tunable regularization or tree depth hyperparameters.
        </p>
        <div style={{ fontSize: '13px', color: '#cbd5e1' }}>
          Select <strong>Decision Tree</strong>, <strong>Random Forest</strong>, or <strong>SVM</strong> to explore interactive 3D loss topography.
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        background: '#1e293b',
        borderRadius: '16px',
        border: '1px solid #334155',
        padding: '24px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
        color: '#f8fafc',
        position: 'relative'
      }}
    >
      {/* HEADER & CONTROLS */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: '#f8fafc' }}>
              3D Hyperparameter Loss & Performance Landscape
            </h3>
            <span style={{ fontSize: '11px', background: 'rgba(59,130,246,0.2)', color: '#60a5fa', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
              Leak-Free 5-Fold CV
            </span>
            <span style={{ fontSize: '11px', background: 'rgba(16,185,129,0.2)', color: '#10b981', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
              Zero Synthetic Data
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            Interactive WebGL surface of actual measured performance across hyperparameter combinations. Rotate (click & drag), Pan (right-click & drag), and Zoom (scroll).
          </p>
        </div>

        {/* AXES DROPDOWNS & VIEW TOGGLES */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Axis X Selector */}
          {landscapeData?.available_axes?.length > 2 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>X:</span>
              <select
                value={selectedParamX || landscapeData?.param_x || ''}
                onChange={(e) => setSelectedParamX(e.target.value)}
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  fontSize: '12px'
                }}
              >
                {landscapeData.available_axes.map(ax => (
                  <option key={ax.name} value={ax.name}>{ax.label}</option>
                ))}
              </select>
            </div>
          )}

          {/* Axis Y Selector */}
          {landscapeData?.available_axes?.length > 2 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>Y:</span>
              <select
                value={selectedParamY || landscapeData?.param_y || ''}
                onChange={(e) => setSelectedParamY(e.target.value)}
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  fontSize: '12px'
                }}
              >
                {landscapeData.available_axes.map(ax => (
                  <option key={ax.name} value={ax.name}>{ax.label}</option>
                ))}
              </select>
            </div>
          )}

          {/* Wireframe toggle */}
          <button
            onClick={() => setWireframe(!wireframe)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #334155',
              background: wireframe ? '#3b82f6' : '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
              cursor: 'pointer',
              fontWeight: 500
            }}
          >
            {wireframe ? 'Wireframe: ON' : 'Wireframe: OFF'}
          </button>

          {/* Optuna overlay toggle */}
          <button
            onClick={() => setShowOptunaTrials(!showOptunaTrials)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #334155',
              background: showOptunaTrials ? '#f59e0b' : '#0f172a',
              color: showOptunaTrials ? '#0f172a' : '#f8fafc',
              fontSize: '12px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            {showOptunaTrials ? 'Optuna Trials: ON' : 'Optuna Trials: OFF'}
          </button>

          {/* Auto rotate toggle */}
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #334155',
              background: autoRotate ? '#10b981' : '#0f172a',
              color: autoRotate ? '#0f172a' : '#f8fafc',
              fontSize: '12px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            {autoRotate ? 'Auto-Rotate: ON' : 'Auto-Rotate'}
          </button>

          {/* Reset Camera */}
          <button
            onClick={handleResetCamera}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #334155',
              background: '#0f172a',
              color: '#94a3b8',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            Reset View
          </button>
        </div>
      </div>

      {/* METRIC PILLS & AXIS BADGES */}
      {landscapeData && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
          <div style={{ background: '#0f172a', padding: '6px 12px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px' }}>
            <span style={{ color: '#94a3b8' }}>X-Axis:</span> <strong style={{ color: '#60a5fa' }}>{landscapeData.label_x}</strong> [{formatParam(landscapeData.x_values[0])} → {formatParam(landscapeData.x_values[landscapeData.x_values.length - 1])}]
          </div>
          <div style={{ background: '#0f172a', padding: '6px 12px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px' }}>
            <span style={{ color: '#94a3b8' }}>Y-Axis:</span> <strong style={{ color: '#a855f7' }}>{landscapeData.label_y}</strong> [{formatParam(landscapeData.y_values[0])} → {formatParam(landscapeData.y_values[landscapeData.y_values.length - 1])}]
          </div>
          <div style={{ background: '#0f172a', padding: '6px 12px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px' }}>
            <span style={{ color: '#94a3b8' }}>Z-Axis (Score):</span> <strong style={{ color: '#10b981' }}>{landscapeData.metric_name}</strong> [{(landscapeData.min_score * 100).toFixed(1)}% → {(landscapeData.max_score * 100).toFixed(1)}%]
          </div>
          <div style={{ background: '#0f172a', padding: '6px 12px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px' }}>
            <span style={{ color: '#94a3b8' }}>Evaluated Grid Points:</span> <strong>{landscapeData.total_evaluations}</strong>
          </div>
          {landscapeData.best_point && (
            <div style={{ background: 'rgba(16,185,129,0.1)', padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(16,185,129,0.3)', fontSize: '12px', color: '#10b981' }}>
              ★ Surface Peak: <strong>{(landscapeData.max_score * 100).toFixed(2)}%</strong> ({landscapeData.param_x}: {formatParam(landscapeData.best_point.x)}, {landscapeData.param_y}: {formatParam(landscapeData.best_point.y)})
            </div>
          )}
        </div>
      )}

      {/* 3D CANVAS CONTAINER */}
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '480px',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #334155',
          background: '#0f172a'
        }}
      >
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', cursor: 'grab' }} />

        {/* LOADING OVERLAY */}
        {loading && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15,23,42,0.85)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              zIndex: 10
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                border: '3px solid #1e293b',
                borderTop: '3px solid #3b82f6',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
              }}
            />
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
              Evaluating 5-Fold Cross Validation Grid on Training Data...
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
              Measuring true model performance across hyperparameter coordinates without data leakage.
            </div>
          </div>
        )}

        {/* ERROR OVERLAY */}
        {error && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: '#1e293b',
              padding: '24px',
              borderRadius: '12px',
              border: '1px solid #ef4444',
              textAlign: 'center',
              zIndex: 10
            }}
          >
            <div style={{ color: '#ef4444', fontSize: '24px', marginBottom: '8px' }}>⚠</div>
            <div style={{ fontSize: '14px', color: '#fca5a5', marginBottom: '12px' }}>{error}</div>
            <button
              onClick={fetchLandscape}
              style={{
                padding: '6px 16px',
                borderRadius: '6px',
                border: 'none',
                background: '#3b82f6',
                color: 'white',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Retry Evaluation
            </button>
          </div>
        )}

        {/* HOVER TOOLTIP */}
        {hoveredPoint && (
          <div
            style={{
              position: 'absolute',
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y}px`,
              background: 'rgba(15,23,42,0.95)',
              border: '1px solid #475569',
              borderRadius: '8px',
              padding: '10px 14px',
              color: '#f8fafc',
              fontSize: '12px',
              pointerEvents: 'none',
              boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
              zIndex: 20,
              minWidth: '180px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  background: hoveredPoint.type === 'optuna' ? 'rgba(245,158,11,0.2)' : 'rgba(59,130,246,0.2)',
                  color: hoveredPoint.type === 'optuna' ? '#f59e0b' : '#60a5fa'
                }}
              >
                {hoveredPoint.type === 'optuna' ? `Optuna Trial #${hoveredPoint.trialNumber}` : 'Grid Evaluation'}
              </span>
              {hoveredPoint.isBest && (
                <span style={{ fontSize: '10px', color: '#10b981', fontWeight: 700 }}>★ OPTIMAL</span>
              )}
            </div>
            <div style={{ margin: '3px 0' }}>
              <span style={{ color: '#94a3b8' }}>{hoveredPoint.labelX || hoveredPoint.paramX}:</span>{' '}
              <strong>{formatParam(hoveredPoint.x)}</strong>
            </div>
            <div style={{ margin: '3px 0' }}>
              <span style={{ color: '#94a3b8' }}>{hoveredPoint.labelY || hoveredPoint.paramY}:</span>{' '}
              <strong>{formatParam(hoveredPoint.y)}</strong>
            </div>
            <div style={{ margin: '4px 0 0', paddingTop: '4px', borderTop: '1px solid #334155' }}>
              <span style={{ color: '#94a3b8' }}>Measured {hoveredPoint.metricName}:</span>{' '}
              <strong style={{ color: '#10b981', fontSize: '13px' }}>
                {(hoveredPoint.score * 100).toFixed(2)}%
              </strong>
            </div>
          </div>
        )}

        {/* 3D LEGEND OVERLAY */}
        <div
          style={{
            position: 'absolute',
            bottom: '12px',
            right: '12px',
            background: 'rgba(15,23,42,0.85)',
            border: '1px solid #334155',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '11px',
            color: '#94a3b8',
            pointerEvents: 'none'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#60a5fa' }} />
            <span>Blue/Cyan = Base Performance</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />
            <span>Green/Gold = High Score Peak</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }} />
            <span>Amber Diamonds = Optuna Trial Path</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '8px', height: '8px', background: '#38bdf8' }} />
            <span>Cyan Marker = Current Slider Value</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LossLandscape3D