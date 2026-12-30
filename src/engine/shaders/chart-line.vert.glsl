#version 300 es
layout(location = 0) in vec4 aSeg;

uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uParallax;
uniform float uWidth;

out float vDist;

void main() {
  vec2 offset = uParallax * 0.012;
  vec2 a = (aSeg.xy + offset) * 0.5 * uRes;
  vec2 b = (aSeg.zw + offset) * 0.5 * uRes;
  vec2 d = b - a;
  float len = length(d);
  vec2 dir = len > 1e-5 ? d / len : vec2(1.0, 0.0);
  vec2 n = vec2(-dir.y, dir.x);
  float side = mod(float(gl_VertexID), 2.0) * 2.0 - 1.0;
  float along = floor(float(gl_VertexID) * 0.5);
  float dist = side * (0.5 * uWidth * uDpr + 1.0);
  vec2 p = mix(a, b, along) + n * dist;
  vDist = dist;
  gl_Position = vec4(p * 2.0 / uRes, 0.0, 1.0);
}
