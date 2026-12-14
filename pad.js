const PADC = { s: EMPTY_PAD(), conn: null, last: 0, dirty: false, code: '', name: '', st: null, timer: null, wake: null };
// 接続エラーの説明
function peerErrText(type, asPad) {
  switch (type) {
    case 'peer-unavailable': return 'その番号のゲーム画面が見つかりません。パソコンで「ゲーム画面を開く」を押して表示された4桁か確認してください（番号は開くたびに変わります）。';
    case 'browser-incompatible': return 'このブラウザでは通信できません。SafariかChromeで開いてください（LINEなどのアプリ内ブラウザでは使えません）。';
    case 'network': case 'server-error': case 'socket-error': case 'socket-closed': case 'disconnected':
      return '接続用のサーバーにつながりませんでした。ネット接続を確認して、もう一度試してください。' + (location.protocol === 'file:' ? '（ファイルを直接開いている場合は、GitHub PagesなどのURLで開いてください）' : '');
    default: return '接続エラーが起きました（' + type + '）。もう一度試してください。';
  }
}
const RETRY_TYPES = ['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'];
function padJoin(code, name, attempt) {
  attempt = attempt || 0;
  if (!/^\d{4}$/.test(code)) {
    showScreen('padjoin'); $('pjCode').value = code || ''; $('pjName').value = name || '';
    $('pjErr').textContent = 'パソコンで「ゲーム画面を開く」を押すと出る4桁の番号を入れてください。'; return;
  }
  if (!window.Peer) { showScreen('padjoin'); $('pjErr').textContent = '通信ライブラリを読み込めませんでした。ネット接続を確認してページを開き直してください。'; return; }
  Net.close(); PADC.code = code; PADC.name = name;
  showScreen('padjoin'); $('pjCode').value = code; $('pjName').value = name;
  $('pjErr').textContent = attempt ? `接続中…（再試行 ${attempt}回目）` : '接続中…';
  const peer = new Peer(Net.opts()); Net.peer = peer;
  let opened = false, done = false;
  const fail = (msg, type) => {
    if (done) return; done = true; clearTimeout(to);
    if (type && RETRY_TYPES.includes(type) && attempt < 2) { setTimeout(() => padJoin(code, name, attempt + 1), 1500); return; }
    $('pjErr').textContent = msg; Net.close();
  };
  const to = setTimeout(() => fail(opened ? 'パソコンから応答がありません。パソコン側のゲーム画面が開いたままか確認してください。' : 'パソコンまで届きませんでした。番号と、パソコンとスマホが同じWi-Fiにつながっているかを確認してください。'), 15000);
  peer.on('open', () => {
    const conn = peer.connect(PEER_PREFIX + code, { reliable: true }); PADC.conn = conn;
    conn.on('open', () => { opened = true; conn.send({ t: 'phello', name, car: +(store('cbk_car') || 0) }); });
    conn.on('data', d => { if (d && (d.t === 'pok' || d.t === 'pdeny' || d.t === 'deny')) { done = true; clearTimeout(to); } padOnData(d); });
    conn.on('close', () => padLost());
    conn.on('error', () => fail('パソコンとの通信が切れました。もう一度試してください。'));
  });
  peer.on('error', e => fail(peerErrText(e.type, true), e.type));
}
function padOnData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'pok') { store('cbk_padcode', PADC.code); G.role = 'pad'; showPadScreen(); padApplyStatus(Object.assign({ ph: 'lobby' }, d)); }
  else if (d.t === 'pdeny' || d.t === 'deny') { $('pjErr').textContent = d.why; Net.close(); }
  else if (d.t === 'pst') padApplyStatus(d);
  else if (d.t === 'icon') {
    const n = Math.max(1, Math.min(16, d.k | 0)), i = d.i | 0; if (i < 0 || i >= n) return;
    PADC.icons = PADC.icons && PADC.icons.length === n ? PADC.icons : Array.from({ length: n }, () => ({ n: '', img: '' }));
    PADC.icons[i] = { n: String(d.n || '').slice(0, 20), img: typeof d.img === 'string' && d.img.startsWith('data:image/') ? d.img : '' };
    if (PADC.st) padApplyStatus(PADC.st);
  }
  else if (d.t === 'vib') { try { navigator.vibrate && navigator.vibrate(d.ms); } catch (e) { } }
}
function padLost() {
  if (G.role !== 'pad') return;
  G.role = 'solo'; $('padscreen').classList.remove('on'); clearInterval(PADC.timer);
  showScreen('padjoin'); $('pjErr').textContent = 'パソコンとの接続が切れました。もう一度「接続」を押してください';
}
function showPadScreen() {
  for (const s of ['title', 'lobby', 'results', 'padjoin', 'tvlobby']) $(s).classList.remove('on');
  $('padscreen').classList.add('on');
  padRotateCheck();
  clearInterval(PADC.timer);
  PADC.timer = setInterval(() => { const now = performance.now(); if (PADC.dirty || now - PADC.last > 100) padSend(); }, 25);
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => PADC.wake = w).catch(() => { }); } catch (e) { }
}
function padSend() {
  const c = PADC.conn; if (!c || !c.open) return;
  try { c.send(Object.assign({ t: 'pin' }, PADC.s)); } catch (e) { }
  PADC.last = performance.now(); PADC.dirty = false;
}
const PH_TXT = { lobby: 'パソコンの画面を見てね', countdown: 'スタート直前！', race: 'レース中', over: 'レース終了！ 結果はパソコンの画面で' };
function padCarStep(dir) {
  if (!PADC.icons || !PADC.st || !PADC.conn) return;
  const n = PADC.icons.length || VEHICLES.length, v = (((PADC.st.car | 0) + dir) % n + n) % n;
  PADC.st.car = v; store('cbk_car', String(v)); padApplyStatus(PADC.st);
  try { PADC.conn.send({ t: 'car', v }); } catch (e) { }
}
document.querySelectorAll('#pCar .pcarr').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); padCarStep(+b.dataset.d); }));
function padApplyStatus(d) {
  PADC.st = d;
  const b = $('pBadge'); b.textContent = 'P' + (d.idx + 1); b.style.background = d.color; b.style.color = ['#f2b705', '#eef0f2', '#7cc400'].includes(d.color) ? '#111' : '#fff';
  let s = PH_TXT[d.ph] || '';
  if (d.ph === 'lobby') s = d.p1 ? 'Aボタンでレース開始' : 'P1がスタートするのを待っています';
  if ((d.ph === 'race' || d.ph === 'countdown') && d.place) s = `${d.place}位 ・ LAP ${d.lap}/${d.laps} ${d.item || ''}`;
  if (d.ph === 'over') s = 'レース終了！ Aで「もう一度」';
  $('pStatus').textContent = s;
  // ロビーでは乗り物を選べる
  try {
    const pc = $('pCar'), picking = d.ph === 'lobby' && PADC.icons;
    pc.classList.toggle('on', !!picking);
    if (picking) { const it = PADC.icons[d.car | 0] || PADC.icons[0] || {}; const im = $('pCarImg'); if (it.img && im.getAttribute('src') !== it.img) im.src = it.img; im.style.visibility = it.img ? 'visible' : 'hidden'; $('pCarName').textContent = it.n || '読み込み中…'; }
  } catch (e) { }
  const pp = $('pPause'), box = $('pPauseBtns');
  if (d.ph === 'paused') {
    pp.classList.add('on');
    const key = (d.mine ? 'm' : 'o') + d.assist + d.by;
    if (box.dataset.key !== key) {
      box.dataset.key = key; box.innerHTML = '';
      if (d.mine) {
        for (const [act, label, cls] of [['resume', 'つづける', ''], ['assist', 'アシスト：' + (d.assist ? 'ON' : 'OFF'), 'blue'], ['restart', 'やり直す', 'gray'], ['quit', 'ゲームを終了', 'gray']]) {
          const bt = document.createElement('button'); bt.className = 'btn ' + cls; bt.textContent = label;
          bt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { PADC.conn.send({ t: 'pmenu', act }); } catch (x) { } });
          box.append(bt);
        }
      } else { const t = document.createElement('div'); t.style.fontSize = '3.4vh'; t.textContent = `${d.by} がポーズ中です`; box.append(t); }
    }
  } else { pp.classList.remove('on'); box.dataset.key = ''; }
}
function padRotateCheck() { $('pRotate').classList.toggle('on', G.role === 'pad' && innerHeight > innerWidth); }
addEventListener('resize', padRotateCheck);
// ボタン
document.querySelectorAll('#padscreen [data-k]').forEach(el => {
  const k = el.dataset.k, real = ['a', 'b', 'zl', 'zr', 'p'].includes(k);
  const on = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) { } el.classList.add('on'); if (real) { PADC.s[k] = 1; PADC.dirty = true; padSend(); } try { navigator.vibrate && navigator.vibrate(8); } catch (x) { } goFull(); };
  const off = e => { el.classList.remove('on'); if (real) { PADC.s[k] = 0; PADC.dirty = true; padSend(); } };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
  el.addEventListener('contextmenu', e => e.preventDefault());
});
// 左スティック
(() => {
  const zone = $('pStick'), base = $('pBase'), knob = $('pKnob'); let pid = null;
  const upd = e => {
    const r = base.getBoundingClientRect(), R = r.width * 0.42;
    let x = (e.clientX - (r.left + r.width / 2)) / R, y = (e.clientY - (r.top + r.height / 2)) / R;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    knob.style.transform = `translate(${x * R}px,${y * R}px)`;
    PADC.s.x = Math.round(x * 100) / 100; PADC.s.y = Math.round(y * 100) / 100; PADC.dirty = true;
  };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; try { zone.setPointerCapture(pid); } catch (x) { } upd(e); goFull(); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); upd(e); } });
  const end = e => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = 'translate(0,0)'; PADC.s.x = 0; PADC.s.y = 0; PADC.dirty = true; padSend(); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
})();
let fullTried = false;
function goFull() {
  if (fullTried) return; fullTried = true;
  try { const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || (() => { })).call(el); } catch (e) { }
  try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
}

