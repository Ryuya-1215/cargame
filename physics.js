
// ================= ゲーム状態 =================
const G = {
  role: 'solo',           // solo | host | client
  karts: [], me: null, projs: [], boxes: [], coins: [],
  phase: 'idle',          // idle | countdown | race | over
  cdT: 0, raceT: 0, assist: false, firstFinishT: null, endTimer: null,
  nextProj: 1, lastEmp: -99, myIndex: 0, sound: true,
};

const KART_COLORS = ['#c8102e', '#1b4fd1', '#0f8f4c', '#f2b705', '#ff5a00', '#6a2bc4', '#0aa5a5', '#d6336c', '#6b7078', '#eef0f2', '#18191b', '#7cc400'];
const CPU_NAMES = ['ナギ', 'トト', 'ミロ', 'サラ', 'ジン', 'ポポ', 'リカ', 'ダン', 'ユズ', 'ケン', 'モモ'];

function makeKart(i, o) {
  return Object.assign({
    i, name: 'CPU', color: KART_COLORS[i % 12], cpu: true, human: false, local: false, peer: null, online: true,
    s: 0, d: 0, h: 0, vh: 0, yAbs: 0, psi: 0, v: 0, lap: 0, prog: 0, place: i + 1, finished: false, ft: 0,
    drift: 0, dcharge: 0, hopT: 0, boostT: 0, spinT: 0, invT: 0, shrinkT: 0, shieldT: 0, stealthT: 0, rocketT: 0,
    goldT: 0, armT: 0, armLunge: 0, fireT: 0, fireN: 0, frisT: 0, frisN: 0, inkT: 0, squashT: 0, stallT: 0, spinBoostT: 0,
    coins: 0, items: [null, null], roul: 0, roulSlot: 0, roulItem: null, itemHeld: false, itemHoldT: 0, trailing: false,
    slipC: 0, slipT: 0, air: false, glide: false, trickWin: 0, trick: false, trickAnim: 0,
    startPress: -1, startHeld: false, cpuMul: 1, fl: 0, item0: '',
    ai: { lane: rand(-4, 4) * ROAD / 14, laneT: rand(2, 5), itemT: rand(1, 4), curveT: 0, skill: rand(0.95, 1.0), repeatT: 0 },
    netT: null,
  }, o || {});
}

const TIMERS = ['hopT', 'boostT', 'spinT', 'invT', 'shrinkT', 'shieldT', 'stealthT', 'rocketT', 'goldT', 'armT', 'armLunge', 'fireT', 'frisT', 'inkT', 'squashT', 'stallT', 'slipT', 'trickWin', 'trickAnim', 'spinBoostT'];

function kartFlags(k) {
  return (k.shieldT > 0 ? 1 : 0) | (k.rocketT > 0 ? 2 : 0) | (k.stealthT > 0 ? 4 : 0) | (k.shrinkT > 0 ? 8 : 0) | (k.armT > 0 ? 16 : 0) | (k.trailing ? 32 : 0)
    | (k.boostT > 0 ? 64 : 0) | (k.spinT > 0 ? 128 : 0) | (k.glide ? 256 : 0) | (k.squashT > 0 ? 512 : 0) | (k.trickAnim > 0 ? 1024 : 0) | (k.goldT > 0 ? 2048 : 0) | (k.spinBoostT > 0 ? 4096 : 0) | (k.slipT > 0 ? 8192 : 0);
}
const FL = { shield: 1, rocket: 2, stealth: 4, shrink: 8, arm: 16, trail: 32, boost: 64, spin: 128, glide: 256, squash: 512, trick: 1024, gold: 2048, sboost: 4096, slip: 8192 };
const isSim = k => k.local || (k.cpu && G.role !== 'client');

function setupCourseObjects() {
  G.boxes = []; G.coins = [];
  for (const s of FEAT.boxes) for (const f of [-0.64, -0.32, 0, 0.32, 0.64]) G.boxes.push({ s, d: f * ROAD, on: true, rt: 0 });
  for (const c of FEAT.coins) for (let j = 0; j < 6; j++) G.coins.push({ s: c.s + j * 3.2, d: c.d, on: true, rt: 0 });
}

