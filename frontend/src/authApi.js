const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8013').replace(/\/$/, '')
export { API_BASE }

const API_FALLBACKS = [...new Set([
  API_BASE,
  'http://127.0.0.1:8013',
  'http://127.0.0.1:8000',
])]

const fetchApi = async (path, options) => {
  let lastError = null
  for (const base of API_FALLBACKS) {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 2500)
    try {
      const response = await fetch(`${base}${path}`, {
        ...options,
        signal: controller.signal,
      })
      window.clearTimeout(timeout)
      return { response, base }
    } catch (error) {
      window.clearTimeout(timeout)
      lastError = error
    }
  }
  throw lastError || new Error('Unable to connect to the API service.')
}

const formatApiError = (data, fallback) => {
  if (typeof data?.detail === 'string') return data.detail
  if (Array.isArray(data?.detail)) {
    return data.detail
      .map((item) => item?.msg || item?.detail || (typeof item === 'string' ? item : ''))
      .filter(Boolean)
      .join(' ')
  }
  if (data?.detail && typeof data.detail === 'object') {
    return data.detail.msg || data.detail.message || fallback
  }
  if (typeof data?.message === 'string') return data.message
  if (typeof data?.error === 'string') return data.error
  return fallback
}

async function postAuth(path, payload) {
  let response
  try {
    const result = await fetchApi(`/api/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    response = result.response
  } catch {
    throw new Error(
      `Unable to connect to the authentication service at ${API_BASE || window.location.origin}. `
      + 'Start the FastAPI backend on port 8013, then reload this page.'
    )
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(formatApiError(data, 'Authentication request failed.'))
  return data
}

export const login = (credentials) => postAuth('login', credentials)
export const register = (details) => postAuth('register', details)

export const authorizedRequest = async (path, options = {}, token) => {
  let response
  try {
    const result = await fetchApi(path, {
      ...options,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
        ...(!(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      },
      credentials: 'include',
    })
    response = result.response
  } catch {
    throw new Error('Unable to connect to the API service.')
  }
  const data = await response.json().catch(() => ({}))
  if (response.status === 401) {
    localStorage.removeItem('eventora_session')
    window.dispatchEvent(new CustomEvent('eventora-session-expired'))
    throw new Error('Session expired. Please log in again.')
  }
  if (!response.ok) throw new Error(formatApiError(data, 'API request failed.'))
  return data
}
