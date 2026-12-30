#version 300 es
uniform vec2 uOffset;
uniform vec2 uScale;
uniform vec2 uExtent;

out vec2 vQ;
out vec2 vUv;

void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vQ = (corner * 2.0 - 1.0) * uExtent;
  vec2 ndc = uOffset + vQ * uScale;
  vUv = ndc * 0.5 + 0.5;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