// ================= カート物理 =================
function stepKart(k, inp, dt) {
  for (const f of TIMERS) if (k[f] > 0) k[f] = Math.max(0, k[f] - dt);
  const L = Track.L;
  // 時限アイテムの終了
  const s0 = k.items[0];
  if (s0 && s0.active) {
    if ((s0.type === 'gold' && k.goldT <= 0) || (s0.type === 'fire' && (k.fireT <= 0 || k.fireN <= 0)) || (s0.type === 'frisbee' && (k.frisT <= 0 || k.frisN <= 0)) || (s0.type === 'arm' && k.armT <= 0)) shiftSlot(k);
  }
  if (k.roul > 0) { k.roul -= dt; if (k.roul <= 0) { k.roul = 0; k.items[k.roulSlot] = newSlot(k.roulItem); if (k.local) sfx('get'); } }
  if (k.itemHeld) { k.itemHoldT += dt; if (k.itemHoldT > 0.22 && k.items[0] && TRAILABLE[k.items[0].type] && !k.items[0].tri) k.trailing = true; }

  const kc = Track.k(k.s);
  const grounded = !k.air;
  const offroad = grounded && (k.d > ROAD + 0.4 || k.d < -ROAD - 0.4);
  const onSand = grounded && FEAT.sand && FEAT.sand.some(r => k.s >= r.s0 && k.s <= r.s1); // 砂の上：少し遅く、曲がりにくい
  let top = VMAX * (1 + 0.01 * k.coins) * (k.cpuMul || 1);
  if (k.shrinkT > 0) top *= 0.78;
  const boosting = k.boostT > 0;
  if (offroad && !boosting && k.shieldT <= 0 && k.rocketT <= 0) top = Math.min(top, 13);
  if (onSand && !boosting) top *= 0.9;
  let bm = 1;
  if (k.boostT > 0) bm = 1.34;
  if (k.slipT > 0) bm = Math.max(bm, 1.15);
  if (k.shieldT > 0) bm = Math.max(bm, 1.16);
  if (k.rocketT > 0) bm = 1.62;
  top *= bm;
  if (k.spinT > 0 || k.stallT > 0 || G.phase === 'countdown') top = 0;
  const coast = inp.accel === false && k.rocketT <= 0;
  if (coast) top = 0;
  if (k.v < top) k.v = Math.min(top, k.v + (bm > 1 ? 45 : 15) * dt);
  else k.v = Math.max(top, k.v - (offroad ? 32 : k.spinT > 0 ? 34 : coast ? 7 : 11) * dt);

  // ハンドル
  const steer = inp.steer || 0;
  let yaw = 0;
  if (inp.driftPressed) { if (grounded && k.hopT <= 0) k.hopT = 0.2; if (k.air && k.trickWin > 0 && !k.trick) { k.trick = true; k.trickAnim = 0.5; if (k.local) sfx('trick'); } }
  if (k.spinT > 0 || G.phase === 'countdown') {
    k.drift = 0; k.dcharge = 0;
  } else if (k.rocketT > 0) {
    const des = Math.atan2(-k.d * 0.7, 14);
    yaw = (des - k.psi) * 5 + kc * k.v;
    k.drift = 0;
  } else {
    // ドリフト開始：ドリフトを押している間にハンドルを少しでも切れば始まる（押す順番はどちらでもOK）
    if (inp.drift && !k.drift && grounded && k.v > 10 && Math.abs(steer) > 0.12) { k.drift = Math.sign(steer); k.dcharge = 0; k.slideV = k.drift * 1.6; } // 外側へ少しだけ膨らむ（アウトドリフト）
    if (k.drift && (!inp.drift || k.v < 8)) {
      const lv = driftLevel(k);
      if (lv > 0) { k.boostT = Math.max(k.boostT, [0, 0.62, 1.67, 2.63][lv]); if (k.local) sfx('boost'); }
      k.drift = 0; k.dcharge = 0;
    }
    if (k.drift) {
      // 内側に切る=きつく、外側に切る=ゆるく。何も押さなくても中くらいで曲がり続ける
      // アウトドリフト：何も倒さないと大きな弧、内側に倒すと小さく、外側に倒すとほぼまっすぐ
      // 倒さない＝今のカーブにちょうど沿う角度（直線では緩い弧）。倒した量に比例して内側＝きつく／外側＝緩く
      const al = steer * k.drift;
      const follow = Math.max(0, -kc * k.drift) * k.v;
      const base = Math.max(0.2 * clamp(k.v / 18, 0.5, 1), follow);
      const rate = Math.max(0.03, base + (al >= 0 ? 0.36 * al : 0.22 * al));
      yaw = -k.drift * rate;
      // 進行方向が道と大きくずれていたら少し戻す（倒していない時ほど強く）
      yaw += -k.psi * 0.9 * (1 - Math.min(1, Math.abs(al)));
      // コースの端に近づいたら道へ戻す（アシストと同じ補正をドリフト中は常にかける）
      const dp = k.d + k.v * Math.sin(k.psi) * 0.7, lim = ROAD - 1.4;
      if (!assistOf(k)) { if (dp > lim) yaw -= (dp - lim) * 0.8; if (dp < -lim) yaw += (-lim - dp) * 0.8; }
      // ミニターボのチャージ：内側に倒していると速く（1秒あたり300）、それ以外は遅い（120）
      if (!k.air) k.dcharge += dt * (al >= 0.5 ? 300 : 120);
    } else {
      // 軽く押すとゆるく、押し続けるとしっかり曲がる
      const sc = steer * (0.45 + 0.55 * Math.abs(steer));
      yaw = -sc * 1.3 * clamp(k.v / 12, 0.3, 1);
    }
    if (k.air) yaw *= 0.55;
    if (onSand) yaw *= 0.84;
  }
  if (assistOf(k) && k.spinT <= 0 && !k.finished) {
    const dp = k.d + k.v * Math.sin(k.psi) * 0.7, lim = ROAD - 1.4;
    if (dp > lim) yaw -= (dp - lim) * 0.8;
    if (dp < -lim) yaw += (-lim - dp) * 0.8;
  }

  // フレネ座標での移動
  const den = Math.max(0.25, 1 - kc * k.d);
  const dsdt = k.v * Math.cos(k.psi) / den;
  k.psi += (yaw - kc * dsdt) * dt;
  if (k.psi > Math.PI) k.psi -= 2 * Math.PI; if (k.psi < -Math.PI) k.psi += 2 * Math.PI;
  const prevS = k.s;
  k.s += dsdt * dt;
  k.d += k.v * Math.sin(k.psi) * dt;
  if (k.slideV) { k.d += k.slideV * dt; k.slideV *= Math.exp(-dt * 3); if (Math.abs(k.slideV) < 0.05 || !k.drift) k.slideV = 0; }
  // 壁
  const wl = Track.wl(k.s), wr = Track.wr(k.s);
  const hard = k.rocketT > 0 || k.shieldT > 0;
  const wallHit = (dir) => { // 当たった角度に応じて減速（浅くこするだけなら少しだけ）
    const imp = Math.abs(Math.sin(k.psi));
    if (!hard) k.v *= 1 - Math.min(0.45, imp * 1.1);
    k.psi = -dir * Math.min(0.1, Math.abs(k.psi) * 0.3);
    if (imp > 0.15) { if (k.local) { sfx('bump'); vibrate(30, k); } if (k.drift && imp > 0.45) { k.drift = 0; k.dcharge = 0; } }
  };
  if (k.d > wl - 1) { k.d = wl - 1; if (k.psi > 0) wallHit(1); }
  if (k.d < -wr + 1) { k.d = -wr + 1; if (k.psi < 0) wallHit(-1); }

  // 縦方向（ジャンプ・グライダー）
  const roadY = trackY(k.s);
  const crossed = x => { const a = Track.wrap(prevS), b = Track.wrap(k.s); return a <= x && b > x && b - a < 50; };
  if (grounded) {
    for (const j of FEAT.jump) if (crossed(j.s) && Math.abs(k.d) < ROAD + 1 && k.v > 8) launch(k, 9.5, false);
    if (crossed(FEAT.glide.top)) launch(k, 6.5, true);
    k.yAbs = roadY;
  }
  if (k.air) {
    const g = k.glide ? 6 : 32;
    k.vh -= g * dt; if (k.glide) k.vh = Math.max(k.vh, -6);
    k.yAbs += k.vh * dt;
    if (k.glide && Track.wrap(k.s) > FEAT.glide.gap1 + 4 && Track.wrap(k.s) < FEAT.glide.gap1 + 200) k.glide = false;
    k.h = Math.max(0, k.yAbs - roadY);
    if (k.yAbs <= roadY && k.vh < 0) {
      if (Track.inGap(k.s)) { rescue(k); }
      else {
        k.air = false; k.glide = false; k.h = 0; k.vh = 0; k.yAbs = roadY;
        if (k.trick) { k.boostT = Math.max(k.boostT, 0.75); if (k.local) sfx('boost'); }
        k.trick = false;
      }
    }
  } else k.h = 0;
  if (!k.air && Track.inGap(k.s)) rescue(k);

  // ダッシュ板・ポール
  if (!k.air) {
    for (const p of FEAT.dash) if (Math.abs(Track.ds(p.s, k.s) - 3) < 3.2 && Math.abs(k.d - p.d) < 3.4) { if (k.boostT < 0.8 && k.local) sfx('boost'); k.boostT = Math.max(k.boostT, 0.95); }
    for (const p of FEAT.bumpers) { const a = Track.ds(p.s, k.s), b = k.d - p.d; if (Math.abs(a) < 1.6 && Math.abs(b) < 1.8) { k.d = p.d + Math.sign(b || 1) * 1.8; k.boostT = Math.max(k.boostT, 0.55); k.spinBoostT = 0.4; if (k.local) sfx('ping'); } }
  }
  // 周回
  if (k.s >= L) { k.s -= L; k.lap++; onLap(k); } else if (k.s < 0) { k.s += L; k.lap--; }
  k.prog = k.lap * L + k.s;
  k.steerVis = k.spinT > 0 ? 0 : (k.drift ? k.drift * 0.6 + steer * 0.4 : steer);
  k.fl = kartFlags(k);
  k.item0 = k.items[0] ? k.items[0].type : '';
}

