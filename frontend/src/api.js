// Code map: Shared frontend HTTP helpers and API request handling.
const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

// Read the current session token from browser storage.
export function getToken() { return localStorage.getItem('firewatch_token') }
// Persist the authentication token and public user profile after login.
export function setSession(token, user) {
  localStorage.setItem('firewatch_token', token)
  localStorage.setItem('firewatch_user', JSON.stringify(user))
}
// Remove the saved session when the user logs out.
export function clearSession() {
  localStorage.removeItem('firewatch_token')
  localStorage.removeItem('firewatch_user')
}
// Read the cached user profile for client-side navigation and display.
export function getUser() {
  try { return JSON.parse(localStorage.getItem('firewatch_user') || 'null') } catch { return null }
}
// Convert common API validation/error payloads into readable text.
function readableError(value) {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(readableError).filter(Boolean).join('; ')
  if (typeof value === 'object') {
    if (typeof value.message === 'string') return value.message
    if (typeof value.msg === 'string') return value.msg
    if (typeof value.detail === 'string' || typeof value.detail === 'object') return readableError(value.detail)
    return Object.entries(value).map(([key, item]) => {
      const message = readableError(item)
      return message ? `${key}: ${message}` : ''
    }).filter(Boolean).join('; ')
  }
  return ''
}

// Send an API request, attach authentication, parse the response, and raise useful errors.
export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Token ${token}`
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${API}${path}`, { ...options, headers })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!response.ok) {
    const message = readableError(data) || `Request failed (${response.status})`
    throw new Error(message)
  }
  return data
}
// Normalize list endpoints that may return a plain array or a paginated/wrapped object.
// Django REST Framework pagination uses { count, next, previous, results }.
export function asArray(payload, resourceName = 'API response') {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    for (const key of ['results', 'reports', 'items', 'notifications', 'users', 'comments', 'data']) {
      if (Array.isArray(payload[key])) return payload[key]
    }
    // Some gateways wrap the original response inside data.
    if (payload.data && typeof payload.data === 'object') {
      for (const key of ['results', 'reports', 'items', 'notifications', 'users', 'comments']) {
        if (Array.isArray(payload.data[key])) return payload.data[key]
      }
    }
  }
  const shape = payload && typeof payload === 'object'
    ? Object.keys(payload).join(', ') || 'empty object'
    : typeof payload
  throw new Error(`${resourceName} returned an unexpected format (${shape}). Expected a list or a paginated response with a results array.`)
}

export { API }
