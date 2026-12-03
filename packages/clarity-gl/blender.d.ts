import type { Signal } from '@ozsarman/clarityjs/runtime'

/** A lamp's values, each a signal that Blender's live link moves. */
export interface BlenderLamp {
  position?: Signal<number[]>
  target?: Signal<number[]>
  color?: Signal<string>
  intensity?: Signal<number>
  distance?: Signal<number>
  angle?: Signal<number>
  penumbra?: Signal<number>
}

/**
 * The browser's end of the Clarity add-on for Blender. With ?blender in the page's address (and the add-on's
 * live link on), what moves in Blender moves in the page; without it, the exported scene and nothing more.
 */
export function blenderLink(options?: {
  /** the exported .glb */
  src?: string
  /** the exported camera: { fov, near, far, position, lookAt } */
  camera?: { fov?: number; near?: number; far?: number; position?: number[]; lookAt?: number[] }
  /** connect whatever the address says (a port, or true for 7340), or never (false) */
  live?: boolean | number
  /** where Blender is (127.0.0.1) */
  host?: string
}): {
  src: Signal<string | null>
  camera: Signal<{ fov?: number; near?: number; far?: number; position?: number[]; lookAt?: number[] }>
  connected: Signal<boolean>
  version: Signal<number>
  light(name: string, start?: { position?: number[]; target?: number[]; color?: string; intensity?: number; distance?: number; angle?: number; penumbra?: number }): BlenderLamp
  model(model: { nodes: Array<{ name: string; position: number[]; quaternion: number[] | null; scale: number[] }> }): void
  scene(api: { invalidate(): void }): void
}