function trackY(s) { const [i, j, f] = (() => { const x = Track.wrap(s) / Track.res; const i = Math.floor(x); return [i % Track.N, (i + 1) % Track.N, x - i]; })(); return lerp(Track.P[i * 3 + 1], Track.P[j * 3 + 1], f); }
function driftLevel(k) { return k.dcharge >= 870 ? 3 : k.dcharge >= 570 ? 2 : k.dcharge >= 270 ? 1 : 0; }
function launch(k, vh, glide) { k.air = true; k.vh = vh; k.glide = glide; k.trickWin = 0.45; k.trick = false; k.yAbs = trackY(k.s) + 0.05; if (k.cpu && !k.local) k.trick = Math.random() < 0.7; if (k.trick) k.trickAnim = 0.5; }
function rescue(k) {
  k.s = FEAT.glide.gap1 + 4; k.d = 0; k.psi = 0; k.v = 0; k.air = false; k.glide = false; k.h = 0; k.vh = 0; k.yAbs = trackY(k.s); k.stallT = 1.3; k.invT = 2;
  if (k.local) toast('救助ドローンが引き上げた！', k);
}
function onLap(k) {
  if (k.lap > LAPS && !k.finished) {
    k.finished = true; k.ft = G.raceT;
    if (k.local) onMyFinish(k);
    if (G.role !== 'client' && k.human && G.firstFinishT == null) G.firstFinishT = G.raceT;
  } else if (k.local && k.lap >= 2 && k.lap <= LAPS) { toast(k.lap === LAPS ? 'ファイナルラップ！' : `LAP ${k.lap}/${LAPS}`, k); sfx('lap'); }
}

