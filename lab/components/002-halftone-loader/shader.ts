export const vertexShader = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const fragmentShader = `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize, uImgScale, uImgOffset;
uniform float uTime, uReveal, uImage, uDot, uRadius, uPad, uDark, uDpr;
uniform sampler2D uTex;

vec2 coverUv(vec2 n){ return n * uImgScale + uImgOffset; }

float light(vec2 n, float t){
  float a = sin(5.2*(n.x*0.75+n.y*0.66) - t*1.3 + 1.3*sin(2.6*n.y - t*0.6));
  float b = sin(4.1*(n.x*0.92-n.y*0.38) + t*0.9 + 1.5*sin(2.2*n.x + t*0.45));
  float f = clamp(0.5 + 0.32*a + 0.26*b, 0.0, 1.0);
  f = f*f*(3.0-2.0*f);
  return pow(f, 1.6);
}

// nearest dot centre on a hex lattice rotated by 0.35 rad; returns centre.xy and distance
vec3 hex(vec2 p){
  float c = cos(0.35), s = sin(0.35);
  vec2 q = vec2(c*p.x - s*p.y, s*p.x + c*p.y) / uDot;
  vec2 r = vec2(1.0, 1.7320508); vec2 h = r*0.5;
  vec2 A = mod(q, r) - h; vec2 B = mod(q - h, r) - h;
  vec2 g = dot(A,A) < dot(B,B) ? A : B;
  vec2 C = (q - g) * uDot;
  return vec3(c*C.x + s*C.y, -s*C.x + c*C.y, length(g)*uDot);
}

float sdBox(vec2 p, vec2 h, float r){
  vec2 q = abs(p) - h + r;
  return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r;
}

float chan(vec2 p, vec2 off, vec3 sel, float t, float L){
  vec3 h = hex(p - off);
  float B = light((h.xy + off)/L, t) * (0.82 + 0.18*sin(t*0.8));
  vec3 im = texture2D(uTex, coverUv(clamp(h.xy/uSize, 0.0, 1.0))).rgb;
  float iv = dot(im, sel); iv = uDark > 0.5 ? iv : 1.0 - iv;
  float val = mix(B, iv, uReveal);
  float rd = uDot * mix(0.27, 0.6, uReveal);
  float sf = 0.6/uDpr + uDot*0.06;
  return (1.0 - smoothstep(rd - sf, rd + sf, h.z)) * val;
}

void main(){
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;        // css px, y down
  float L = max(uSize.x, uSize.y);
  vec2 n = p / L;
  float t = uTime;
  float amp = (0.5 + 0.5*sin(n.x*3.1 + n.y*2.3 - t*0.4)) * 0.5 * uDot * (1.0 - uReveal);
  vec2 D = vec2(sin(n.y*4.7 + t*0.7), cos(n.x*4.1 - t*0.55)) * amp;
  float m0 = chan(p, -D, vec3(1.0,0.0,0.0), t, L);
  float m1 = chan(p, vec2(0.0), vec3(0.0,1.0,0.0), t, L);
  float m2 = chan(p, D, vec3(0.0,0.0,1.0), t, L);
  float haze = light(n, t) * (1.0 - uReveal);
  float sd = sdBox(p - uSize*0.5, uSize*0.5, uRadius);
  float vig = smoothstep(0.0, 10.0, -sd - uPad); vig = mix(vig, 1.0, uReveal);
  vec3 bg; vec3 col;
  if (uDark > 0.5) {
    bg = vec3(0.086);
    // the tint and backdrop ease out so the revealed dots carry the true image colours
    vec3 cR = mix(vec3(1.0,0.2,0.25), vec3(1.0,0.0,0.0), uReveal);
    vec3 cG = mix(vec3(0.25,1.0,0.35), vec3(0.0,1.0,0.0), uReveal);
    vec3 cB = mix(vec3(0.35,0.38,1.0), vec3(0.0,0.0,1.0), uReveal);
    float gain = mix(0.85, 1.0, uReveal);
    vec3 base = bg * (1.0 - uReveal);
    col = base + vec3(haze*0.16) + gain*(m0*cR + m1*cG + m2*cB);
  } else {
    bg = vec3(0.965,0.957,0.937);
    float ink = mix(0.66, 1.0, uReveal);
    col = mix(bg, vec3(1.0), uReveal)*(1.0 - 0.1*haze);
    col *= vec3(1.0 - ink*m0, 1.0 - ink*m1, 1.0 - ink*m2);
  }
  col = bg + (col - bg)*vig;
  col = mix(col, texture2D(uTex, coverUv(p/uSize)).rgb, uImage);
  gl_FragColor = vec4(col, 1.0);
}
`;
