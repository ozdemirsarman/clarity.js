// @clarity-js/gl/assets/client — what the asset step's imports are, for TypeScript.
// In tsconfig.json: "types": ["@clarity-js/gl/assets/client"], and "allowArbitraryExtensions": true
// for the file written beside each model (ship.glb → ship.d.glb.ts, ship.gltf → ship.d.gltf.ts).

/** A picture the build packed for the GPU: give it to loadTexture(). ?texture&linear for numbers (normals, roughness). */
declare module '*?texture' {
  const texture: { readonly kind: 'texture'; readonly src: string; readonly bc?: string; readonly etc?: string; readonly width: number; readonly height: number; readonly alpha: boolean; readonly srgb: boolean };
  export default texture;
}
declare module '*?texture&linear' {
  const texture: { readonly kind: 'texture'; readonly src: string; readonly bc?: string; readonly etc?: string; readonly width: number; readonly height: number; readonly alpha: boolean; readonly srgb: boolean };
  export default texture;
}
/** A model with no file of types beside it yet (it is written the first time the build or the dev server reads the model). */
declare module '*.glb' {
  const model: { readonly url: string; readonly packed: boolean; readonly pictures?: readonly ({ src: string; bc: string; etc: string; width: number; height: number; alpha: boolean; srgb: boolean } | null)[]; readonly openPicture?: (...args: any[]) => Promise<any>; readonly nodes: Record<string, string>; readonly meshes: Record<string, string>; readonly materials: Record<string, string>; readonly clips: Record<string, string>; readonly triangles: number; readonly vertices: number; readonly bounds: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] } };
  export default model;
}
declare module '*.gltf' {
  const model: { readonly url: string; readonly packed: boolean; readonly pictures?: readonly ({ src: string; bc: string; etc: string; width: number; height: number; alpha: boolean; srgb: boolean } | null)[]; readonly openPicture?: (...args: any[]) => Promise<any>; readonly nodes: Record<string, string>; readonly meshes: Record<string, string>; readonly materials: Record<string, string>; readonly clips: Record<string, string>; readonly triangles: number; readonly vertices: number; readonly bounds: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] } };
  export default model;
}
