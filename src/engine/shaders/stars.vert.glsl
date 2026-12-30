#version 300 es
uniform float uTime;
uniform float uDpr;
uniform vec2 uParallax;
uniform vec3 uGlow0;
uniform vec3 uGlow1;
uniform float uStars;

out vec4 vColor;
out float vSoft;

float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }

void main() {
  float id = float(gl_VertexID);
  vec2 p = vec2(h(id) * 2.2 - 1.1, pow(h(id + 0.5), 0.8) * 1.35 - 0.35) + uParallax * 0.012;
  float tw = 0.5 + 0.5 * sin(uTime * (0.6 + h(id + 2.0) * 2.4) + h(id + 3.0) * 6.28);
  float sparkle = smoothstep(0.45, 1.0, h(id + 6.0));
  vec3 tint = h(id + 5.0) < 0.55 ? uGlow0 : uGlow1;
  vec3 color = mix(vec3(0.85, 0.88, 1.0), tint, uStars * (0.55 + 0.45 * sparkle));
  gl_Position = vec4(p, 0.0, 1.0);
  gl_PointSize = (1.0 + h(id + 4.0) * 2.4) * uDpr * (1.0 + uStars * sparkle * 2.2);
  float alpha = tw * tw * 0.6 * smoothstep(-0.35, 0.3, p.y) * (1.0 + uStars * sparkle * 1.6) * uStars;
  vColor = vec4(color, alpha);
  vSoft = 0.0;
}
