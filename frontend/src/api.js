const OFFLINE = 'Cannot reach the server. Is app.py running?'

async function request(path, options) {
  let res
  try {
    res = await fetch(`/api/${path}`, options)
  } catch {
    throw new Error(OFFLINE)
  }
  if (res.ok) return res
  const data = await res.json().catch(() => ({}))
  const error = new Error(data.error || OFFLINE)
  error.passwordNeeded = Boolean(data.password_needed)
  throw error
}

function form(fields) {
  const body = new FormData()
  for (const [key, value] of Object.entries(fields)) if (value) body.append(key, value)
  return { method: 'POST', body }
}

/** Returns the finished PNG as a Blob. */
export const encodeMessage = async (image, message, password) =>
  (await request('encode', form({ image, message, password }))).blob()
export const decodeMessage = async (image, password) =>
  (await request('decode', form({ image, password }))).json()
export const analyzeImage = async (image) => (await request('analyze', form({ image }))).json()
export const getMetrics = async () => (await request('metrics')).json()
export const getStatus = async () => (await request('status')).json()
