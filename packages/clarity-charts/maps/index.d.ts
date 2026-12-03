// A map of @clarity-js/charts: Natural Earth (public domain), simplified.
export interface MapFeature { id: string; name: string; nameTr?: string; nameEn?: string; iso3?: string; plate?: number; continent?: string; region?: string; label: [number, number]; rings: number[][] }
export interface MapData { name: string; source: string; scale: number; projection: 'equalEarth' | 'naturalEarth' | 'mercator' | 'equirectangular' | 'orthographic'; features: MapFeature[] }
declare const map: MapData;
export default map;
