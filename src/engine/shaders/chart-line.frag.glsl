#version 300 es
precision highp float;

uniform vec3 uColor;
uniform float uAlpha;
uniform float uDpr;
uniform float uWidth;

in float vDist;
out vec4 outColor;

void main() {
  float halfWidth = 0.5 * uWidth * uDpr;
  float coverage = 1.0 - smoothstep(halfWidth - 0.5, halfWidth + 0.5, abs(vDist));
  if (coverage <= 0.001) discard;
  outColor = vec4(uColor, uAlpha * coverage);
}