// ================= アイテム =================
function newSlot(type) {
  const def = ITEMS[type];
  if (def.base) return { type: def.base, n: def.n, tri: true };
  if (type === 'ring') return { type: 'ring', n: 1, list: RING_SET.slice() };
  return { type, n: 1 };
}
function shiftSlot(k) { k.items[0] = k.items[1]; k.items[1] = null; k.trailing = false; k.itemHeld = false; if (k.roul > 0 && k.roulSlot === 1 && !k.items[0]) k.roulSlot = 0; }
function consume(k) { const s = k.items[0]; if (!s) return; s.n--; if (s.n <= 0) shiftSlot(k); }
function rollItem(place) {
  const b = place <= 1 ? 0 : place <= 3 ? 1 : place <= 6 ? 2 : place <= 9 ? 3 : 4;
  for (let tries = 0; tries < 20; tries++) {
    const tb = ITEM_TABLE[b]; let tot = 0; for (const x in tb) tot += tb[x];
    let r = Math.random() * tot, it = 'oil';
    for (const x in tb) { r -= tb[x]; if (r <= 0) { it = x; break; } }
    if (it === 'laser' && G.projs.some(p => p.type === 'laser')) continue;
    if (it === 'emp' && G.raceT - G.lastEmp < 18) continue;
    return it;
  }
  return 'coin';
}
function startRoulette(k) {
  if (k.roul > 0) return;
  let slot = k.items[0] ? (k.items[1] ? -1 : 1) : 0;
  if (slot < 0) return;
  k.roul = k.cpu ? 0.9 : 1.3; k.roulSlot = slot; k.roulItem = rollItem(k.place);
  if (k.local) sfx('roul');
}
function giveItem(k, type) { if (!k.items[0]) k.items[0] = newSlot(type); else if (!k.items[1]) k.items[1] = newSlot(type); }

function pickups(k) {
  if (k.finished && !k.cpu) return;
  for (let i = 0; i < G.boxes.length; i++) {
    const b = G.boxes[i];
    if (b.on && Math.abs(Track.ds(b.s, k.s)) < 3.0 && Math.abs(k.d - b.d) < 2.6 && k.h < 4) {
      b.on = false; b.rt = 2.6; startRoulette(k); if (k.local) sfx('box');
      if (G.role === 'client') Net.send({ t: 'box', i });
    }
  }
  for (let i = 0; i < G.coins.length; i++) {
    const c = G.coins[i];
    if (c.on && Math.abs(Track.ds(c.s, k.s)) < 2.4 && Math.abs(k.d - c.d) < 1.8 && k.h < 3) {
      c.on = false; c.rt = 12; k.coins = Math.min(10, k.coins + 1); if (k.local) sfx('coin');
      if (G.role === 'client') Net.send({ t: 'coin', i });
    }
  }
}

