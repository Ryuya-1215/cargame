// ================= 基本設定 =================
const Q = new URLSearchParams(location.search);
const LAPS = Math.max(1, Math.min(9, +(Q.get('laps') || 3)));
let ROAD = 14;             // 路面の半幅（コースごとに変わる）
let WALL = 18.5;           // 壁までの半幅（コースごとに変わる）
const VMAX = 34;           // 150cc の基本最高速
const CS = 1.35;           // コース全体の拡大率
const SEA_Y = -14;
const NUM_KARTS = 12;
const MAX_HUMANS = 4;
const DT = 1 / 60;
const PEER_PREFIX = 'coralbaykart-v1-';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = arr => arr[(Math.random() * arr.length) | 0];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ================= コース =================
// ================= コース =================
// 角を指定半径で丸めた折れ線から、細かい点列を作る（街コース用）。v: [x, z, 高さ, 角の半径]
function roundedPath(verts) {
  const n = verts.length, out = [];
  const P2 = i => verts[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [px, pz] = P2(i - 1), [x, z, h, R = 0] = P2(i), [nx, nz] = P2(i + 1);
    let ax = px - x, az = pz - z, bx = nx - x, bz = nz - z;
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); ax /= la; az /= la; bx /= lb; bz /= lb;
    const ang = Math.acos(clamp(ax * bx + az * bz, -1, 1)); // 内角
    if (!R || ang > Math.PI - 0.02) { out.push([x, z, h]); continue; }
    const t = Math.min(R / Math.tan(ang / 2), la * 0.48, lb * 0.48); // 角から接点までの距離
    const r = t * Math.tan(ang / 2);
    const sx = x + ax * t, sz = z + az * t, ex = x + bx * t, ez = z + bz * t;
    let mx = ax + bx, mz = az + bz; const ml = Math.hypot(mx, mz); mx /= ml; mz /= ml;
    const dc = r / Math.sin(ang / 2), cx = x + mx * dc, cz = z + mz * dc;
    let a0 = Math.atan2(sz - cz, sx - cx), a1 = Math.atan2(ez - cz, ex - cx);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const steps = Math.max(3, Math.ceil(Math.abs(da) * r / 6));
    for (let k = 0; k <= steps; k++) { const aa = a0 + da * k / steps; out.push([cx + Math.cos(aa) * r, cz + Math.sin(aa) * r, h]); }
  }
  // 直線部分にも点を足し、高さを距離でならす
  const dense = [];
  for (let i = 0; i < out.length; i++) {
    const p = out[i], q = out[(i + 1) % out.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.floor(L / 12));
    for (let k = 0; k < m; k++) dense.push([lerp(p[0], q[0], k / m), lerp(p[1], q[1], k / m), lerp(p[2], q[2], k / m)]);
  }
  const H = dense.map(p => p[2]);
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < dense.length; i++) { let s = 0; for (let j = -2; j <= 2; j++) s += H[(i + j + dense.length) % dense.length]; dense[i][2] = s / 5; }
  return dense;
}

