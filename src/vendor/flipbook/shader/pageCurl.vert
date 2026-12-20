uniform float uProgress;
uniform float uDirection;
uniform float uDragY;
uniform float uCurlStrength;
uniform float uRingTilt;

varying vec2 vUv;
varying float vCurve;
varying float vDepth;

void main() {
  vUv = uv;

  float across = clamp(abs(position.x), 0.0, 1.0);
  float turnWave = max(0.0, sin(uProgress * 3.14159265));
  float contactEnvelope = smoothstep(0.0, 0.12, turnWave);
  float baseAngle = uProgress * 3.14159265;
  float curl = turnWave * sin(across * 3.14159265) * 0.72 * uCurlStrength;
  // The hinge must stay exactly on the static-page plane. Fade the ripple in
  // over the first few geometry segments so it cannot push the spine behind
  // the underlying page or create a sharp crease next to it.
  float spineLock = smoothstep(0.0, 0.075, across);
  float edgeRipple = sin(across * 10.0 - uProgress * 5.0) * 0.012 * turnWave * spineLock * contactEnvelope * uCurlStrength;
  float verticalBias = (uv.y - 0.5) * uDragY * uCurlStrength;
  float angle = baseAngle + curl * uDirection + verticalBias * turnWave * contactEnvelope * 0.42;

  vec3 transformed = position;
  float originalX = position.x;
  transformed.x = originalX * cos(angle);
  float baseDepth = abs(originalX) * max(0.0, sin(angle));
  float dragDepth = verticalBias * across * turnWave * contactEnvelope * 0.12;
  // The active sheet may touch the static spread, but it must never cross
  // behind it. Coplanar contact is resolved by the material's polygon offset.
  transformed.z = max(baseDepth + edgeRipple + dragDepth, 0.0);
  transformed.y += sin(across * 3.14159265) * turnWave * (0.018 + uDragY * 0.035) * uCurlStrength;

  // Follow the hoop's tilted plane only at the punched margin.
  float binding = 1.0 - smoothstep(0.11, 0.24, across);
  transformed.y = mix(transformed.y, position.y + baseDepth * cos(uRingTilt), binding);
  transformed.z = mix(transformed.z, baseDepth * sin(uRingTilt), binding);

  vCurve = abs(curl);
  vDepth = transformed.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
}