// アイテムボタン処理（人間・CPU共通）
function itemInput(k, pressed, released) {
  const sl = k.items[0];
  if (pressed && sl && k.spinT <= 0) {
    if (sl.active) activeUse(k, sl);
    else if (TRAILABLE[sl.type] && !sl.tri) { k.itemHeld = true; k.itemHoldT = 0; }
    else fireItem(k, sl);
  }
  if (released && k.itemHeld) {
    k.itemHeld = false; k.trailing = false;
    if (k.items[0] && TRAILABLE[k.items[0].type]) fireItem(k, k.items[0]);
  }
}
function activeUse(k, sl) {
  if (sl.type === 'gold') { k.boostT = Math.max(k.boostT, 0.75); if (k.local) sfx('boost'); }
  else if (sl.type === 'fire' && k.fireN > 0) { k.fireN--; spawn(k, 'fire'); if (k.fireN <= 0) shiftSlot(k); }
  else if (sl.type === 'frisbee' && k.frisN > 0) { k.frisN--; spawn(k, 'frisbee'); if (k.frisN <= 0) shiftSlot(k); }
  else if (sl.type === 'arm') { k.armLunge = 0.45; k.boostT = Math.max(k.boostT, 0.45); }
}
function fireItem(k, sl, sub) {
  const type = sub || sl.type;
    if(k.local)sfx('use-'+type);
  switch (type) {
    case 'oil': case 'ball': case 'drone': case 'bomb': case 'laser': case 'ink': case 'emp': case 'sonic':
      spawn(k, type); break;
    case 'nitro': k.boostT = Math.max(k.boostT, 1.15); if (k.local) sfx('boost'); break;
    case 'gold': sl.active = true; k.goldT = 7.5; k.boostT = Math.max(k.boostT, 0.75); if (k.local) sfx('boost'); return;
    case 'rocket': k.rocketT = 4.5; k.drift = 0; if (k.local) sfx('rocket'); break;
    case 'shield': k.shieldT = 7.5; if (k.local) sfx('shield'); break;
    case 'fire': sl.active = true; k.fireT = 8; k.fireN = 10; activeUse(k, sl); return;
    case 'frisbee': sl.active = true; k.frisT = 12; k.frisN = 3; activeUse(k, sl); return;
    case 'arm': sl.active = true; k.armT = 8; if (k.local) sfx('shield'); return;
    case 'stealth': k.stealthT = 6; spawn(k, 'steal'); if (k.local) sfx('stealth'); break;
    case 'coin': k.coins = Math.min(10, k.coins + 2); if (k.local) sfx('coin'); break;
    case 'ring': {
      const nx = sl.list.shift();
      if (nx) fireItem(k, { type: nx, n: 1 }, nx);
      if (!sl.list.length && k.items[0] === sl) shiftSlot(k);
      return;
    }
  }
  if (!sub) consume(k);
}

function spawn(k, type) {
  const p = { type, owner: k.i, s: k.s, d: k.d, h: k.h, psi: k.psi, v: k.v, prog: k.prog };
  if (k.local) sfx(type === 'emp' ? 'emp' : type === 'sonic' ? 'sonic' : 'throw');
  if (G.role === 'client') Net.send({ t: 'use', p });
  else World.spawn(p);
}

