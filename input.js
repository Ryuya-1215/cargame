const EMPTY_PAD = () => ({ x: 0, y: 0, a: 0, b: 0, zl: 0, zr: 0, p: 0 });

function newPlayer(o) {
  return Object.assign({
    k: null, src: 'touch', name: '', color: '#fff', idx: 0, pad: EMPTY_PAD(), prev: {}, mprev: {}, steer: 0, lookBack: false,
    cam:{},
    hud: null, centerT: 0, toastT: 0, assist: G.assist, connected: true, conn: null, id: '', wasPad: false, gpIndex: -1,
  }, o);
}
const playerOf = k => G.players.find(P => P.k === k);
const assistOf = k => k.local && (k.assist != null ? k.assist : G.assist);

// コントローラー系の入力（スマホのパッド／キーボード／ゲームパッド）
function ctrlState(P) {
  if (P.src === 'pad') { const l = P.latch || {}; return { x: P.pad.x, y: P.pad.y, a: P.pad.a || l.a, b: P.pad.b || l.b, zl: P.pad.zl || l.zl, zr: P.pad.zr || l.zr, p: P.pad.p || l.p }; }
  if (P.src === 'kbd') return {
    x: (KB.ArrowRight ? 1 : 0) - (KB.ArrowLeft ? 1 : 0), y: (KB.ArrowDown ? 1 : 0) - (KB.ArrowUp ? 1 : 0),
    a: KB.ArrowUp ? 1 : 0, b: KB.ArrowDown ? 1 : 0, zl: KB.KeyZ ? 1 : 0, zr: (KB.ShiftLeft || KB.ShiftRight || KB.Space) ? 1 : 0, p: (KB.Escape || KB.KeyP) ? 1 : 0, ok: KB.Enter ? 1 : 0,
  };
  if (P.src === 'gp') {
    const gp = (navigator.getGamepads ? navigator.getGamepads() : [])[P.gpIndex];
    if (!gp) return EMPTY_PAD();
    const bt = i => (gp.buttons[i] && gp.buttons[i].pressed) ? 1 : 0;
    return { x: clamp((gp.axes[0] || 0) + bt(15) - bt(14), -1, 1), y: clamp((gp.axes[1] || 0) + bt(13) - bt(12), -1, 1), a: bt(1), b: bt(0), zl: bt(6) || bt(4), zr: bt(7) || bt(5), p: bt(9) };
  }
  return EMPTY_PAD();
}
function readPlayer(P, dt) {
  if (P.src === 'touch') return readInput(dt);
  if (P.src === 'cpu') return null;
  const c = ctrlState(P), pr = P.prev;
  const ax = Math.abs(c.x), target = ax < 0.12 ? 0 : Math.sign(c.x) * Math.min(1, (ax - 0.12) / 0.83);
  let rate = 14;
  if (P.src === 'kbd') { const growing = Math.abs(target) > Math.abs(P.steer) && Math.sign(target) === Math.sign(P.steer || target); rate = growing ? (P.k && P.k.drift ? 2.4 : 4) : 9; }
  P.steer += clamp(target - P.steer, -dt * rate, dt * rate);
  const inp = { steer: P.steer, accel: !!c.a, accelPressed: !!c.a && !pr.a, drift: !!c.zr, driftPressed: !!c.zr && !pr.zr, itemPressed: !!c.zl && !pr.zl, itemReleased: !c.zl && !!pr.zl };
  P.lookBack = !!c.b;
  P.prev = Object.assign({}, c);
  return inp;
}

function goRace(inps) {
  G.phase = 'race';
  G.players.forEach((P, i) => {
    const k = P.k, inp = inps[i]; if (!k || !inp) return;
    const held = inp.accel !== undefined ? inp.accel : inp.drift;
    if (held && k.startPress >= 1.0 && k.startPress < 1.85) { k.boostT = 1.4; toast('ロケットスタート！', k); sfx('boost'); }
    else if (held && k.startPress >= 0 && k.startPress < 1.0) { k.stallT = 1.0; toast('早すぎた…', k); }
  });
  for (const k of G.karts) if (!k.local && isSim(k) && Math.random() < 0.35) k.boostT = 1.2;
}
function checkEnd(dt) {
  if (G.phase !== 'race') return;
  const hs = G.karts.filter(k => k.human && k.online && !k.cpu || k.local);
  if (hs.length && hs.every(k => k.finished) && G.endTimer == null) G.endTimer = 3;
  if (G.firstFinishT != null && G.raceT - G.firstFinishT > 40 && G.endTimer == null) G.endTimer = 0.01;
  if (G.endTimer != null) { G.endTimer -= dt; if (G.endTimer <= 0) endRace(); }
}
function tick(dt) {
  if (!G.players.length || G.paused) return;
  const inps = G.players.map(P => readPlayer(P, dt));
  if (G.phase === 'countdown') {
    G.cdT += dt;
    G.players.forEach((P, i) => { const inp = inps[i]; if (!inp) return; const press = inp.accel !== undefined ? inp.accelPressed : inp.driftPressed; if (press) P.k.startPress = G.cdT; });
    const n = Math.floor(G.cdT);
    if (n !== G.cdShown) { G.cdShown = n; if (n < 3) { setCenter(String(3 - n), 1.2); sfx('cd'); } }
    if (G.cdT >= 3) { goRace(inps); setCenter('GO!', 1.0); sfx('go'); }
  } else if (G.phase === 'race' || G.phase === 'over') G.raceT += dt;
  for (const P of G.players) if (P.centerT > 0) { P.centerT -= dt; if (P.centerT <= 0 && P.hud) P.hud.center.textContent = ''; }
  G.players.forEach((P, i) => {
    const k = P.k; if (!k) return;
    let inp = inps[i];
    if (!inp || ((k.finished || IN.auto) && G.phase !== 'countdown')) inp = aiInput(k, dt);
    if (G.phase === 'countdown' && IN.auto) inp.drift = false;
    stepKart(k, inp, dt);
    if (G.phase === 'race') { itemInput(k, inp.itemPressed, inp.itemReleased); pickups(k); kartContacts(k, dt); }
  });
  if (G.role !== 'client') {
    cpuRubber();
    for (const k of G.karts) {
      if (k.local || !k.cpu) continue;
      const ai = aiInput(k, dt);
      stepKart(k, ai, dt);
      if (G.phase === 'race') { itemInput(k, ai.itemPressed, ai.itemReleased); pickups(k); kartContacts(k, dt); }
    }
    if (G.phase === 'race') World.step(dt);
    checkEnd(dt);
  } else {
    for (const b of G.boxes) if (b.lock > 0) b.lock -= dt;
    for (const c of G.coins) if (c.lock > 0) c.lock -= dt;
  }
  computePlaces();
  netT += dt;
  if (G.role === 'host' && netT > 1 / 15) { netT = 0; Net.broadcast(makeSnap()); }
  if (G.role === 'client' && netT > 1 / 20) { netT = 0; sendMyState(); }
}
