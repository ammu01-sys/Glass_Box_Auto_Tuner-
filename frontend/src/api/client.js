import axios from 'axios'

const API_BASE = 'http://localhost:8000'
const api = axios.create({ baseURL: API_BASE })

// Attach auth token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('glassbox_auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function checkHealth() {
  try {
    const r = await api.get('/health')
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function uploadDataset(file) {
  try {
    const form = new FormData()
    form.append('file', file)
    const r = await api.post('/api/upload', form)
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function loadDemoDataset(datasetName = 'titanic') {
  try {
    const r = await api.post(`/api/upload/demo?dataset_name=${datasetName}`)
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function preprocessDataset(datasetId, targetCol) {
  try {
    const r = await api.post('/api/preprocess', {
      dataset_id: datasetId,
      target_col: targetCol
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function getEDA(datasetId, targetCol) {
  try {
    const r = await api.get(`/api/eda/${datasetId}`, {
      params: { target_col: targetCol }
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function trainModels(datasetId, targetCol) {
  try {
    const r = await api.post('/api/train', {
      dataset_id: datasetId,
      target_col: targetCol
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function tuneModels(datasetId, targetCol, nTrials = 25) {
  try {
    const r = await api.post('/api/tune', {
      dataset_id: datasetId,
      target_col: targetCol,
      n_trials: nTrials
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function quickTune(datasetId, targetCol, modelName, params) {
  try {
    const r = await api.post('/api/tune/quick-tune', {
      dataset_id: datasetId,
      target_col: targetCol,
      model_name: modelName,
      params: params
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function getLossLandscape(datasetId, targetCol, modelName, paramX = null, paramY = null, fixedParams = null, optunaTrials = null) {
  try {
    const payload = {
      dataset_id: datasetId,
      target_col: targetCol,
      model_name: modelName
    }
    if (paramX) payload.param_x = paramX
    if (paramY) payload.param_y = paramY
    if (fixedParams) payload.fixed_params = fixedParams
    if (optunaTrials) payload.optuna_trials = optunaTrials
    const r = await api.post('/api/tune/loss-landscape', payload)
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function getExplanation(datasetId, targetCol, instanceIdx = 0) {
  try {
    const r = await api.get(`/api/explain/${datasetId}`, {
      params: { target_col: targetCol, instance_idx: instanceIdx }
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

// --- Session Persistence & Project History ---

export async function getSessionState(datasetId, targetCol = null) {
  try {
    const r = await api.get(`/api/session/${datasetId}/state`, {
      params: targetCol ? { target_col: targetCol } : {}
    })
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export async function getSessionStats() {
  try {
    const r = await api.get('/api/session/stats')
    return r.data
  } catch (e) {
    return { status: 'error', sessions: 0, datasets: 0, models: 0 }
  }
}

export async function getSessionHistory() {
  try {
    const r = await api.get('/api/session/history')
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message, history: [] }
  }
}

export async function deleteSessionHistoryItem(datasetId) {
  try {
    const r = await api.delete(`/api/session/${datasetId}`)
    return r.data
  } catch (e) {
    return { status: 'error', message: e.response?.data?.detail || e.message }
  }
}

export async function clearAllSessionHistory() {
  try {
    const r = await api.delete('/api/session/history/clear')
    return r.data
  } catch (e) {
    return { status: 'error', message: e.response?.data?.detail || e.message }
  }
}

// --- Support & Contact Inquiries ---

export async function sendSupportInquiry({ name, email, subject, message }) {
  try {
    const r = await api.post('/api/support/send', {
      name,
      email,
      subject,
      message
    })
    return r.data
  } catch (e) {
    return {
      status: 'error',
      message: e.response?.data?.detail || e.message || 'Failed to submit inquiry'
    }
  }
}

// --- User Authentication ---

export async function authRegister(email, password, fullName = '') {
  try {
    const r = await api.post('/api/auth/register', {
      email,
      password,
      full_name: fullName
    })
    return r.data
  } catch (e) {
    const errorMsg = e.response?.data?.detail || e.message
    return { status: 'error', message: errorMsg }
  }
}

export async function authLogin(email, password) {
  try {
    const r = await api.post('/api/auth/login', {
      email,
      password
    })
    return r.data
  } catch (e) {
    const errorMsg = e.response?.data?.detail || e.message
    return { status: 'error', message: errorMsg }
  }
}

export async function authGoogle(email = 'b-28168@student.usa.edu.pk', fullName = 'Amna Ahmad') {
  try {
    const r = await api.post('/api/auth/google', {
      email,
      full_name: fullName
    })
    return r.data
  } catch (e) {
    const errorMsg = e.response?.data?.detail || e.message
    return { status: 'error', message: errorMsg }
  }
}

export async function authGetMe() {
  try {
    const r = await api.get('/api/auth/me')
    return r.data
  } catch (e) {
    return { status: 'error', message: e.message }
  }
}

export function getExportZipUrl(datasetId, targetCol) {
  return `${API_BASE}/api/export/${datasetId}/zip?target_col=${targetCol}`
}

export function getReportUrl(datasetId, targetCol, format = 'excel') {
  return `${API_BASE}/api/export/${datasetId}/report?target_col=${targetCol}&format=${format}`
}