// 使わない仕掛けはこの値にしておく（どこにも出てこない）
const NO_GLIDE = { top: -1e9, gap0: -1, gap1: -1 }, NO_ANTI = { s0: -1, s1: -1 }, NO_SHORTCUT = { s0: -1e9, s1: -1e9, inner: 0 };
const COURSES={tokyo:{id:'tokyo',name:'浅草・隅田回廊',road:8.1,wall:9.6,
pts:roundedPath([[0,0,0],[0,-40,0,60],[28,-108,1,55],[12,-169,3,44],[-52,-211,5,45],[-66,-272,8,36],[-22,-325,10,50],[55,-341,10,54],[114,-300,9,38],[113,-253,7,30],[63,-209,5,34],[100,-150,3,42],[175,-166,2,47],[224,-221,5,60],[345,-238,10,62],[405,-197,15,51],[428,-125,14,54],[391,-66,10,45],[367,0,6,56],[397,76,6,46],[380,135,9,52],[324,170,11,45],[220,161,9,48],[175,110,5,38],[198,45,2,34],[152,7,1,37],[98,45,0,40],[93,127,1,35],[35,176,3,50],[-53,172,4,36],[-107,124,3,55],[-95,58,1,40],[-50,35,0,33],[0,62,0,24]]),
feat:s=>{
const q=(x,z,d=0)=>({s:s(x,z),d});
return {
 dash:[q(13,-167),q(-20,-325,-3),q(139,-159,2),q(389,-65,-2),q(183,112),q(-60,164,1)],
 boxes:[[26,-113],[-60,-255],[99,-243],[195,-190],[410,-186],[381,59],[170,75],[90,110],[-86,128]].map(p=>s(...p)),
 jump:[q(399,-83)],glide:{top:s(333,170),gap0:s(317,169),gap1:s(271,165)},anti:NO_ANTI,shortcut:NO_SHORTCUT,
 coins:[q(1,-38,3),q(-16,-185,-3),q(77,-319,2),q(84,-165,2),q(250,-225,-2),q(370,3,2),q(213,150,3),q(117,29),q(-34,168,-2)],
 bumpers:[]}
}}};
const FEAT = {};
const Track = {};
let COURSE = null;
function makeTrack(def) {
  const curve = new Spline(def.pts.map(p => new Vec(p[0], p[2], p[1])), true, 'centripetal');
  const L = curve.getLength();
  const RES = 0.5;
  const N = Math.ceil(L / RES);
  const pts = curve.getSpacedPoints(N);
  const res = L / N;
  const sAt = (x, z) => { let best = 0, bd = 1e18; for (let i = 0; i < N; i++) { const dx = pts[i].x - x, dz = pts[i].z - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } return Math.round(best * res); };
  for (const k of Object.keys(FEAT)) delete FEAT[k];
  Object.assign(FEAT, def.feat(sAt));
  const P = new Float32Array(N * 3), T = new Float32Array(N * 3), NL = new Float32Array(N * 3), U = new Float32Array(N * 3);
  const K = new Float32Array(N), WL = new Float32Array(N), WR = new Float32Array(N), BANK = new Float32Array(N);
  const th = new Float32Array(N);
  const v = new Vec(), t = new Vec(), n = new Vec(), u = new Vec(), up = new Vec(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    t.subVectors(b, a).normalize();
    T.set([t.x, t.y, t.z], i * 3);
    P.set([pts[i].x, pts[i].y, pts[i].z], i * 3);
    th[i] = Math.atan2(-t.x, -t.z);
  }
  const kr = new Float32Array(N);
  for (let i = 0; i < N; i++) { let d = th[(i + 1) % N] - th[i]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; kr[i] = d / res; }
  const W = 8;
  for (let i = 0; i < N; i++) { let s = 0; for (let j = -W; j <= W; j++) s += kr[(i + j + N) % N]; K[i] = s / (2 * W + 1); }
  const A = FEAT.anti, SC = FEAT.shortcut;
  for (let i = 0; i < N; i++) {
    const s = i * res;
    // 反重力区間のひねり（片側に最大約78°傾く→戻る）
    let bank = 0;
    if (s > A.s0 && s < A.s1) { const x = (s - A.s0) / (A.s1 - A.s0); bank = 1.36 * Math.sin(Math.PI * x) * Math.sin(Math.PI * x); }
    BANK[i] = bank;
    t.fromArray(T, i * 3);
    n.crossVectors(up, t).normalize();
    u.crossVectors(t, n).normalize();
    const c = Math.cos(bank), sn = Math.sin(bank);
    v.copy(n).multiplyScalar(c).addScaledVector(u, sn);
    NL.set([v.x, v.y, v.z], i * 3);
    v.copy(u).multiplyScalar(c).addScaledVector(n, -sn);
    U.set([v.x, v.y, v.z], i * 3);
    let wl = WALL, wr = WALL;
    const sc = sstep(SC.s0, SC.s0 + 30, s) * (1 - sstep(SC.s1 - 30, SC.s1, s));
    if (sc > 0) wr = lerp(WALL, SC.inner, sc); // 右カーブの内側（右=−d）を広げる
    const kk = Math.abs(K[i]);
    if (kk > 1e-4) { const lim = 0.72 / kk; if (K[i] > 0) wl = Math.min(wl, Math.max(ROAD + 1, lim)); else wr = Math.min(wr, Math.max(ROAD + 1, lim)); }
    WL[i] = wl; WR[i] = wr;
  }
  const wrap = s => { s %= L; return s < 0 ? s + L : s; };
  const idx = s => { const x = wrap(s) / res; const i = Math.floor(x); return [i % N, (i + 1) % N, x - i]; };
  const vec = (arr, s, out) => { const [i, j, f] = idx(s); out.set(lerp(arr[i * 3], arr[j * 3], f), lerp(arr[i * 3 + 1], arr[j * 3 + 1], f), lerp(arr[i * 3 + 2], arr[j * 3 + 2], f)); return out; };
  const sc1 = (arr, s) => { const [i, j, f] = idx(s); return lerp(arr[i], arr[j], f); };
  const tmpN = new Vec(), tmpU = new Vec();
  function world(s, d, h, out) {
    vec(P, s, out); vec(NL, s, tmpN); vec(U, s, tmpU);
    return out.addScaledVector(tmpN, d).addScaledVector(tmpU, h);
  }
  function frame(s, oT, oN, oU) { vec(T, s, oT).normalize(); vec(NL, s, oN).normalize(); vec(U, s, oU).normalize(); }
  const inGap = s => { const w = wrap(s); return w > FEAT.glide.gap0 && w < FEAT.glide.gap1; };
  const inAnti = s => { const w = wrap(s); return w > FEAT.anti.s0 && w < FEAT.anti.s1; };
  const ds = (a, b) => { let d = wrap(b) - wrap(a); if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; }; // b - a
  return { id: def.id, L, N, res, P, T, NL, U, K, WL, WR, BANK, wrap, world, frame, k: s => sc1(K, s), wl: s => sc1(WL, s), wr: s => sc1(WR, s), bank: s => sc1(BANK, s), inGap, inAnti, ds, pts, sAt };
}
function loadCourse(id) {
  const def = COURSES[id] || COURSES[DEFAULT_COURSE];
  ROAD = def.road || 14; WALL = def.wall || 18.5;
  for (const k of Object.keys(Track)) delete Track[k];
  Object.assign(Track, makeTrack(def));
  COURSE = def;
}
const DEFAULT_COURSE = 'tokyo';
loadCourse((() => { try { return Q.get('course') || localStorage.getItem('cbk_course') || DEFAULT_COURSE; } catch (e) { return DEFAULT_COURSE; } })());

