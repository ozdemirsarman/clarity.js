export const LEFT = /* glsl */`out vec4 o; void main() { o = vec4(1.0, 0.0, 0.0, 1.0); }`;
export const VERT = /* glsl */`in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
export const SPEED = 1;
