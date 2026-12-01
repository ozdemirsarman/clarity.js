import { signal } from '@ozsarman/clarityjs/runtime'

function initialMute() {
  try { return localStorage.getItem('clarity-sound') !== 'on' } catch { return true }
}
export const muted = signal(initialMute())
export function setSound(on) {
  muted.set(!on)
  try { localStorage.setItem('clarity-sound', on ? 'on' : 'off') } catch { /* Keep the choice for this visit. */ }
  window.dispatchEvent(new Event('clarity-sound'))
}
export const panel = signal('')
export const telemetry = signal({ backend: '…', calls: 0, triangles: 0 })

export const atmosphere = signal(true)
export const particlesOn = signal(true)
