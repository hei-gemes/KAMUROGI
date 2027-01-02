"""自動テスト：ブラウザでゲームを開き、ランダム（または簡単な作戦）で最後まで遊ばせる。

使い方:
  pip install playwright
  python -m playwright install chromium
  python tools/autoplay.py "$(pwd)/index.html" 40          # ランダムに40周
  python tools/autoplay.py "$(pwd)/index.html" 40 smart    # 簡単な作戦で40周
  python tools/autoplay.py "$(pwd)/index.html" 10 ui       # 実際のボタンをタップして10周（確認ダイアログやメニューも通る）
  python tools/autoplay.py "$(pwd)/index.html" 20 save     # ときどきページを読み込み直して「つづきから」で再開し、セーブを確かめる
  python tools/autoplay.py "$(pwd)/index.html" 40 smart doku  # はじめのデッキを指定（hayate / doku / yojutsu、省略するとランダム）

出力: エラーの有無、進行が止まっていないか、何階で終わったか（floor on end）、どの敵に負けたか（lost to）、クリア数（wins）
"""
import os, sys, time, random, json
from playwright.sync_api import sync_playwright

PATH = sys.argv[1]
RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 30
LIMIT = int(os.environ.get('LIMIT', '240'))  # 最長で何秒動かすか

STEP_JS = """
() => {
  const d = window.__dbg, scr = document.querySelector('#scr');
  if (scr.classList.contains('on')) {
    const q = s => scr.querySelector(s);
    const cf = document.querySelector('#modal.on [data-a=cf-ok]');
    if (cf) { cf.click(); return 'cf'; }
    // ui モード：ときどき上の帯のアイコン（お守り・マップ・持ち物・メニュー）を開いて閉じ、もとの画面が変わっていないかを確かめる
    if (window.__ui && d.RUN && !d.RUN.done && Math.random() < 0.2) {
      const nv = [...document.querySelectorAll('#nav button')], before = scr.innerHTML, learn = d.UI.learn;
      if (nv.length !== (d.RUN.charms.length ? 4 : 3)) return 'nav-missing!';
      nv[Math.floor(Math.random()*nv.length)].click();
      if (d.UI.menu) {
        const mi = document.querySelector('#modal [data-mi]'); if (mi) mi.click();
        document.querySelector('#modal [data-a=x]').click();
      }
      return d.UI.menu || scr.innerHTML !== before || d.UI.learn !== learn ? 'nav-changed!' : 'nav';
    }
    if (q('[data-starter]')) { const ss=[...scr.querySelectorAll('[data-starter]')]; const s=(window.__starter&&q('[data-starter='+window.__starter+']'))||ss[Math.floor(Math.random()*ss.length)]; s.click(); q('[data-go=starter-ok]').click(); return 'starter'; }
    if (q('[data-way]')) { const ws=scr.querySelectorAll('[data-way]'); ws[Math.floor(Math.random()*ws.length)].click(); q('[data-go=way-ok]').click(); return d.RUN.ev.way === 'slot' ? 'jinja-slot' : 'jinja-way'; }
    if (q('[data-go=way-back]') && Math.random() < 0.2) { const old=JSON.stringify(d.RUN.ev.old); q('[data-go=way-back]').click(); return JSON.stringify(d.RUN.pins) === old && q('[data-way]') ? 'jinja-back' : 'nav-jinja-back!'; }
    if (!q('[data-pin]') && q('[data-go=jinja-ok]')) { q('[data-go=jinja-ok]').click(); return 'jinja-slot-ok'; }
    if (q('[data-pin]')) { const ps=[...scr.querySelectorAll('[data-pin]')].filter(b=>!b.disabled); if(ps.length) ps[Math.floor(Math.random()*ps.length)].click(); q('[data-go=jinja-ok]').click(); return 'jinja'; }
    if (q('.map')) {
      if (q('[data-go=enter]')) { q('[data-go=enter]').click(); return 'enter'; }
      const rs = [...scr.querySelectorAll('.mn.reach')];
      if (!rs.length) return 'map-no-reach!';
      rs[Math.floor(Math.random()*rs.length)].click(); return 'node';
    }
    if (q('[data-go=ev-open]')) { q('[data-go=ev-open]').click(); return 'ev-open'; }
    if (q('[data-go=ev-flip]')) { q(Math.random() < 0.1 ? '[data-go=ev-leave]' : '[data-go=ev-flip]').click(); return 'ev-flip'; }
    // ui モード：ときどき報酬・敗北の画面から、決着したときの場と記録を開き、もとの画面に戻るかを確かめる
    if (window.__ui && q('[data-go=review]') && Math.random() < 0.3) {
      scr.querySelectorAll('.jk-aura').forEach(x => x.remove()); // エピックの光が残っているあいだに開くと、比べる中身がちがって見えるため
      const before = scr.innerHTML, click = s => { const el = document.querySelector(s); if (el) el.click(); return !!el; };
      q('[data-go=review]').click();
      const card = document.querySelector('#pf .cd, #ef .cd, #hand .cd');
      const ok = d.G && !scr.classList.contains('on') && (!card || (card.click(), click('#sheet.on [data-a=close]')))
        && click('#mid [data-a=menu]') && document.querySelectorAll('#modal .lgs').length > 1 && click('#modal [data-a=x]') && click('#mid [data-go=review-end]');
      return !ok || d.G || scr.innerHTML !== before ? 'review-bad!' : 'review';
    }
    if (q('.rare') && q('[data-go=ev-take]')) { q(Math.random() < 0.2 ? '[data-go=ev-leave]' : '[data-go=ev-take]').click(); return 'ev-rare'; }
    if (q('.rare') && q('[data-go=take]')) { q(window.__ui && Math.random() < 0.2 ? '[data-go=skip]' : '[data-go=take]').click(); return 'rare'; }
    if (q('[data-go=prank-ok]')) { q(Math.random() < 0.2 ? '[data-go=ev-leave]' : '[data-go=prank-ok]').click(); return 'ev-prank'; }
    if (q('[data-go=ev-next]')) { q('[data-go=ev-next]').click(); return 'ev-prank-done'; }
    if (q('[data-go=tea-ok]')) { q('[data-go=tea-ok]').click(); return 'ev-tea'; }
    if (q('[data-burn]')) { if (Math.random() < 0.2) { q('[data-go=ev-leave]').click(); return 'ev-burn'; } const ps = scr.querySelectorAll('[data-burn]'); ps[Math.floor(Math.random()*ps.length)].click(); q('[data-go=burn-ok]').click(); return 'ev-burn'; }
    if (q('#spell')) {
      // 半分はでたらめな呪文、半分は新しく作った変わり札の呪文を唱える（SPELL=boss なら必ず強い札、SPELL=none なら唱えない。難しさを比べる用）
      const sp = window.__spell, ok = sp === 'boss' || (sp !== 'none' && Math.random() < 0.5);
      q('#spell').value = ok ? spellOf(rollCard(sp || 'event')) : 'ひらけごま';
      q('[data-go=chant]').click();
      if (!ok) { q('[data-go=ev-leave]').click(); return 'ev-shrine'; }
      return q('.rare') ? 'ev-shrine-ok' : 'ev-shrine-bad!';
    }
    // 無限夜行：祟り・刻み
    if (q('[data-go=kizami-ok]')) { const os=[...scr.querySelectorAll('[data-step]')]; if (!os.length) { q('[data-go=step-back]').click(); return 'kizami-back'; } os[Math.floor(Math.random()*os.length)].click(); q('[data-go=kizami-ok]').click(); return 'kizami'; }
    if (q('[data-go=rolled-ok]')) { q('[data-go=rolled-ok]').click(); return 'rolled'; }
    if (q('[data-go=reroll-ok]')) { if (scr.inert) return 'wait'; const os=[...scr.querySelectorAll('[data-step]:not([disabled])')]; if (!os.length) { q('[data-go=step-skip],[data-go=step-back]').click(); return 'reroll-back'; } os[Math.floor(Math.random()*os.length)].click(); q('[data-go=reroll-ok]').click(); return 'reroll'; }
    if (q('.pick[data-step]')) { const os=[...scr.querySelectorAll('.pick')]; os[Math.floor(Math.random()*os.length)].click(); document.querySelector('#sheet.on [data-go=pick-ok]').click(); return 'step-pick'; }
    if (q('[data-go=gift-ok]')) { q('[data-go=gift-ok]').click(); return 'gift'; }
    if (q('[data-go=tatari-ok]')) { const sk=q('[data-go=step-skip]'); if (sk && Math.random() < 0.3) { sk.click(); return 'tatari-skip'; } const os=[...scr.querySelectorAll('[data-step]')]; os[Math.floor(Math.random()*os.length)].click(); q('[data-go=tatari-ok]').click(); return sk ? 'tatari' : 'tatari-force'; }
    if (!q('[data-step]') && q('[data-go=step-skip]')) { q('[data-go=step-skip]').click(); return 'step-none'; }
    if (q('[data-step]')) { const os=[...scr.querySelectorAll('[data-step]')]; os[Math.floor(Math.random()*os.length)].click(); return 'step'; }
    if (q('[data-pick]')) { if (window.__ui && Math.random() < 0.2) { q('[data-go=skip]').click(); return 'skip'; } const ps = scr.querySelectorAll('[data-pick]'); ps[Math.floor(Math.random()*ps.length)].click(); document.querySelector('#sheet.on [data-go=take]').click(); return 'reward'; }
    if (q('[data-charm]')) { const rs = scr.querySelectorAll('[data-charm]'); rs[Math.floor(Math.random()*rs.length)].click(); const dr = scr.querySelectorAll('[data-drop]'); if (dr.length) dr[Math.floor(Math.random()*dr.length)].click(); scr.querySelector(Math.random() < 0.1 ? '[data-go=charm-no]' : '[data-go=charm-ok]').click(); return dr.length ? 'charm-swap' : 'charm'; }
    if (q('[data-go=yako]')) { q('[data-go=yako]').click(); return 'yako'; }
    if (q('[data-go=gate]') && (window.__yako || Math.random() < 0.7)) { q('[data-go=gate]').click(); return 'yako-gate'; }
    if (q('[data-go=end-list]')) { q('[data-go=end-list]').click(); return 'end-list'; }
    const big = q('.big-r');
    if (big) { const r = big.textContent; const R = d.RUN; const st = R ? R.floor : '?'; const foe = R ? R.foe : '?'; let r2; if (window.__toYako) { r2 = R.yako ? 'yako' + (R.yako.n + 1) : st; window.__toYako(); return 'end:' + r + ':' + r2 + ':' + foe; } q('[data-go=new]').click(); return 'end:' + r + ':' + st + ':' + foe; }
    if (q('[data-go=cont]')) { q('[data-go=cont]').click(); return 'cont'; }
    if (q('[data-go=new]')) { q('[data-go=new]').click(); return 'title'; }
    return 'screen?';
  }
  const G = d.G, UI = d.UI;
  if (!G) return 'noG';
  // 敵ごとに、何回戦って何回勝ったかを数える（難しさの目安）
  if (window.__lastG !== G) { window.__lastG = G; const f = d.RUN.foe; const t = (window.__fights = window.__fights || {}); t[f] = (t[f] || 0) + 1; }
  const m = UI.mode, cs = (UI.data && UI.data.cs) || [];
  const pickOne = a => a[Math.floor(Math.random()*a.length)];
  const UIM = window.__ui;
  if (UIM) {
    const qa = s => document.querySelector(s);
    const click = s => { const el = qa(s); if (!el) return false; el.click(); return true; };
    if (qa('#modal.on [data-a=cf-ok]')) { click('#modal [data-a=cf-ok]'); return 'cf'; }
    if (UI.menu) { if (Math.random()<0.5) { const ts=[...document.querySelectorAll('#modal [data-tab]')]; if (ts.length) ts[Math.floor(Math.random()*ts.length)].click(); const mi=document.querySelector('#modal [data-mi]'); if (mi) mi.click(); } if (Math.random()<0.5) click('#modal [data-a=x]'); else qa('#modal').click(); return 'menu'; }
    if (Math.random() < 0.05 && m !== 'none') { const nv = [...document.querySelectorAll('#nav button, #pbar .bag, #ebar .pile')]; if (nv.length !== (d.RUN.charms.length ? 5 : 4)) return 'nav-missing!'; nv[Math.floor(Math.random()*nv.length)].click(); return 'open-menu'; }
    const sheetBtn = qa('#sheet.on [data-a=play], #sheet.on [data-a=atk], #sheet.on [data-a=pick]');
    if (sheetBtn && !sheetBtn.disabled) { sheetBtn.click(); return 'sheet'; }
    if (m === 'act') {
      const els = [...document.querySelectorAll(G.p.field.length < 5 ? '#hand .cd, #pf .cd' : '#pf .cd')];
      if (!els.length) return 'ui-no-options!';
      els[Math.floor(Math.random()*els.length)].click(); return 'tap';
    }
    if (m === 'steal') { if (UI.peek) { click('[data-a=unpeek]'); return 'unpeek'; } if (Math.random()<0.15) { document.querySelector('#modal').click(); return 'peek'; } click(Math.random()<0.5 ? '[data-a=steal-yes]' : '[data-a=steal-no]'); return 'steal'; }
    if (m === 'target' || m === 'hunt' || m === 'block') {
      if (m !== 'target' && Math.random() < 0.3) { click(m === 'hunt' ? '[data-a=no-hunt]' : '[data-a=no-block]'); return 'decline'; }
      const els = [...document.querySelectorAll('.cd.cand')];
      if (!els.length) return 'ui-no-cand! mode=' + m + ' cs=' + JSON.stringify(cs) + ' sel=' + UI.sel + ' ef=' + G.e.field.map(c=>c.u) + ' pf=' + G.p.field.map(c=>c.u) + ' html=' + document.querySelector('#pf').innerHTML.slice(0,300);
      els[Math.floor(Math.random()*els.length)].click(); return 'cand';
    }
    if (m === 'disc') { if (UI.data.at == null) { const ds=[...document.querySelectorAll('#modal [data-dsel]')]; if (!ds.length) return 'ui-no-options!'; ds[Math.floor(Math.random()*ds.length)].click(); } else click('#modal [data-a=disc-ok]'); return 'disc'; }
    if (m === 'frenzy') { click(Math.random()<0.7 ? '[data-a=fz-yes]' : '[data-a=fz-no]'); return 'frenzy'; }
    return 'wait:' + m + ':' + (G.over ? 'over' : '') + ':' + G.msg;
  }
  const SMART = window.__smart;
  const P = c => window.__dbg.pw(c);
  // 札を出すのは場が5枚になるまで。ただし、塗壁などで場の札がどれも攻撃できないときは、上限の10枚まで出す
  const canPlay = m === 'act' && (G.p.field.length < 5 || G.p.field.length < 10 && G.p.field.every(a => d.atkStop(a)));
  if (SMART && m === 'act') {
    const free = G.p.field.filter(a => !G.e.field.some(b => !a.sneaky));
    const unblock = G.p.field.filter(a => !d.atkStop(a) && (window.__dbg.has(a,'幻影') ? !G.e.field.some(b=>window.__dbg.has(b,'幻影')) : G.e.field.length===0));
    if (unblock.length) { d.answer({t:'atk', u:unblock[0].u}); return 'act'; }
    const strong = G.p.field.filter(a => !d.atkStop(a) && G.e.field.every(b => P(a) > P(b) && !window.__dbg.has(b,'祟り')));
    if (strong.length && G.e.field.length) { d.answer({t:'atk', u:strong[0].u}); return 'act'; }
    if (canPlay && G.p.hand.length) { const h = G.p.hand.slice().sort((x,y)=>window.__dbg.C[x.id].p - window.__dbg.C[y.id].p); d.answer({t:'play', u:(G.e.bugs>0 ? h[0] : h[h.length-1]).u}); return 'act'; }
    const f = G.p.field.filter(a => !d.atkStop(a)).sort((x,y)=>P(y)-P(x)); d.answer({t:'atk', u:f[0].u}); return 'act';
  }
  if (SMART && m === 'steal') { d.answer(window.__dbg.C[UI.data.c.id].p >= 6 || !!window.__dbg.C[UI.data.c.id].fx); return 'steal'; }
  if (SMART && m === 'block') {
    const a = G.p.field.length ? null : null; const att = G.e.field.find(c => c.u === G.atk);
    const els = G.p.field.filter(c => cs.includes(c.u));
    const win = els.filter(b => att && P(b) > P(att) && !window.__dbg.has(att,'祟り'));
    if (win.length) { d.answer(win[0].u); return 'block'; }
    const tie = els.filter(b => att && P(b) === P(att) && !window.__dbg.has(att,'祟り'));
    if (G.p.life <= 2 && tie.length) { d.answer(tie[0].u); return 'block'; }
    if (G.p.life <= 1 && els.length) { d.answer(els.sort((x,y)=>P(x)-P(y))[0].u); return 'block'; }
    d.answer(null); return 'block';
  }
  if (m === 'act') {
    const opts = [];
    if (canPlay) for (const c of G.p.hand) opts.push({t:'play', u:c.u});
    for (const c of G.p.field) if (!d.atkStop(c)) opts.push({t:'atk', u:c.u});
    if (!opts.length) return 'act-no-options!';
    d.answer(pickOne(opts)); return 'act';
  }
  if (m === 'disc') { d.answer(Math.floor(Math.random()*UI.data.ids.length)); return 'disc'; }
  if (m === 'steal') { d.answer(Math.random() < 0.5); return 'steal'; }
  if (m === 'target') { d.answer(pickOne(cs)); return 'target'; }
  if (m === 'hunt' || m === 'block') { d.answer(Math.random() < 0.3 ? null : pickOne(cs)); return m; }
  if (m === 'frenzy') { d.answer(Math.random() < 0.7); return 'frenzy'; }
  return 'wait:' + m + ':' + (G.over ? 'over' : '') + ':' + G.msg;
}
"""

