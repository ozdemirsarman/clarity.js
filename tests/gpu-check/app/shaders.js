// Shader texts kept in a module and marked, as an application may keep them.
// MARKED_BROKEN has one mistake, on line 16 of this file: a vec3 given to a float.

export const TINT = /* glsl */`
in vec2 vUv;
uniform vec3 uTint;
out vec4 color;
void main() { color = vec4(uTint, 1.0); }
`;

export const MARKED_BROKEN = /* glsl */`
in vec2 vUv;
uniform vec3 uInk;
out vec4 color;
void main() {
  float ink = uInk;
  color = vec4(vec3(ink), 1.0);
}
`;

// accepted alone, refused together: the fragment shader reads what the vertex shader never writes
export const UNFED = /* glsl */`
in vec2 vOther;
out vec4 color;
void main() { color = vec4(vOther, 0.0, 1.0); }
`;
