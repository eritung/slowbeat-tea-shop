/* 雲端功能：進站數、遊玩紀錄、排行榜、存檔代碼、意見回饋。沒有設定 config.js 時全部不出現。 */
window.cloud = (() => {
  const C = window.SUPABASE || {}, on = !!(C.url && C.key), get = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, put = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
  let me = get('slowbeat.visitor'), code = get('slowbeat.code') || '', visits = null; if (!me) { me = uuid(); put('slowbeat.visitor', me) }
  async function rpc(fn, args) {
    const r = await fetch(C.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout?.(9000) });
    if (!r.ok) throw Error((await r.json().catch(() => ({}))).message || r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  const quiet = (fn, a) => on ? rpc(fn, a).catch(() => null) : Promise.resolve(null);
  const seen = quiet('tea_visit', { p_visitor: me }).then(n => visits = n);
  const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(16)); return [...b].map(v => A[v % 32]).join('') }, pretty = c => c.replace(/(.{4})(?=.)/g, '$1-'), norm = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const el = (t, p, o = {}) => { const e = Object.assign(document.createElement(t), o); p.append(e); return e };
  const busy = async (b, f) => { b.disabled = true; try { await f() } finally { b.disabled = false } };

  let last = null;
  /* 排行榜：今天的成績也在這裡送出 */
  async function board(root) {
    root.textContent = ''; if (last && last.cups && !last.sent) { const f = el('form', root, { className: 'cl' }), i = el('input', f, { id: 'nick', placeholder: '暱稱，最多 12 字', maxLength: 12, autocomplete: 'off', value: get('slowbeat.nick') || '' }); i.setAttribute('aria-label', '暱稱'); const b = el('button', f, { className: 'buy', textContent: `送出第 ${last.day} 天 $${last.net}` }), o = el('p', root); o.setAttribute('role', 'status');
      f.onsubmit = e => { e.preventDefault(); const nick = i.value.trim(); if (!nick) { o.textContent = '先取個暱稱'; return } busy(b, async () => { try { await rpc('tea_submit_score', { p_visitor: me, p_nick: nick, p_day: last.day, p_net: last.net, p_avg: last.avg, p_cups: last.cups }); put('slowbeat.nick', nick); last.sent = 1; board(root) } catch (e) { o.textContent = '送不出去，等一下再試' } }) } }
    const box = el('div', root, { textContent: '讀取中…' });
    try { const rows = await rpc('tea_leaderboard', { p_visitor: me }); box.textContent = ''; if (!rows.length) { box.textContent = '還沒有人上榜，第一名等你。'; return }
      const ol = el('ol', box, { className: 'lb' }); for (const r of rows) { const li = el('li', ol, { className: r.me ? 'me' : '' }); el('span', li, { textContent: r.nick }); el('small', li, { textContent: `第 ${r.day} 天・${r.cups} 杯・${r.avg} 分` }); el('b', li, { textContent: '$' + r.net }) }
    } catch (e) { box.textContent = '排行榜暫時讀不到，等一下再試。' }
  }
  /* 長代碼：整份進度壓縮成文字，不需要連線 */
  const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }, un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0));
  const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
  async function pack(d) { const u = new TextEncoder().encode(JSON.stringify(d)); return window.CompressionStream ? 'SB1' + b64(await pipe(u, new CompressionStream('deflate-raw'))) : 'SB0' + b64(u) }
  async function unpack(t) { const u = un64(t.slice(3)); return JSON.parse(new TextDecoder().decode(t.startsWith('SB1') ? await pipe(u, new DecompressionStream('deflate-raw')) : u)) }
  function saves(root, game) {
    const note = el('p', root), row = el('div', root), out = el('p', root); out.setAttribute('role', 'status');
    const copy = (p, text) => { const c = el('button', p, { className: 'buy', type: 'button', textContent: '複製' }); c.onclick = async () => { let ok = 0; try { await navigator.clipboard.writeText(text); ok = 1 } catch (e) { const t = row.querySelector('textarea'); if (t) { t.focus(); t.select(); try { ok = document.execCommand('copy') } catch (e) { } } } out.textContent = ok ? '複製好了' : '這裡不能自動複製，請長按代碼自己複製' } };
    async function long(msg) { row.textContent = ''; note.textContent = msg; const s = await pack(game.get()), t = el('textarea', row, { className: 'lc', readOnly: true, rows: 4, value: s }); t.setAttribute('aria-label', '存檔代碼'); t.onfocus = () => t.select(); copy(row, s) }
    const make = b => busy(b, async () => { const c = newCode(); try { await rpc('tea_save', { p_code: c, p_data: { z: await pack(game.get()) } }); code = c; put('slowbeat.code', c); show(); out.textContent = '存好了' } catch (e) { await long('雲端現在連不上，先給你一組長代碼。整段複製起來，貼到別台裝置就能接著玩。') } });
    function show() { row.textContent = ''; if (code) { note.textContent = '每天打烊會自動存。換裝置時輸入這組代碼就能接著玩，不要公開。'; const w = el('div', row, { className: 'cl' }); el('code', w, { textContent: pretty(code) }); copy(w, pretty(code)) }
      else { note.textContent = '不用註冊，會給你一組存檔代碼。'; const b = el('button', row, { className: 'sub strong', textContent: '建立存檔代碼' }); b.onclick = () => make(b) } }
    if (on) show(); else { note.textContent = '把現在的進度變成一段代碼，貼到別台裝置或公開網址就能接著玩。'; const b = el('button', row, { className: 'sub strong', textContent: '產生存檔代碼' }); b.onclick = () => busy(b, () => long('整段複製起來。這是現在的進度，之後有新進度要再產生一次。')).catch(() => out.textContent = '產生失敗，重新整理後再試') }
    const f = el('form', root, { className: 'cl' }), i = el('input', f, { id: 'ld', placeholder: '貼上存檔代碼', autocomplete: 'off', maxLength: 9000 }); i.setAttribute('aria-label', '存檔代碼'); const lb = el('button', f, { className: 'buy', textContent: '讀取' }); let sure = '';
    f.onsubmit = e => { e.preventDefault(); const raw = i.value.replace(/\s/g, ''), big = /^SB[01]/.test(raw), c = big ? raw : norm(raw); if (!big && c.length !== 16) { out.textContent = '代碼不完整，確認有整段貼上'; return } if (!big && !on) { out.textContent = '短代碼要在公開網址上才能讀'; return } if (sure !== c) { sure = c; out.textContent = '讀取會蓋掉這台裝置現在的進度，再按一次確定'; return }
      busy(lb, async () => { try { let d = big ? await unpack(c) : await rpc('tea_load', { p_code: c }); if (d?.z) d = await unpack(d.z); if (!d || typeof d !== 'object' || !d.day) { out.textContent = '找不到這組代碼'; return } if (!big) { code = c; put('slowbeat.code', c) } game.set(d) } catch (e) { out.textContent = big ? '代碼不完整，確認有整段貼上' : '讀取失敗，檢查網路後再試一次' } }) };
  }
  function feedback(root, game) {
    const f = el('form', root), st = el('div', f, { className: 'stars' }); let n = 0; st.setAttribute('role', 'group'); st.setAttribute('aria-label', '評分');
    const bs = [1, 2, 3, 4, 5].map(k => { const b = el('button', st, { type: 'button', textContent: '★' }); b.setAttribute('aria-label', k + ' 顆星'); b.onclick = () => { n = k; bs.forEach((x, j) => { x.className = j < k ? 'on' : ''; x.setAttribute('aria-pressed', j < k) }) }; return b });
    const t = el('textarea', f, { id: 'fb', maxLength: 1000, rows: 4, placeholder: '哪裡好玩、哪裡卡住，都可以說' }); t.setAttribute('aria-label', '意見'); const b = el('button', f, { className: 'sub', textContent: '送出意見' }), o = el('p', f); o.setAttribute('role', 'status');
    f.onsubmit = e => { e.preventDefault(); if (!n) { o.textContent = '先點幾顆星'; return } busy(b, async () => { try { await rpc('tea_send_feedback', { p_visitor: me, p_rating: n, p_message: t.value, p_day: game.get().day }); t.value = ''; o.textContent = '收到了，謝謝你' } catch (e) { o.textContent = e.message === 'too many' ? '今天已經收到你 5 則意見了，明天再聊' : '送不出去，等一下再試' } }) };
    const v = el('p', root), cnt = () => v.textContent = (visits ? `累計 ${Number(visits).toLocaleString()} 次進站。` : '') + '本站會匿名記錄進站和遊玩次數。'; cnt(); seen.then(cnt);
  }
  /* 打烊：記錄並自動存檔 */
  function end(s, data) { if (!on) return; last = s; quiet('tea_play', { p_visitor: me, p_event: 'close', p_day: s.day }); if (code) pack(data).then(z => quiet('tea_save', { p_code: code, p_data: { z } })).catch(() => 0) }
  return { on, board, saves, feedback, end, open: day => quiet('tea_play', { p_visitor: me, p_event: 'open', p_day: day }) };
})();
