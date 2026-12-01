import { immersive } from '@clarity-js/gl'
import { signal } from '@ozsarman/clarityjs/runtime'

export let xrDriver = false
export const vrAvailable = signal(false)
export const vrMessage = signal('')
export async function prepareViewer() {
  try {
    if (!await navigator.xr?.isSessionSupported('immersive-vr')) return
    xrDriver = immersive
    vrAvailable.set(true)
  } catch { /* The browser chooses which immersive modes the device offers. */ }
}
export async function enterViewer() {
  try {
    const api=document.querySelector('.clarity-scene')?.__glscene
    if(!api?.xr)return
    if(api.xr.presenting.get()) await api.xr.exit()
    else await api.xr.enter('immersive-vr')
  } catch {vrMessage.set('The headset session could not be started. Check the headset\'s connection.')}
}
