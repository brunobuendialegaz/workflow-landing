#version 300 es
layout(location = 0) in vec4 aPoint;

uniform float uDpr;
uniform vec2 uParallax;
uniform vec3 uColor;
uniform float uAlpha;

out vec4 vColor;
out float vSoft;

void main() {
  gl_Position = vec4(aPoint.xy + uParallax * 0.012, 0.0, 1.0);
  gl_PointSize = aPoint.z * uDpr;
  vColor = vec4(uColor, aPoint.w * uAlpha);
  vSoft = 0.0;
}
