#version 300 es
uniform float uTime;
uniform float uDpr;
uniform vec2 uParallax;
uniform vec2 uTouch;
uniform float uPush;
uniform vec3 uGlow0;
uniform vec3 uGlow1;
uniform vec3 uGlow2;

out vec4 vColor;
out float vSoft;

float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }

void main() {
  float id = float(gl_VertexID);
  float z = h(id + 7.0);
  float speed = 0.02 + z * 0.06;
  vec2 p = vec2(
    h(id) * 2.6 - 1.3 + sin(uTime * 0.35 + id) * 0.07,
    fract(h(id + 1.0) + uTime * speed * 0.6) * 2.6 - 1.3
  );
  p += uParallax * (0.08 + z * 0.28);
  float d = length((p - uTouch) * vec2(1.0, 1.4));
  p += normalize(p - uTouch + vec2(1e-4)) * exp(-d * d * 9.0) * 0.18 * uPush;
  gl_Position = vec4(p, 0.0, 1.0);
  gl_PointSize = (10.0 + z * z * z * 85.0) * uDpr;
  float pick = h(id + 2.0);
  vec3 c = pick < 0.45 ? uGlow0 : pick < 0.75 ? uGlow1 : uGlow2;
  vColor = vec4(c, mix(0.26, 0.09, z) * (0.75 + 0.25 * sin(uTime + id)));
  vSoft = 1.0;
}
