import { material } from '@clarity-js/gl';
import { LEFT, VERT } from './glsl.js';
import RIGHT from './right.frag';
export const makeLeft = () => material({ vertex: VERT, fragment: LEFT, cull: 'none' });
export const makeRight = () => material({ vertex: VERT, fragment: RIGHT, cull: 'none' });