// ================= アイテム定義 =================
// 効果は8DXのアイテムに対応。名前・見た目はオリジナル。
const ITEMS = {
  oil:    { icon: '🛢️', name: 'オイルだまり' },
  oil3:   { icon: '🛢️', name: 'オイル×3', base: 'oil', n: 3 },
  ball:   { icon: '🟠', name: 'バウンドボール' },
  ball3:  { icon: '🟠', name: 'ボール×3', base: 'ball', n: 3 },
  drone:  { icon: '🎯', name: '追尾ドローン' },
  drone3: { icon: '🎯', name: 'ドローン×3', base: 'drone', n: 3 },
  laser:  { icon: '🛰️', name: 'サテライトレーザー' },
  bomb:   { icon: '💣', name: '時限ボム' },
  nitro:  { icon: '💨', name: 'ニトロ缶' },
  nitro3: { icon: '💨', name: 'ニトロ×3', base: 'nitro', n: 3 },
  gold:   { icon: '✨', name: 'ゴールドニトロ' },
  rocket: { icon: '🚀', name: 'オートロケット' },
  ink:    { icon: '🌫️', name: 'インク雲' },
  emp:    { icon: '⚡', name: 'EMPパルス' },
  shield: { icon: '🛡️', name: 'シールドオーラ' },
  fire:   { icon: '🔥', name: '火炎ショット' },
  frisbee:{ icon: '🥏', name: 'フリスビー' },
  arm:    { icon: '🦾', name: 'パワーアーム' },
  sonic:  { icon: '📢', name: 'ソニックブーム' },
  ring:   { icon: '🎡', name: 'アイテムリング' },
  stealth:{ icon: '🥷', name: 'ステルス' },
  coin:   { icon: '🪙', name: 'コイン' },
};
const TRAILABLE = { oil: 1, ball: 1, drone: 1, bomb: 1 };
const PROTECT3 = { oil: 1, ball: 1, drone: 1 };
const RING_SET = ['coin', 'oil', 'ball', 'drone', 'nitro', 'shield', 'ink', 'bomb'];

// 順位別の出現テーブル（1位 / 2-3位 / 4-6位 / 7-9位 / 10-12位）
const ITEM_TABLE = [
  { oil: 30, oil3: 10, ball: 22, ball3: 4, coin: 16, sonic: 8, frisbee: 4, bomb: 4, ring: 2 },
  { oil: 10, ball: 14, ball3: 10, drone: 20, drone3: 5, bomb: 8, fire: 8, frisbee: 8, coin: 6, sonic: 5, arm: 5, ink: 3 },
  { drone: 14, drone3: 14, nitro: 10, nitro3: 9, fire: 8, arm: 8, bomb: 6, ink: 6, laser: 7, frisbee: 6, stealth: 5, ring: 5, ball3: 4 },
  { drone3: 14, nitro3: 15, gold: 12, shield: 10, laser: 8, ink: 6, stealth: 6, ring: 8, arm: 6, rocket: 7, emp: 3 },
  { gold: 20, shield: 19, rocket: 18, nitro3: 12, emp: 8, drone3: 9, ring: 6, laser: 5, stealth: 3 },
];