// ================= ワールド（親機・ソロで動く） =================
const World = {
  spawn(p) {
    const o = G.karts[p.owner];
    const add = x => { x.id = G.nextProj++; x.owner = p.owner; x.age = 0; G.projs.push(x); return x; };
    switch (p.type) {
      case 'oil': add({ type: 'oil', s: p.s - 3.4, d: p.d, h: 0 }); break;
      case 'ball': add({ type: 'ball', s: p.s + 2.6, d: p.d, h: 0.6, psi: p.psi, v: 54, life: 14 }); break;
      case 'fire': add({ type: 'fire', s: p.s + 2.4, d: p.d + rand(-0.4, 0.4), h: 0.6, psi: p.psi + rand(-0.08, 0.08), v: 50, life: 2.6 }); break;
      case 'drone': {
        let tgt = null, best = 1e9;
        for (const x of G.karts) { const dd = x.prog - p.prog; if (x.i !== p.owner && dd > 0 && dd < best && !x.finished) { best = dd; tgt = x; } }
        add({ type: 'drone', s: p.s + 2.6, d: p.d, h: 0.8, v: 50, life: 12, target: tgt ? tgt.i : -1 });
        break;
      }
      case 'bomb': add({ type: 'bomb', s: p.s + 2.5, d: p.d, h: 1, vs: Math.max(p.v, 10) + 14, vh: 9, phase: 'fly', fuse: 3.2 }); break;
      case 'laser': add({ type: 'laser', s: p.s + 3, d: p.d, h: 10, phase: 'travel', t: 0 }); break;
      case 'frisbee': add({ type: 'frisbee', s: p.s + 2.5, d: p.d, h: 1, psi: p.psi, v: 58, phase: 'out', t: 0, hit: {} }); break;
      case 'ink': for (const x of G.karts) if (x.prog > p.prog && x.i !== p.owner) hitKart(x, 'ink'); fxAll({ k: 'ink', s: p.s, d: p.d }); break;
      case 'emp': G.lastEmp = G.raceT; for (const x of G.karts) if (x.i !== p.owner) hitKart(x, 'emp'); fxAll({ k: 'emp', s: p.s, d: p.d }); break;
      case 'sonic':
        for (const x of G.karts) if (x.i !== p.owner && Math.abs(Track.ds(p.s, x.s)) < 11 && Math.abs(x.d - p.d) < 11) hitKart(x, 'spin');
        G.projs = G.projs.filter(q => !(Math.abs(Track.ds(p.s, q.s)) < 13 && Math.abs(q.d - p.d) < 13 && q.owner !== p.owner));
        fxAll({ k: 'sonic', s: p.s, d: p.d });
        break;
      case 'steal': {
        const vic = G.karts.filter(x => x.i !== p.owner && x.item0 && !(x.fl & FL.stealth));
        if (!vic.length) break;
        const v = pick(vic), type = v.item0;
        if (isSim(v)) { if (v.items[0]) shiftSlot(v); } else Net.sendTo(v, { t: 'hit', kind: 'stolen' });
        if (isSim(o)) giveItem(o, type); else Net.sendTo(o, { t: 'give', type });
        if (o.local) toast(`${v.name} から ${ITEMS[type] ? ITEMS[type].name : 'アイテム'} を盗んだ！`, o);
        break;
      }
    }
  },
  explode(s, d, r) {
    for (const x of G.karts) if (Math.abs(Track.ds(s, x.s)) < r && Math.abs(x.d - d) < r && x.h < 6) hitKart(x, 'tumble');
    fxAll({ k: 'boom', s, d, r });
  },
  step(dt) {
    // ボックス・コインの復活
    for (const b of G.boxes) if (!b.on) { b.rt -= dt; if (b.rt <= 0) b.on = true; }
    for (const c of G.coins) if (!c.on) { c.rt -= dt; if (c.rt <= 0) c.on = true; }
    const leader = G.karts.find(x => x.place === 1);
    const kill = new Set();
    for (const p of G.projs) {
      p.age += dt;
      if (p.type === 'ball' || p.type === 'fire' || (p.type === 'frisbee' && p.phase === 'out')) {
        moveFrenet(p, dt);
        if (Track.inGap(p.s) && p.type !== 'frisbee') kill.add(p);
        if (p.type === 'frisbee') { p.t += dt; if (p.t > 1.0) { p.phase = 'back'; p.t = 0; } }
        else if (p.age > p.life) kill.add(p);
      } else if (p.type === 'frisbee') {
        const o = G.karts[p.owner]; p.t += dt;
        const a = Track.ds(p.s, o.s);
        p.s += clamp(a, -66 * dt, 66 * dt) + o.v * dt * 0.6; p.d += clamp(o.d - p.d, -30 * dt, 30 * dt);
        if ((Math.abs(a) < 2 && Math.abs(o.d - p.d) < 2) || p.t > 2.6) kill.add(p);
      } else if (p.type === 'drone') {
        const t = p.target >= 0 ? G.karts[p.target] : null;
        let ds = t ? Track.ds(p.s, t.s) : 999;
        if (t && ds > -3 && ds < 400) { const rate = ds < 40 ? 22 : 9; p.d += clamp(t.d - p.d, -rate * dt, rate * dt); }
        else p.d += clamp(-p.d, -6 * dt, 6 * dt);
        p.s += p.v * dt;
        const wl = Track.wl(p.s), wr = Track.wr(p.s); p.d = clamp(p.d, -wr + 1, wl - 1);
        if (p.age > p.life) kill.add(p);
      } else if (p.type === 'laser') {
        p.t += dt;
        const t = leader;
        if (!t) { kill.add(p); continue; }
        if (p.phase === 'travel') {
          const ds = Track.ds(p.s, t.s);
          p.s += clamp(ds, -999, 105 * dt); p.d += clamp(t.d - p.d, -20 * dt, 20 * dt);
          if (Math.abs(ds) < 6 || p.t > 25) { p.phase = 'hover'; p.t = 0; }
        } else if (p.phase === 'hover') {
          p.s = t.s; p.d = t.d; p.h = 10 - p.t * 3;
          if (p.t > 1.25) { this.explode(p.s, p.d, 7.5); kill.add(p); }
        }
      } else if (p.type === 'bomb') {
        if (p.phase === 'fly') { p.s += p.vs * dt; p.vh -= 26 * dt; p.h += p.vh * dt; if (p.h <= 0.5) { p.h = 0.5; p.phase = 'sit'; } if (Track.inGap(p.s)) kill.add(p); }
        else {
          p.fuse -= dt;
          let near = p.fuse <= 0;
          for (const x of G.karts) if (Math.abs(Track.ds(p.s, x.s)) < 3.8 && Math.abs(x.d - p.d) < 3.2 && x.h < 3) near = true;
          if (near) { this.explode(p.s, p.d, 8); kill.add(p); }
        }
      }
      // カートとの当たり判定
      if (kill.has(p) || p.type === 'laser' || p.type === 'bomb') continue;
      const r = p.type === 'oil' ? 1.8 : p.type === 'frisbee' ? 2.1 : 1.75;
      for (const x of G.karts) {
        if (x.fl & FL.stealth) continue;
        if (x.i === p.owner && (p.type === 'frisbee' || p.age < (p.type === 'oil' ? 0.9 : 0.5))) continue;
        const a = Track.ds(p.s, x.s);
        if (Math.abs(a) < r + 1.0 && Math.abs(x.d - p.d) < r && Math.abs(x.h - (p.h || 0)) < 2.6) {
          if (p.type === 'frisbee') { if (!p.hit[x.i]) { p.hit[x.i] = 1; hitKart(x, 'spin'); } continue; }
          if ((x.fl & FL.trail) && a < 0) hitKart(x, 'trail');
          else hitKart(x, 'spin');
          kill.add(p); break;
        }
      }
    }
    // 投げ物同士の相殺
    const live = G.projs.filter(p => !kill.has(p) && p.type !== 'laser');
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (a.type === 'frisbee' && b.type === 'frisbee') continue;
      if (Math.abs(Track.ds(a.s, b.s)) < 1.6 && Math.abs(a.d - b.d) < 1.6) { if (a.type !== 'frisbee') kill.add(a); if (b.type !== 'frisbee') kill.add(b); if (a.type === 'bomb' || b.type === 'bomb') this.explode(a.s, a.d, 8); }
    }
    // パワーアームの食いつき
    for (const x of G.karts) {
      x._armCD = Math.max(0, (x._armCD || 0) - dt);
      if (!(x.fl & FL.arm) || x._armCD > 0) continue;
      const reach = x.armLunge > 0 ? 8 : 5.5;
      for (const y of G.karts) {
        if (y === x || (y.fl & FL.stealth)) continue;
        const a = Track.ds(x.s, y.s);
        if (a > 0 && a < reach && Math.abs(y.d - x.d) < 3) {
          hitKart(y, 'spin'); x._armCD = 0.8;
          if (isSim(x)) x.boostT = Math.max(x.boostT, 0.6); else Net.sendTo(x, { t: 'boost', dur: 0.6 });
          fxAll({ k: 'chomp', s: y.s, d: y.d });
          break;
        }
      }
      for (const p of G.projs) if (p.type !== 'laser' && Math.abs(Track.ds(x.s, p.s) - 2.5) < 3 && Math.abs(p.d - x.d) < 2.5 && p.owner !== x.i) { kill.add(p); x._armCD = 0.5; if (isSim(x)) x.boostT = Math.max(x.boostT, 0.5); else Net.sendTo(x, { t: 'boost', dur: 0.5 }); }
    }
    if (kill.size) G.projs = G.projs.filter(p => !kill.has(p));
  },
};
function moveFrenet(p, dt) {
  const kc = Track.k(p.s);
  const ds = p.v * Math.cos(p.psi) / Math.max(0.25, 1 - kc * p.d);
  p.psi -= kc * ds * dt;
  p.s += ds * dt; p.d += p.v * Math.sin(p.psi) * dt;
  const wl = Track.wl(p.s), wr = Track.wr(p.s);
  if (p.d > wl - 0.8) { p.d = wl - 0.8; p.psi = -Math.abs(p.psi); }
  if (p.d < -wr + 0.8) { p.d = -wr + 0.8; p.psi = Math.abs(p.psi); }
  if (Math.abs(p.psi) > 1.2) p.psi = Math.sign(p.psi) * 1.2;
}

