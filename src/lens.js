// The logo as a solid medal in plain WebGL. No library, one draw call per part.
import earcut from 'earcut';
import { RINGS } from './logo-paths.js';

const COTTON = [0.984, 0.965, 0.933];
const FACES = [[0.64, 0.149, 0.165], [0.14, 0.23, 0.56], COTTON];
const EDGES = [COTTON, COTTON, [0.64, 0.149, 0.165]];
const DEPTH = [0.1, 0.1, 0.16];

const VERTEX = `attribute vec3 p, n, c; uniform mat4 view; uniform mat3 turn; uniform float size; varying vec3 vn, vc, vp;
void main() { vec3 q = turn * p * size; vn = turn * n; vc = c; vp = q; gl_Position = view * vec4(q, 1.); }`;
const FRAGMENT = `precision mediump float; varying vec3 vn, vc, vp;
void main() { vec3 n = normalize(vn), l = normalize(vec3(-.45, .75, .9)), e = normalize(vec3(0., 0., 4.) - vp);
  float d = max(dot(n, l), 0.), s = pow(max(dot(n, normalize(l + e)), 0.), 40.);
  gl_FragColor = vec4(vc * (.38 + .78 * d) + s * .16, 1.); }`;

const contours = (path) => path.split('Z').filter((x) => x.trim()).map((x) => {
  const n = x.match(/-?[\d.]+/g).map(Number);
  const points = [];
  for (let i = 0; i < n.length; i += 2) points.push([n[i] / 66.5, -n[i + 1] / 66.5]);
  return points;
});

const inside = ([x, y], ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

function solid(path, face, edge, depth) {
  const rings = contours(path);
  const level = rings.map((r) => rings.filter((o) => o !== r && inside(r[0], o)).length);
  const data = [];
  const put = (x, y, z, n, c) => data.push(x, y, z, ...n, ...c);
  const h = depth / 2;
  rings.forEach((ring, i) => {
    if (level[i] % 2) return;
    const holes = rings.filter((r, k) => level[k] === level[i] + 1 && inside(r[0], ring));
    const all = [ring, ...holes];
    const flat = all.flat();
    const starts = holes.map((_, k) => all.slice(0, k + 1).reduce((sum, r) => sum + r.length, 0));
    for (const k of earcut(flat.flat(), starts)) put(...flat[k], h, [0, 0, 1], face);
    for (const k of earcut(flat.flat(), starts)) put(...flat[k], -h, [0, 0, -1], face);
  });
  rings.forEach((ring, i) => {
    const area = ring.reduce((sum, [x, y], k) => { const [u, v] = ring[(k + 1) % ring.length]; return sum + x * v - u * y; }, 0);
    const sign = (area > 0 ? 1 : -1) * (level[i] % 2 ? -1 : 1);
    ring.forEach(([ax, ay], k) => {
      const [bx, by] = ring[(k + 1) % ring.length];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const n = [((by - ay) / len) * sign, ((ax - bx) / len) * sign, 0];
      put(ax, ay, h, n, edge); put(bx, by, h, n, edge); put(bx, by, -h, n, edge);
      put(ax, ay, h, n, edge); put(bx, by, -h, n, edge); put(ax, ay, -h, n, edge);
    });
  });
  return new Float32Array(data);
}

const rotate = (x, y) => {
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y);
  return [c, b * d, -a * d, 0, a, b, d, -b * c, a * c];
};

export function makeLens(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);

  const parts = RINGS.map((path, i) => {
    const data = solid(path, FACES[i], EDGES[i], DEPTH[i]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buffer, count: data.length / 9 };
  });
  const spots = ['p', 'n', 'c'].map((x) => gl.getAttribLocation(program, x));
  const uniform = Object.fromEntries(['view', 'turn', 'size'].map((x) => [x, gl.getUniformLocation(program, x)]));
  spots.forEach((x) => gl.enableVertexAttribArray(x));

  const fit = () => {
    const ratio = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 2 : 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const f = 2.6, near = 0.1, far = 30, eye = 4;
    const wide = canvas.width / canvas.height;
    const a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
    const fx = wide > 1 ? f / wide : f, fy = wide > 1 ? f : f * wide;
    gl.uniformMatrix4fv(uniform.view, false, [fx, 0, 0, 0, 0, fy, 0, 0, 0, 0, a, -1, 0, 0, b - a * eye, eye]);
  };

  // turns: [x, y] for each part, sizes: one number for each part
  const draw = (turns, sizes) => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    parts.forEach(({ buffer, count }, i) => {
      if (sizes[i] < 0.01) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      spots.forEach((x, k) => gl.vertexAttribPointer(x, 3, gl.FLOAT, false, 36, k * 12));
      gl.uniformMatrix3fv(uniform.turn, false, rotate(...turns[i]));
      gl.uniform1f(uniform.size, sizes[i]);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    });
  };
  return { fit, draw };
}