# セーブの確認用：今の進み具合（RUN）と、保存されている中身
RUN_JS = """
() => { const R = window.__dbg.RUN; return R ? JSON.stringify({floor:R.floor, yako:R.yako, pos:R.pos, deck:R.deck, charms:R.charms, slot:R.slot, carry:R.carry, pins:R.pins}) : null; }
"""
SAVED_JS = """
() => { const s = localStorage.getItem('kamurogi-run'); if (!s) return null; const d = JSON.parse(s); const R = d.run;
  return JSON.stringify({floor:R.floor, yako:R.yako, pos:R.pos, deck:R.deck, charms:R.charms, slot:R.slot, carry:R.carry, pins:R.pins}); }
"""

YAKO_JS = """
() => { window.__toYako = () => { starterSel = STARTERS[rnd(3)].id; startRun(); RUN.floor = 2;
  for (let i = 0; i < 14; i++) RUN.deck.push(pickOf(Object.keys(C)));
  for (let i = 0; i < 3; i++) RUN.deck.push(rollTier('jack'));
  RUN.found = RUN.deck.filter(isRnd); RUN.charms = ['suzu', 'ningyo']; RUN.cleared = true; showEnd(true); };
  window.__toYako(); }
"""

SNAP_JS = """
() => { const G = window.__dbg.G; if (!G) return null;
  const f = s => ({life:s.life,bugs:s.bugs,deck:s.deck.length,hand:s.hand.length,field:s.field.length,disc:s.disc.length});
  return JSON.stringify({p:f(G.p), e:f(G.e), msg:G.msg, mode:window.__dbg.UI.mode}); }
"""

