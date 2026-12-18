let cached: boolean | null = null

/** True when the browser can create a WebGL2 (or WebGL) context. */
export function supportsWebGL(): boolean {
  if (cached !== null) return cached
  try {
    const c = document.createElement('canvas')
    cached = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    cached = false
  }
  if (new URLSearchParams(window.location.search).has('no3d')) cached = false
  return cached
}
