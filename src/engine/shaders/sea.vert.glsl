#version 300 es
uniform float uTime;
uniform float uDpr;
uniform float uAspect;
uniform int uCols;
uniform float uK;
uniform vec2 uParallax;
uniform vec3 uGlow0;
uniform vec3 uGlow1;
uniform vec3 uGlow2;
uniform float uNarrow;
uniform float uEdge;
uniform float uBar;

out vec4 vColor;
out float vSoft;

void main() {
  float col = float(gl_VertexID % uCols);
  float row = float(gl_VertexID / uCols);
  float z = row / 33.0;
  float d = 1.0 + (1.0 - z) * 4.5;
  float x = (col / float(uCols - 1) - 0.5) * 7.5;
  float w = sin(x * 2.3 + uTime * 1.1 + z * 5.0) * 0.07 + sin(x * 0.9 - uTime * 0.7 + z * 11.0) * 0.09;
  float px = (x + uParallax.x * 0.6) / d * max(1.0, 1.1 / uAspect) * 0.8 * max(1.0, uAspect);
  float py = -1.02 + (0.78 - 0.78 / d + (w + uParallax.y * 0.1) / d) * uK;
  gl_Position = vec4(px, py, 0.0, 1.0);
  float uvY = py * 0.5 + 0.5;
  float textMask = 1.0 - smoothstep(uEdge, uEdge + 0.15, uvY);
  float barMask = 1.0 - smoothstep(uBar, uBar + 0.04, uvY);
  float mask = uNarrow * max(textMask, barMask);
  float crest = smoothstep(0.02, 0.15, w) * mix(1.0, 0.8, mask);
  vec3 nearC = uGlow0 * vec3(1.0, 0.91, 1.05);
  vec3 farC = uGlow1 * vec3(0.62, 0.96, 1.0);
  vec3 c = mix(nearC, farC, smoothstep(1.0, 4.0, d));
  c = mix(c, mix(uGlow2, vec3(1.0), 0.3), crest * 0.7);
  gl_PointSize = clamp(5.0 / d, 1.2, 4.5) * uDpr * (1.0 + crest * 0.6);
  float alpha = (0.14 + 0.5 * crest) * (1.0 - smoothstep(3.8, 5.6, d)) * mix(1.0, 0.85, mask);
  vColor = vec4(c, alpha);
  vSoft = 0.0;
}
