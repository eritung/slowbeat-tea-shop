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

  async function board(box) {
    box.textContent = '讀取中…'; try { const rows = await rpc('tea_leaderboard', { p_visitor: me }); box.textContent = ''; if (!rows.length) { box.textContent = '還沒有人上榜，第一名等你。'; return }
      const ol = el('ol', box, { className: 'lb' }); for (const r of rows) { const li = el('li', ol, { className: r.me ? 'me' : '' }); el('span', li, { textContent: r.nick }); el('small', li, { textContent: `第 ${r.day} 天・${r.cups} 杯・${r.avg} 分` }); el('b', li, { textContent: '$' + r.net }) }
    } catch (e) { box.textContent = '排行榜暫時讀不到，等一下再試。' }
  }
  /* 開店前的頁面 */
  function prep(root, game) {
    if (!on) return; el('h2', root, { textContent: '排行榜' }); el('small', root, { textContent: '比單日賺的錢，每人取最好的一天。' }); board(el('div', root, { className: 'cbox' }));
    el('h2', root, { textContent: '雲端存檔' }); const note = el('p', root), row = el('div', root, { className: 'cl' }), out = el('p', root); out.setAttribute('role', 'status');
    const show = () => { row.textContent = ''; if (code) { note.textContent = '每天打烊會自動存。換裝置時輸入這組代碼就能接著玩，拿到代碼的人都能開啟這份進度，不要公開。'; el('code', row, { textContent: pretty(code) }); const c = el('button', row, { className: 'buy', textContent: '複製' }); c.onclick = () => navigator.clipboard.writeText(pretty(code)).then(() => out.textContent = '複製好了', () => out.textContent = '複製不了，請手動抄下代碼') }
      else { note.textContent = '不用註冊，會給你一組存檔代碼。'; const b = el('button', row, { className: 'buy', textContent: '建立存檔代碼' }); b.onclick = () => busy(b, async () => { const c = newCode(); try { await rpc('tea_save', { p_code: c, p_data: game.get() }); code = c; put('slowbeat.code', c); show(); out.textContent = '存好了' } catch (e) { out.textContent = '存檔失敗，檢查網路後再試一次' } }) } }; show();
    const f = el('form', root, { className: 'cl' }), i = el('input', f, { id: 'ld', placeholder: '輸入別台裝置的代碼', autocomplete: 'off', maxLength: 24 }); i.setAttribute('aria-label', '存檔代碼'); const lb = el('button', f, { className: 'buy', textContent: '讀取' }); let sure = '';
    f.onsubmit = e => { e.preventDefault(); const c = norm(i.value); if (c.length !== 16) { out.textContent = '代碼是 16 個英文和數字'; return } if (sure !== c) { sure = c; out.textContent = '讀取會蓋掉這台裝置現在的進度，再按一次確定'; return } busy(lb, async () => { try { const d = await rpc('tea_load', { p_code: c }); if (!d) { out.textContent = '找不到這組代碼'; return } code = c; put('slowbeat.code', c); game.set(d) } catch (e) { out.textContent = '讀取失敗，檢查網路後再試一次' } }) };
    feedback(root, game); const v = el('p', root); const cnt = () => v.textContent = (visits ? `累計 ${Number(visits).toLocaleString()} 次進站。` : '') + '本站會匿名記錄進站和遊玩次數。'; cnt(); seen.then(cnt);
  }
  function feedback(root, game) {
    el('h2', root, { textContent: '給店長的話' }); const f = el('form', root), st = el('div', f, { className: 'stars' }); let n = 0; st.setAttribute('role', 'group'); st.setAttribute('aria-label', '評分');
    const bs = [1, 2, 3, 4, 5].map(k => { const b = el('button', st, { type: 'button', textContent: '★' }); b.setAttribute('aria-label', k + ' 顆星'); b.onclick = () => { n = k; bs.forEach((x, j) => { x.className = j < k ? 'on' : ''; x.setAttribute('aria-pressed', j < k) }) }; return b });
    const t = el('textarea', f, { id: 'fb', maxLength: 1000, rows: 3, placeholder: '哪裡好玩、哪裡卡住，都可以說' }); t.setAttribute('aria-label', '意見'); const b = el('button', f, { className: 'buy', textContent: '送出意見' }), o = el('p', f); o.setAttribute('role', 'status');
    f.onsubmit = e => { e.preventDefault(); if (!n) { o.textContent = '先點幾顆星'; return } busy(b, async () => { try { await rpc('tea_send_feedback', { p_visitor: me, p_rating: n, p_message: t.value, p_day: game.get().day }); t.value = ''; o.textContent = '收到了，謝謝你' } catch (e) { o.textContent = e.message === 'too many' ? '今天已經收到你 5 則意見了，明天再聊' : '送不出去，等一下再試' } }) };
  }
  /* 打烊的頁面 */
  function end(root, s, data) {
    if (!on) return; quiet('tea_play', { p_visitor: me, p_event: 'close', p_day: s.day }); if (code) quiet('tea_save', { p_code: code, p_data: data }).then(r => { if (!r) el('p', root, { textContent: '雲端存檔這次沒成功，進度還在這台裝置上。' }) });
    if (!s.cups) return; el('h2', root, { textContent: '登上排行榜' }); const f = el('form', root, { className: 'cl' }), i = el('input', f, { id: 'nick', placeholder: '暱稱，最多 12 字', maxLength: 12, autocomplete: 'off', value: get('slowbeat.nick') || '' }); i.setAttribute('aria-label', '暱稱'); const b = el('button', f, { className: 'buy', textContent: `送出 $${s.net}` }), box = el('div', root, { className: 'cbox' });
    f.onsubmit = e => { e.preventDefault(); const nick = i.value.trim(); if (!nick) { box.textContent = '先取個暱稱'; return } busy(b, async () => { try { await rpc('tea_submit_score', { p_visitor: me, p_nick: nick, p_day: s.day, p_net: s.net, p_avg: s.avg, p_cups: s.cups }); put('slowbeat.nick', nick); f.hidden = true; await board(box) } catch (e) { box.textContent = '送不出去，等一下再試' } }) };
  }
  return { on, prep, end, open: day => quiet('tea_play', { p_visitor: me, p_event: 'open', p_day: day }) };
})();