function hitKart(k, kind) {
  if (isSim(k)) applyHit(k, kind);
  else Net.sendTo(k, { t: 'hit', kind });
}
function applyHit(k, kind) {
  if(kind!=='stolen')fxAll({k:kind,s:k.s,d:k.d});
  if (kind === 'ink') { if (k.stealthT > 0) return; k.inkT = 4.2; if (k.local) showInk(k); return; }
  if (kind === 'trail') { if (k.items[0]) shiftSlot(k); return; }
  if (kind === 'stolen') { if (k.items[0]) shiftSlot(k); if (k.local) toast('アイテムを盗まれた！', k); return; }
  if (k.shieldT > 0 || k.rocketT > 0 || k.stealthT > 0) return;
  if (kind === 'emp') {
    k.shrinkT = 5; k.items = [null, null]; k.roul = 0; k.trailing = false; k.itemHeld = false;
    k.goldT = k.fireT = k.frisT = k.armT = 0; k.spinT = Math.max(k.spinT, 0.5); k.v *= 0.6; k.drift = 0;
    if (k.local) { sfx('emp'); flash(); vibrate(200, k); }
    return;
  }
  if (k.invT > 0) return;
  const s0 = k.items[0];
  if (kind === 'spin' && s0 && s0.tri && PROTECT3[s0.type]) { consume(k); if (k.local) sfx('bump'); return; }
  if (kind === 'tumble') { k.spinT = 1.5; k.v *= 0.15; k.air = true; k.vh = 8; k.yAbs = trackY(k.s) + 0.1; k.glide = false; dropCoins(k, 3); k.invT = 2.0; }
  else { k.spinT = 1.0; k.v *= 0.4; dropCoins(k, 2); k.invT = 1.4; if (kind === 'squash') k.squashT = 1.2; }
  k.drift = 0; k.dcharge = 0; k.trailing = false; k.itemHeld = false;
  if (k.local) { sfx('hit'); vibrate(120, k); }
}
function dropCoins(k, n) { k.coins = Math.max(0, k.coins - n); }

