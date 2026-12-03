/** GLSL injected into MeshPhysicalMaterial via onBeforeCompile. Everything is prefixed `vd` to avoid collisions. */

export const NOISE = /* glsl */ `
vec3 vdMod289(vec3 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 vdMod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 vdPermute(vec4 x){return vdMod289(((x*34.0)+1.0)*x);}
vec4 vdTaylor(vec4 r){return 1.79284291400159 - 0.85373472095314*r;}
float vdSnoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = vdMod289(i);
  vec4 p = vdPermute(vdPermute(vdPermute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = vdTaylor(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

export const VERT_DECL = /* glsl */ `
uniform float uTime;
uniform float uFlow;
uniform float uFold;
uniform float uFreq;
uniform float uRipple;
uniform vec3  uPointer;
${NOISE}

// displacement along the surface normal, evaluated in WORLD space for flow (so limbs stay coherent
// at the joints) and in OBJECT space for the radial folds (so they rotate with the garment).
float vdField(vec3 p){
  vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
  float f  = vdSnoise(vec3(w.x*1.3*uFreq, w.y*1.1*uFreq - uTime*0.30, w.z*1.3*uFreq + uTime*0.12)) * uFlow;
  f       += vdSnoise(w*3.1*uFreq + vec3(0.0, uTime*0.5, 0.0)) * uFlow * 0.35;
  float a = atan(p.x, p.z);
  float skirt = smoothstep(1.95, 0.9, p.y);
  f += sin(a*7.0 + p.y*2.4 - uTime*0.7) * uFold * (0.25 + skirt);
  f += sin(a*13.0 - p.y*3.1 + uTime*0.45) * uFold * 0.35 * skirt;
  float d = distance(w, uPointer);
  f += sin(d*16.0 - uTime*5.0) * exp(-d*3.0) * uRipple;
  return f;
}
vec3 vdDisp(vec3 p, vec3 n){ return p + n * vdField(p); }
`;

export const NORMAL_PATCH = /* glsl */ `
{
  vec3 vdN = normalize(objectNormal);
  vec3 vdT = normalize(abs(vdN.y) < 0.99 ? cross(vdN, vec3(0.0, 1.0, 0.0)) : cross(vdN, vec3(1.0, 0.0, 0.0)));
  vec3 vdB = cross(vdN, vdT);
  float vdE = 0.012;
  vec3 vdP0 = vdDisp(position, vdN);
  vec3 vdP1 = vdDisp(position + vdT * vdE, vdN);
  vec3 vdP2 = vdDisp(position + vdB * vdE, vdN);
  objectNormal = normalize(cross(vdP1 - vdP0, vdP2 - vdP0));
}
`;

export const POSITION_PATCH = /* glsl */ `
transformed = vdDisp(position, normalize(normal));
`;