with sync_playwright() as pw:
    # CHROME=ブラウザの場所 を指定すると、そのブラウザで動かす（指定がなければ Playwright 付属のもの）
    chrome = os.environ.get('CHROME') or '/usr/bin/google-chrome'
    b = pw.chromium.launch(executable_path=chrome, args=['--no-sandbox']) if os.path.exists(chrome) else pw.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 780})
    errors = []
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type in ('error',) else None)
    MODE = sys.argv[3] if len(sys.argv) > 3 else 'random'
    STARTER = sys.argv[4] if len(sys.argv) > 4 else ''
    pg.add_init_script('window.__fast = true; window.__smart = %s; window.__ui = %s; window.__starter = %s; window.__spell = %s; window.__yako = %s;' % ('true' if MODE == 'smart' else 'false', 'true' if MODE == 'ui' else 'false', json.dumps(STARTER), json.dumps(os.environ.get('SPELL', '')), 'true' if os.environ.get('YAKO') else 'false'))
    pg.goto('file://' + PATH)
    # YAKO=easy：さらに、敵をとても弱くする（奥のマップ・ヌシのごほうび・お守りの入れ替えまで通す用）
    if os.environ.get('YAKO') == 'easy':
        pg.evaluate('() => { const f = setupBattle; setupBattle = s => { const b = f(s); G.p.up = 9; G.e.up = 0; G.e.life = 1; G.e.bugs = 0; return b; }; Object.assign(YK, {forceFrom: 8, jackEvery: 5, kizami: 3, lap: 4, pickAt: 1, rollAt: 2}); }')
    # YAKO=1：最初の戦いからあとを飛ばして、無限夜行の入り口から始める（負けたら、もう一度入り口へ）
    if os.environ.get('YAKO'):
        pg.evaluate(YAKO_JS)
    pg.wait_for_timeout(300)
    results = []
    counts = {}
    last = None; same = 0; steps = 0
    reloads = 0; save_bad = []
    t0 = time.time()
    while len(results) < RUNS and time.time() - t0 < LIMIT:
        r = pg.evaluate(STEP_JS)
        steps += 1
        key = r.split(':')[0]
        counts[key] = counts.get(key, 0) + 1
        if r.startswith('end:'):
            results.append(r)
        if r.startswith('wait'):
            snap = pg.evaluate(SNAP_JS)
            if snap == last:
                same += 1
                if same > 400:
                    print('STUCK', snap, r); break
            else:
                same = 0; last = snap
        if 'no-options' in r or 'no-cand' in r or 'no-reach' in r or r.startswith('nav-') or r.startswith('review-bad'):
            print('BAD', r, pg.evaluate(SNAP_JS)); break
        # save モード：ときどきページを読み込み直して、「つづきから」で同じ進み具合に戻るか確かめる
        if MODE == 'save' and steps % 211 == 0:
            before = pg.evaluate(RUN_JS)
            saved = pg.evaluate(SAVED_JS)
            if before and saved and before != saved:
                save_bad.append('saved differs: ' + before + ' / ' + saved)
            pg.reload()
            pg.wait_for_timeout(300)
            reloads += 1
            if saved:
                if not pg.evaluate("() => !!document.querySelector('#scr [data-go=cont]')"):
                    # 読み込み直す直前に勝負がついてセーブが消えた場合は問題なし
                    if pg.evaluate("() => !!localStorage.getItem('kamurogi-run')"):
                        save_bad.append('no continue button')
                else:
                    pg.evaluate("() => document.querySelector('#scr [data-go=cont]').click()")
                    pg.wait_for_timeout(50)
                    after = pg.evaluate(RUN_JS)
                    if after != saved:
                        save_bad.append('resumed differs: ' + str(saved) + ' / ' + str(after))
        pg.wait_for_timeout(2)
    print('runs', len(results), 'steps', steps, 'secs', round(time.time()-t0, 1))
    wins = sum(1 for x in results if '百鬼踏破' in x)
    floors = {}
    foes = {}
    for x in results:
        _, res, st, foe = x.split(':')
        floors[st] = floors.get(st, 0) + 1
        if '百鬼踏破' not in res:
            foes[foe] = foes.get(foe, 0) + 1
    print('wins', wins, 'floor on end (0=1階)', dict(sorted(floors.items())))
    print('lost to', dict(sorted(foes.items(), key=lambda kv: -kv[1])))
    fights = pg.evaluate('() => window.__fights || {}')
    # 勝った数＝戦った数－負けた数（最後に途中で止めた戦いは数がずれることがある）
    # save モードは読み込み直すたびに数え直しになるので出さない
    if MODE != 'save':
        print('win rate by foe (wins/fights)', {k: '%d/%d=%d%%' % (v - foes.get(k, 0), v, 100 * (v - foes.get(k, 0)) // max(1, v)) for k, v in fights.items()})
    print('counts', counts)
    print('errors', errors[:10])
    if MODE == 'save':
        print('reloads', reloads, 'save problems', save_bad[:10])
    b.close()