// ================= カート同士の接触・スリップストリーム =================
function kartContacts(a, dt) {
  if (a.stealthT > 0) return;
  let slip = false;
  for (const b of G.karts) {
    if (b === a || (b.fl & FL.stealth)) continue;
    const ds = Track.ds(a.s, b.s), dd = b.d - a.d;
    if (Math.abs(ds) < 2.45 && Math.abs(dd) < 1.65 && Math.abs(a.h - b.h) < 1.5) {
      const bAtk = b.fl & (FL.shield | FL.rocket), aAtk = a.shieldT > 0 || a.rocketT > 0;
      if (bAtk && !aAtk) { applyHit(a, 'spin'); continue; }
      if ((a.shrinkT > 0) && !(b.fl & FL.shrink)) { applyHit(a, 'squash'); continue; }
      const push = (1.65 - Math.abs(dd)) * 0.6 + 0.05;
      a.d -= Math.sign(dd || (a.i < b.i ? 1 : -1)) * push;
      if (Track.inAnti(a.s)) { a.boostT = Math.max(a.boostT, 0.5); a.spinBoostT = 0.4; if (a.local) sfx('ping'); }
      else if (ds > 0 && a.v > b.v) a.v *= 0.985;
    }
    if (ds > 4 && ds < 16 && Math.abs(dd) < 2.2 && a.v > 18 && !a.air) slip = true;
  }
  if (slip) { a.slipC += dt; if (a.slipC > 1.1) { a.slipT = 1.2; a.slipC = 0; if (a.local) sfx('boost'); } }
  else a.slipC = Math.max(0, a.slipC - dt * 2);
}

// ================= CPU =================
function aiInput(k, dt) {
  const ai = k.ai, inp = { steer: 0, drift: false, driftPressed: false, itemPressed: false, itemReleased: false };
  ai.laneT -= dt; if (ai.laneT <= 0) { ai.lane = rand(-4.5, 4.5) * ROAD / 14; ai.laneT = rand(2.5, 6); }
  const look = k.s + 16 + k.v * 0.35;
  const kk = (Track.k(look) + Track.k(look + 12)) * 0.5;
  let target = clamp(kk * 450, -ROAD * 0.62, ROAD * 0.62) + ai.lane;
  for (const p of G.projs) {
    if (p.type !== 'oil' && p.type !== 'bomb') continue;
    const a = Track.ds(k.s, p.s);
    if (a > 2 && a < 30 && Math.abs(p.d - target) < 3.5) target += p.d > target ? -5 : 5;
  }
  target = clamp(target, -ROAD + 1.5, ROAD - 1.5);
  const kc = Track.k(k.s);
  const des = Math.atan2(target - k.d, 9 + k.v * 0.45);
  const want = kc * k.v + (des - k.psi) * 3.6;
  const need = clamp(-want / (1.3 * clamp(k.v / 12, 0.3, 1)), -1, 1);
  inp.steer = Math.sign(need) * (Math.sqrt(0.45 * 0.45 + 2.2 * Math.abs(need)) - 0.45) / 1.1; // sc = s*(0.45+0.55|s|) の逆算
  if (Math.abs(kc) > 0.011) { ai.curveT += dt; if (ai.curveT > 1.7) { k.boostT = Math.max(k.boostT, 0.45); ai.curveT = 0; } } else ai.curveT = Math.max(0, ai.curveT - dt);
  // アイテム
  const sl = k.items[0];
  if (sl && k.roul <= 0) {
    ai.itemT -= dt;
    if (sl.active) { ai.repeatT -= dt; if (ai.repeatT <= 0) { inp.itemPressed = true; ai.repeatT = sl.type === 'gold' ? 0.7 : sl.type === 'fire' ? 0.45 : 1.3; } }
    else if (ai.itemT <= 0) {
      inp.itemPressed = true; inp.itemReleased = true;
      ai.itemT = sl.tri ? rand(0.6, 2) : rand(1.5, 5);
    }
  }
  return inp;
}
function cpuRubber() {
  const hs = G.karts.filter(k => k.human && !k.finished);
  if (!hs.length) return;
  const best = Math.max(...hs.map(k => k.prog));
  for (const k of G.karts) {
    if (!k.cpu) continue;
    const diff = k.prog - best;
    const rb = diff < -60 ? 1.06 : diff > 60 ? 0.93 : 1 - diff / 60 * 0.035;
    k.cpuMul = k.ai.skill * rb;
  }
}

function computePlaces() {
  const arr = G.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.ft - b.ft;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.prog - a.prog;
  });
  arr.forEach((k, n) => k.place = n + 1);
}
