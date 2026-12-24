// Zero-dependency WebGL 3D renderer with sunlit shading, sky horizon dome, and mesh builder.

import { mat4LookAt, mat4Multiply, mat4Perspective } from './math.js';

const SKY_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.999, 1.0);
}
`;

const SKY_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform vec3 uSunScreen;
uniform float uTime;

void main() {
  float h = clamp(vUv.y, 0.0, 1.0);
  vec3 horizon = vec3(0.95, 0.84, 0.67);
  vec3 midSky  = vec3(0.45, 0.72, 0.91);
  vec3 zenith  = vec3(0.16, 0.38, 0.68);
  vec3 col = mix(horizon, midSky, smoothstep(0.08, 0.52, h));
  col = mix(col, zenith, smoothstep(0.48, 0.98, h));

  // Warm sun glow near horizon
  if (uSunScreen.z > 0.0) {
    vec2 d = (vUv - uSunScreen.xy) * vec2(1.77, 1.0);
    float dist = length(d);
    float disc = smoothstep(0.055, 0.032, dist);
    float halo = exp(-dist * 5.2) * 0.55;
    col += vec3(1.0, 0.86, 0.58) * halo + vec3(1.0, 0.96, 0.84) * disc;
  }

  // Subtle high-altitude clouds
  float cx = vUv.x * 5.0 + uTime * 0.008;
  float cy = vUv.y * 9.0;
  float band = smoothstep(0.42, 0.72, h) * (1.0 - smoothstep(0.75, 0.96, h));
  float cloud = sin(cx * 2.1 + sin(cy * 1.4)) * cos(cx * 1.3 - cy * 0.8);
  col = mix(col, vec3(0.99, 0.95, 0.88), smoothstep(0.35, 0.85, cloud) * band * 0.28);

  gl_FragColor = vec4(col, 1.0);
}
`;

const WORLD_VERT = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aCol;
attribute float aEmissive;

uniform mat4 uViewProj;
uniform vec3 uCameraPos;

varying vec3 vNorm;
varying vec3 vCol;
varying float vDist;
varying float vEmissive;
varying float vWorldY;

void main() {
  gl_Position = uViewProj * vec4(aPos, 1.0);
  vNorm = aNorm;
  vCol = aCol;
  vDist = length(aPos - uCameraPos);
  vEmissive = aEmissive;
  vWorldY = aPos.y;
}
`;

const WORLD_FRAG = `
precision mediump float;
varying vec3 vNorm;
varying vec3 vCol;
varying float vDist;
varying float vEmissive;
varying float vWorldY;

uniform vec3 uSunDir;
uniform float uTime;

void main() {
  vec3 n = normalize(vNorm);
  float ndl = max(dot(n, uSunDir), 0.0);
  float wrap = max(dot(n, uSunDir) * 0.55 + 0.45, 0.0);
  vec3 skyAmb = mix(vec3(0.36, 0.34, 0.32), vec3(0.54, 0.68, 0.86), clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 sunCol = vec3(1.05, 0.95, 0.78);
  vec3 lit = vCol * (skyAmb * 0.62 + sunCol * (ndl * 0.78 + wrap * 0.14));

  // Emissive beacons, lanterns, route markers
  lit = mix(lit, vCol * 1.25, clamp(vEmissive, 0.0, 1.0));

  // Atmospheric distance fog blending smoothly into sunlit coastal horizon
  float fogT = clamp((vDist - 85.0) / 310.0, 0.0, 1.0);
  fogT = fogT * fogT * (3.0 - 2.0 * fogT);
  vec3 fogCol = mix(vec3(0.56, 0.78, 0.90), vec3(0.94, 0.87, 0.75), clamp((vWorldY + 4.0) / 55.0, 0.0, 1.0));
  vec3 finalCol = mix(lit, fogCol, fogT * 0.72);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

export class MeshBuilder {
  constructor() {
    this.data = [];
  }

  pushVertex(x, y, z, nx, ny, nz, r, g, b, emissive = 0) {
    this.data.push(x, y, z, nx, ny, nz, r, g, b, emissive);
  }

  addTri(p0, p1, p2, col, emissive = 0) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    this.pushVertex(p0[0], p0[1], p0[2], nx, ny, nz, col[0], col[1], col[2], emissive);
    this.pushVertex(p1[0], p1[1], p1[2], nx, ny, nz, col[0], col[1], col[2], emissive);
    this.pushVertex(p2[0], p2[1], p2[2], nx, ny, nz, col[0], col[1], col[2], emissive);
  }

  addQuad(p0, p1, p2, p3, col, emissive = 0) {
    this.addTri(p0, p1, p2, col, emissive);
    this.addTri(p0, p2, p3, col, emissive);
  }

  addBox(cx, cy, cz, sx, sy, sz, col, yaw = 0, emissive = 0, pitch = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const xform = (lx, ly, lz) => {
      const py = ly * cp - lz * sp;
      const pz = ly * sp + lz * cp;
      const rx = lx * cyaw + pz * syaw;
      const rz = -lx * syaw + pz * cyaw;
      return [cx + rx, cy + py, cz + rz];
    };
    const v = [
      xform(-hx, -hy,  hz), xform( hx, -hy,  hz), xform( hx,  hy,  hz), xform(-hx,  hy,  hz),
      xform(-hx, -hy, -hz), xform( hx, -hy, -hz), xform( hx,  hy, -hz), xform(-hx,  hy, -hz),
    ];
    this.addQuad(v[0], v[1], v[2], v[3], col, emissive); // front
    this.addQuad(v[5], v[4], v[7], v[6], col, emissive); // back
    this.addQuad(v[4], v[0], v[3], v[7], col, emissive); // left
    this.addQuad(v[1], v[5], v[6], v[2], col, emissive); // right
    this.addQuad(v[3], v[2], v[6], v[7], col, emissive); // top
    this.addQuad(v[4], v[5], v[1], v[0], col, emissive); // bottom
  }

  addCylinder(cx, by, cz, rBottom, rTop, height, sides, col, emissive = 0) {
    const ty = by + height;
    const topCenter = [cx, ty, cz];
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const b0 = [cx + Math.cos(a0) * rBottom, by, cz + Math.sin(a0) * rBottom];
      const b1 = [cx + Math.cos(a1) * rBottom, by, cz + Math.sin(a1) * rBottom];
      const t0 = [cx + Math.cos(a0) * rTop, ty, cz + Math.sin(a0) * rTop];
      const t1 = [cx + Math.cos(a1) * rTop, ty, cz + Math.sin(a1) * rTop];
      this.addQuad(b0, b1, t1, t0, col, emissive);
      if (rTop > 0.01) this.addTri(topCenter, t0, t1, col, emissive);
    }
  }

  addCone(cx, by, cz, radius, height, sides, col, emissive = 0) {
    this.addCylinder(cx, by, cz, radius, 0, height, sides, col, emissive);
  }

  addDome(cx, by, cz, radius, segs, rings, col, emissive = 0) {
    for (let r = 0; r < rings; r++) {
      const phi0 = (r / rings) * Math.PI * 0.5;
      const phi1 = ((r + 1) / rings) * Math.PI * 0.5;
      const y0 = by + Math.sin(phi0) * radius;
      const y1 = by + Math.sin(phi1) * radius;
      const rad0 = Math.cos(phi0) * radius;
      const rad1 = Math.cos(phi1) * radius;
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const p0 = [cx + Math.cos(a0) * rad0, y0, cz + Math.sin(a0) * rad0];
        const p1 = [cx + Math.cos(a1) * rad0, y0, cz + Math.sin(a1) * rad0];
        const p2 = [cx + Math.cos(a1) * rad1, y1, cz + Math.sin(a1) * rad1];
        const p3 = [cx + Math.cos(a0) * rad1, y1, cz + Math.sin(a0) * rad1];
        this.addQuad(p0, p1, p2, p3, col, emissive);
      }
    }
  }

  toFloat32Array() {
    return new Float32Array(this.data);
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;

    this.skyProg = this.createProgram(SKY_VERT, SKY_FRAG);
    this.worldProg = this.createProgram(WORLD_VERT, WORLD_FRAG);

    this.skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    this.staticMeshes = [];
    this.dynamicBuf = gl.createBuffer();
    this.sunDir = normalizeVec3([0.58, 0.52, -0.62]);
    this.resize();
  }

  createShader(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
    }
    return sh;
  }

  createProgram(vs, fs) {
    const gl = this.gl;
    const p = gl.createProgram();
    gl.attachShader(p, this.createShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, this.createShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || 'Program link error');
    }
    return p;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  addStaticMesh(floatData) {
    const gl = this.gl;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, floatData, gl.STATIC_DRAW);
    this.staticMeshes.push({ buf, count: floatData.length / 10 });
  }

  render(cameraEye, cameraTarget, dynamicFloatData, timeSec) {
    const gl = this.gl;
    this.resize();
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const proj = mat4Perspective((56 * Math.PI) / 180, aspect, 0.35, 650);
    const view = mat4LookAt(cameraEye, cameraTarget, [0, 1, 0]);
    const viewProj = mat4Multiply(proj, view);

    // Project sun direction to screen UV for sky shader
    const sunWorld = [
      cameraEye[0] + this.sunDir[0] * 300,
      cameraEye[1] + this.sunDir[1] * 300,
      cameraEye[2] + this.sunDir[2] * 300,
    ];
    const sx = viewProj[0] * sunWorld[0] + viewProj[4] * sunWorld[1] + viewProj[8] * sunWorld[2] + viewProj[12];
    const sy = viewProj[1] * sunWorld[0] + viewProj[5] * sunWorld[1] + viewProj[9] * sunWorld[2] + viewProj[13];
    const sw = viewProj[3] * sunWorld[0] + viewProj[7] * sunWorld[1] + viewProj[11] * sunWorld[2] + viewProj[15];
    const sunScreen = sw > 0.1 ? [sx / sw * 0.5 + 0.5, sy / sw * 0.5 + 0.5, 1.0] : [0, 0, -1];

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 1. Sky dome pass
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.skyProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    const skyPos = gl.getAttribLocation(this.skyProg, 'aPos');
    gl.enableVertexAttribArray(skyPos);
    gl.vertexAttribPointer(skyPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uSunScreen'), sunScreen);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uTime'), timeSec);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 2. 3D World pass
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.useProgram(this.worldProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.worldProg, 'uViewProj'), false, viewProj);
    gl.uniform3fv(gl.getUniformLocation(this.worldProg, 'uCameraPos'), cameraEye);
    gl.uniform3fv(gl.getUniformLocation(this.worldProg, 'uSunDir'), this.sunDir);
    gl.uniform1f(gl.getUniformLocation(this.worldProg, 'uTime'), timeSec);

    const aPos = gl.getAttribLocation(this.worldProg, 'aPos');
    const aNorm = gl.getAttribLocation(this.worldProg, 'aNorm');
    const aCol = gl.getAttribLocation(this.worldProg, 'aCol');
    const aEm = gl.getAttribLocation(this.worldProg, 'aEmissive');
    const stride = 10 * 4;

    const drawBuf = (buf, count) => {
      if (count <= 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(aNorm);
      gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(aCol);
      gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(aEm);
      gl.vertexAttribPointer(aEm, 1, gl.FLOAT, false, stride, 36);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    };

    for (const m of this.staticMeshes) {
      drawBuf(m.buf, m.count);
    }

    if (dynamicFloatData && dynamicFloatData.length > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dynamicBuf);
      gl.bufferData(gl.ARRAY_BUFFER, dynamicFloatData, gl.DYNAMIC_DRAW);
      drawBuf(this.dynamicBuf, dynamicFloatData.length / 10);
    }
  }
}

function normalizeVec3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
