/* TAM Rent — Gestionale, viste e pannelli dei moduli aggiuntivi (dati e regole in gest-plus.js) */
(function () {
  G.plugins = G.plugins || [];
  G.plugins.push((U) => {
    const { I, P, pill, ggPill, targa, vehCell, t2, ini, waHref, periodo, durata, UI, saveUI, list, renderList, V, OPEN, A, ROUTES, FAB, FAB_L, UNDOABLE, TODO_X, PREN_X, CHECK_X, AFTER,
      head, sedeLbl, openDrawer, closeDrawer, openModal, closeModal, drH, fail, refresh, opt, cliOpts, contactBtns, quote, nuovaPren, renderView, renderNav, contratti, veicoli, pagamenti, insoluto, setCur } = U;
    const { X, cgErrori, cgDi, cgCrea, cgInvia, cgRecord, cgMancanti, cgRichiesti, nuovaFattura, fatturaXML, imponibile, scarica, stampa, compila, VARS, TPL_CONTRATTO, extraById, copById, franchigiaC, catDi, valoreResiduo, LINGUE, r2, f2, protocollo } = U.plus;
    const { esc, eur, fmtD, fmtDL, T, addD, addM, diff, num } = G;
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const S = () => G.S;
    const icon16 = (ic) => ic.replace('<svg', '<svg width="16" height="16"');
    const sec = (title, body, extra = '') => `<div class="sec px"><h3>${title}${extra}</h3>${body}</div>`;
    const sw = (path, on, label) => `<label class="switch" title="${esc(label || '')}"><input type="checkbox" data-xs="${path}" ${on ? 'checked' : ''} aria-label="${esc(label || path)}"><i></i></label>`;
    const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
    const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] = a[k] || {}), o); t[last] = v; };
    const addActs = (html, btns) => html.replace('<div class="acts">', `<div class="acts">${btns}`);
    const segTabs = (key, tabs, cur) => `<div class="toolbar"><div class="seg">${tabs.map(([k, l, n]) => `<button data-act="pxTab" data-k="${key}" data-t="${k}" class="${cur === k ? 'on' : ''}">${l}${n != null ? ` <i>${n}</i>` : ''}</button>`).join('')}</div></div>`;
    const tabOf = (key, def) => { UI.px = UI.px || {}; return UI.px[key] || def; };
    A.pxTab = (el) => { UI.px = UI.px || {}; UI.px[el.dataset.k] = el.dataset.t; saveUI(); renderView(true); };
    const insede = (c) => c && G.inSede(G.contrSede(c));
    const copia = (t) => { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => G.toast('Copiato'), () => { prompt('Copia il testo:', t); }); };
    A.copia = (el) => copia(el.dataset.t);

    /* Nascondi alla navigazione i moduli non consentiti al ruolo */
    G.canSee = (r) => { const u = G.user(); if (!u) return true; const p = X().permessi[u.ruolo]; return !p || p.includes(r); };

    /* ======================= MENU ======================= */
    const at = (k) => ROUTES.findIndex((x) => x[0] === k);
    ROUTES[at('richieste')][1] = 'Richieste e preventivi';
    ROUTES[at('listino')][1] = 'Listino, extra e tariffe';
    ROUTES.splice(at('flotta') + 1, 0, ['telematica', 'Telematica e chiavi', I.gps]);
    ROUTES.splice(at('richieste') + 1, 0, ['grp', 'Polizia e documenti'], ['cargos', 'CaRGOS · Polizia', I.police, () => cgMancanti().length]);
    ROUTES.splice(at('pagamenti') + 1, 0, ['fatture', 'Fatture elettroniche', I.invoice, () => X().fatture.filter((f) => ['da inviare', 'scartata'].includes(f.sdi)).length]);
    ROUTES.splice(at('impostazioni'), 0, ['grp', 'Vendite e crescita'], ['vendita', 'Vendita usato e Second Life', I.recycle, () => X().vendita.filter((e) => e.stato === 'valutare').length], ['canali', 'Canali, booking e partner', I.globe], ['comunicazioni', 'Comunicazioni e NPS', I.chat], ['report', 'Report e revenue', I.chart], ['grp', 'Sistema']);

    /* ======================= DA FARE ======================= */
    TODO_X.push(() => {
      const L = [];
      const m = cgMancanti(); const urg = m.filter((c) => c.start <= addD(T, 1));
      L.push({ n: m.length, ico: 'police', cls: urg.length ? 'bad' : 'warn', t: `${m.length} schede CaRGOS da inviare`, s: urg.length ? `${urg.length} con consegna entro domani: senza scheda non si consegna` : 'Obbligatorie prima della consegna del veicolo', go: 'cargos' });
      const fs = X().fatture.filter((f) => f.sdi === 'scartata'); L.push({ n: fs.length, ico: 'invoice', cls: 'bad', t: `${fs.length} fatture scartate dallo SdI`, s: 'Correggi i dati del cliente e reinvia', go: 'fatture' });
      const fi = X().fatture.filter((f) => f.sdi === 'da inviare'); L.push({ n: fi.length, ico: 'invoice', cls: 'info', t: `${fi.length} fatture da inviare allo SdI`, s: 'Generate dagli incassi', go: 'fatture' });
      const vd = X().vendita.filter((e) => e.stato === 'valutare'); L.push({ n: vd.length, ico: 'recycle', cls: 'info', t: `${vd.length} veicoli da valutare per vendita o Second Life`, s: 'Età o chilometri oltre la soglia', go: 'vendita' });
      const ck = X().checkin.filter((c) => c.stato === 'completato' && !c.visto); L.push({ n: ck.length, ico: 'scan', cls: 'warn', t: `${ck.length} check-in online da verificare`, s: 'Il cliente ha caricato dati e documenti', go: 'clienti?docs' });
      return L;
    });

    /* ======================= REGOLE SUL VEICOLO (defleet, vendita, Second Life) ======================= */
    const vendDi = (vid) => X().vendita.find((e) => e.veh === vid && e.stato !== 'venduto');
    const DEFLEET = ['ricondizionamento', 'in vendita', 'trattativa'];
    const vs0 = G.vehStato; G.vehStato = (v) => { const s = vs0(v); const e = vendDi(v.id); return e && DEFLEET.includes(e.stato) && s !== 'noleggiato' ? 'vendita' : s; };
    const lib0 = G.libero; G.libero = (vid, s, e, ig) => { const v = G.veh(vid); if (!v || v.venduto) return false; const x = vendDi(vid); if (x && DEFLEET.includes(x.stato)) return false; return lib0(vid, s, e, ig); };
    const slDi = (vid) => { const e = vendDi(vid); return e && e.stato === 'second life' ? e : null; };

    /* ======================= PRENOTAZIONE: extra, coperture, stagioni, canale ======================= */
    const stagione = (d) => X().stagioni.find((s) => s.dal <= d && d <= s.al);
    const stopSale = (cat, d1, d2) => X().stop.find((s) => s.tipo === 'stop' && s.cat === cat && s.dal <= d2 && d1 <= s.al);
    function calcolo(tipo, len, start, vehId, base, extras, cop) {
      const st = (tipo !== 'lungo' && stagione(start)) || null; const sl = vehId && slDi(vehId);
      let unit = Math.round(base * (1 + (st ? st.perc : 0) / 100) * (1 - (sl ? sl.sl.sconto : 0) / 100));
      const day = extras.filter((e) => e.unita === 'giorno').reduce((s, e) => s + e.prezzo, 0) + (cop ? cop.prezzo : 0);
      const once = extras.filter((e) => e.unita === 'noleggio').reduce((s, e) => s + e.prezzo, 0) + extras.filter((e) => e.unita === 'mese').reduce((s, e) => s + e.prezzo * (tipo === 'breve' ? 1 : 0), 0);
      const month = extras.filter((e) => e.unita === 'mese').reduce((s, e) => s + e.prezzo, 0);
      let tot;
      if (tipo === 'breve') tot = unit * len + day * len + once;
      else { unit += day * 30 + month; tot = unit * len + once; }
      return { unit, tot, st, sl, day, once };
    }
    const canaliOpts = () => [['In sede', 'In sede'], ['Telefono', 'Telefono'], ['WhatsApp', 'WhatsApp'], ['Sito', 'Sito / booking engine'], ['App', 'App clienti'], ...X().canali.filter((c) => c.tipo !== 'Diretto' && c.attivo).map((c) => [c.nome, `${c.nome} (${c.tipo})`]), ...X().partner.map((p) => ['p:' + p.id, `Partner · ${p.nome}`])];
    PREN_X.push({
      body: (pre) => `<details class="pxbox" ${pre.extras ? 'open' : ''}><summary>Extra, coperture e canale di vendita</summary>
        <div class="grid2" style="margin-top:10px">
          <label class="fld"><span>Copertura danni</span><select class="sel" name="pxcop" data-px>${opt(X().coperture.map((c) => [c.id, `${c.nome}${c.prezzo ? ` · +${eur(c.prezzo)}/giorno` : ''}`]), pre.cop || 'base')}</select></label>
          <label class="fld"><span>Canale / partner</span><select class="sel" name="pxcan" data-px>${opt(canaliOpts(), pre.canale || 'In sede')}</select></label>
        </div>
        <div class="xchk">${X().extra.filter((e) => e.attivo).map((e) => `<label class="chk"><input type="checkbox" name="px_${e.id}" value="1" data-px ${(pre.extras || []).includes(e.id) ? 'checked' : ''}> ${esc(e.nome)} <span class="muted small">+${eur(e.prezzo)}/${e.unita}</span></label>`).join('')}</div>
      </details><div class="note info" id="pxr" hidden></div>`,
      upd: (f, ctx) => {
        const box = $('#pxr', f); if (!box) return;
        const ex = X().extra.filter((e) => f['px_' + e.id] && f['px_' + e.id].checked); const cop = copById(f.pxcop.value);
        const r = calcolo(ctx.tipo, ctx.len, ctx.start, f.veh.value, ctx.q.unit, ex, cop);
        const cat = ctx.a.categoria; const ss = stopSale(cat, ctx.start, ctx.end);
        const bits = [];
        if (r.st) bits.push(`Stagione “${esc(r.st.nome)}” ${r.st.perc > 0 ? '+' : ''}${r.st.perc}%`);
        if (r.sl) bits.push(`Veicolo Second Life −${r.sl.sl.sconto}%`);
        if (ex.length || cop.prezzo) bits.push(`extra ${ctx.tipo === 'breve' ? eur(r.day) + '/giorno' : 'inclusi nel canone'}${r.once ? ` + ${eur(r.once)} una tantum` : ''}`);
        const fr = X().franchigie[cat]; bits.push(`franchigia cliente ${eur(Math.round(fr.franchigia * cop.perc))} · deposito ${eur(fr.deposito)}`);
        box.hidden = !ss; box.innerHTML = ss ? `<b>Stop sale sulla categoria in queste date</b> (${esc(ss.nota || 'blocco vendite')}): online non si vende, in sede decidi tu.` : '';
        /* il riepilogo standard viene riscritto subito dopo: lo sostituisco con il prezzo finale */
        Promise.resolve().then(() => { const rp = $('#riep', f); if (!rp) return; const occ = (rp.innerHTML.match(/ · \d+ di \d+ unità occupate/) || [''])[0]; rp.innerHTML = `<b>${eur(r.unit)}${G.UNITA[ctx.tipo]}</b> · ${fmtDL(ctx.start)} → ${fmtDL(ctx.end)} · totale contratto <b>${eur(r.tot)}</b>${occ}<br><span class="small">${bits.join(' · ')}</span>`; });
      },
      submit: (c, fd) => {
        const ex = X().extra.filter((e) => fd['px_' + e.id]); const cop = copById(fd.pxcop);
        const r = calcolo(c.tipo, c.len, c.start, c.veh, c.unit, ex, cop);
        c.unit = r.unit; c.tot = r.tot; c.extras = ex.map((e) => e.id); c.cop = cop.id;
        if (c.tipo !== 'breve' && r.once) c.extraUna = r.once;
        if (fd.pxcan) { if (fd.pxcan.startsWith('p:')) { c.partner = fd.pxcan.slice(2); c.canale = 'Partner'; } else c.canale = fd.pxcan; }
        if (ex.some((e) => e.cond2)) c.cond2 = { nome: '', cognome: '', nascita: '', patNum: '' };
        if (r.sl) c.secondLife = true;
      },
    });
    const pagaUna = (c) => { if (c.extraUna && !c.extraUnaPag && c.stato !== 'richiesta') { c.extraUnaPag = true; S().pagamenti.push({ id: G.uid('p'), contr: c.id, cli: c.cli, due: c.start, imp: c.extraUna, desc: 'Extra una tantum', metodo: 'Carta', stato: 'aperto', pagatoIl: null, solleciti: 0 }); } };
    G.on('nuovo', pagaUna); G.on('conferma', pagaUna);

    /* ======================= CONSEGNA E RICONSEGNA: CaRGOS, deposito, danni su sagoma, firma ======================= */
    const SAGOMA = (marks = [], editable) => `<div class="bp ${editable ? 'ed' : ''}"><svg viewBox="0 0 360 160" role="img" aria-label="Sagoma del veicolo vista dall’alto${editable ? ': tocca dove c’è un danno' : ''}">
      <rect x="20" y="22" width="320" height="116" rx="46" fill="#F4F4F5" stroke="#9A9AA0" stroke-width="2"/>
      <path d="M118 34h106c14 0 22 10 24 22v48c-2 12-10 22-24 22H118c-14 0-22-10-24-22V56c2-12 10-22 24-22z" fill="#fff" stroke="#C9C9CF" stroke-width="2"/>
      <path d="M96 52c8-6 14-8 22-8v72c-8 0-14-2-22-8z M248 44c8 0 14 2 20 8v56c-6 6-12 8-20 8z" fill="#DDE8F3" stroke="#9AB4CC"/>
      <rect x="54" y="12" width="44" height="14" rx="6" fill="#55565B"/><rect x="254" y="12" width="44" height="14" rx="6" fill="#55565B"/><rect x="54" y="134" width="44" height="14" rx="6" fill="#55565B"/><rect x="254" y="134" width="44" height="14" rx="6" fill="#55565B"/>
      <text x="26" y="84" font-size="10" fill="#9A9AA0">ANT.</text><text x="306" y="84" font-size="10" fill="#9A9AA0">POST.</text>
      ${marks.map((m, i) => `<g class="mk ${m.nuovo ? 'new' : ''}"><circle cx="${m.x}" cy="${m.y}" r="8"/><text x="${m.x}" y="${m.y + 3.5}" text-anchor="middle">${i + 1}</text><title>${esc(m.desc || '')} · ${m.data ? fmtDL(m.data) : ''}</title></g>`).join('')}
    </svg></div>`;
    const danniVeh = (vid) => X().danni.filter((d) => d.veh === vid && !d.riparato);
    const firmaPad = () => `<div class="fld"><span>Firma del cliente</span><div class="sigpad"><canvas width="520" height="150" aria-label="Spazio per la firma"></canvas><div class="sig-acts"><button type="button" class="btn btn-ghost btn-sm" data-sigclr>Cancella</button><button type="button" class="btn btn-line btn-sm" data-otp>${icon16(I.phone)}Firma con codice OTP via SMS</button></div></div><input type="hidden" name="sig"><div class="otp" hidden><label class="fld"><span>Codice ricevuto dal cliente</span><input class="in num" name="otp" inputmode="numeric" maxlength="6" placeholder="6 cifre"></label></div></div>`;
    CHECK_X.push({
      body: (kind, c) => {
        const v = G.veh(c.veh); const fr = X().franchigie[catDi(c)];
        const s = cgDi(c.id); const err = cgErrori(c);
        let h = '';
        if (kind === 'consegna') {
          h += s && s.stato === 'inviata' ? `<div class="note info">${icon16(I.police)} Scheda CaRGOS inviata il ${fmtDL(s.inviata)} · ricevuta ${esc(s.prot)}</div>`
            : err.length ? `<div class="note bad"><b>CaRGOS: la consegna è bloccata.</b> Mancano: ${esc(err.join(', '))}. <button type="button" class="btn btn-ghost btn-sm" data-open="k:${c.cli}">Completa i dati del cliente</button></div>`
              : '<div class="note info">La scheda CaRGOS verrà trasmessa alla Polizia di Stato quando confermi la consegna.</div>';
          h += `<label class="chk"><input type="checkbox" name="dep" value="1" ${c.deposito || c.tipo === 'lungo' ? '' : 'checked'}> Pre-autorizza il deposito cauzionale di <b>&nbsp;${eur(fr.deposito)}&nbsp;</b> sulla carta (POS virtuale)</label>`;
        } else if (c.deposito && c.deposito.stato === 'bloccato') {
          h += `<div class="fld"><span>Deposito cauzionale ${eur(c.deposito.imp)} bloccato sulla carta</span><div class="fuel"><label><input type="radio" name="depx" value="sblocca" checked><span>Sblocca tutto</span></label><label><input type="radio" name="depx" value="trattieni"><span>Trattieni una parte</span></label></div><input class="in num" type="number" name="depimp" min="0" max="${c.deposito.imp}" placeholder="Importo da trattenere" style="margin-top:6px"></div>`;
        }
        h += `<div class="fld"><span>Danni sulla sagoma <small class="muted">(tocca il punto del danno; in grigio quelli già noti)</small></span>${SAGOMA(danniVeh(v.id))}<input type="hidden" name="bp" value="[]"></div>`;
        h += firmaPad();
        return h;
      },
      bind: (kind, c, f) => {
        const svg = $('.bp svg', f); const bp = f.bp; const marks = [];
        svg.closest('.bp').classList.add('ed');
        svg.addEventListener('click', (e) => {
          const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse());
          const desc = prompt('Descrivi il danno (es. graffio, ammaccatura, crepa):', 'Graffio'); if (desc == null) return;
          marks.push({ x: Math.round(p.x), y: Math.round(p.y), desc }); bp.value = JSON.stringify(marks);
          svg.insertAdjacentHTML('beforeend', `<g class="mk new"><circle cx="${Math.round(p.x)}" cy="${Math.round(p.y)}" r="8"/><text x="${Math.round(p.x)}" y="${Math.round(p.y) + 3.5}" text-anchor="middle">+</text></g>`);
        });
        bindFirma(f);
      },
      check: (kind, c, fd, f) => {
        if (kind !== 'consegna') return true;
        let s = cgDi(c.id);
        if (!s || s.stato !== 'inviata') { s = cgCrea(c); if (!cgInvia(s)) { G.save(); return fail(f, `CaRGOS: la scheda non può partire, mancano ${s.errori.join(', ')}. Completa l’anagrafica del cliente: senza comunicazione il veicolo non si consegna.`); } }
        return true;
      },
      submit: (kind, c, fd) => {
        const v = G.veh(c.veh);
        JSON.parse(fd.bp || '[]').forEach((m) => X().danni.push({ id: G.uid('dn'), veh: v.id, contr: c.id, x: m.x, y: m.y, desc: m.desc, data: T, fase: kind }));
        const firma = { quando: T, metodo: fd.sig === 'OTP' ? 'OTP via SMS' : 'Firma su tablet', img: fd.sig && fd.sig !== 'OTP' ? fd.sig : '' };
        if (kind === 'consegna') {
          c.firma = firma;
          if (fd.dep) c.deposito = { imp: X().franchigie[catDi(c)].deposito, stato: 'bloccato', quando: T };
        } else {
          c.firmaRitiro = firma;
          if (c.deposito && c.deposito.stato === 'bloccato') {
            const tr = fd.depx === 'trattieni' ? Math.min(c.deposito.imp, Math.max(0, +fd.depimp || 0)) : 0;
            c.deposito.stato = tr ? 'trattenuto' : 'sbloccato'; c.deposito.trattenuto = tr; c.deposito.chiuso = T;
            if (tr) S().pagamenti.push({ id: G.uid('p'), contr: c.id, cli: c.cli, due: T, imp: tr, desc: 'Trattenuta dal deposito cauzionale', metodo: 'Carta', stato: 'pagato', pagatoIl: T, solleciti: 0 });
          }
        }
      },
    });
    function bindFirma(f) {
      const cv = $('.sigpad canvas', f); if (!cv) return; const ctx = cv.getContext('2d'); let draw = false, used = false;
      ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#111';
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.addEventListener('pointerdown', (e) => { draw = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); });
      cv.addEventListener('pointermove', (e) => { if (!draw) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); used = true; });
      const end = () => { if (!draw) return; draw = false; if (used) { f.sig.value = cv.toDataURL('image/png'); if (f.firma) f.firma.checked = true; } };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      $('[data-sigclr]', f).addEventListener('click', () => { ctx.clearRect(0, 0, cv.width, cv.height); used = false; f.sig.value = ''; if (f.firma) f.firma.checked = false; });
      $('[data-otp]', f).addEventListener('click', () => {
        const code = String(Math.floor(100000 + Math.random() * 900000)); f.dataset.otp = code; $('.otp', f).hidden = false;
        G.toast(`Demo: SMS inviato al cliente con il codice ${code}`);
        f.otp.oninput = () => { if (f.otp.value === f.dataset.otp) { f.sig.value = 'OTP'; if (f.firma) f.firma.checked = true; G.toast('Firma OTP verificata'); } };
      });
    }

    /* ======================= CaRGOS ======================= */
    V.cargos = () => {
      const x = X().cargos; const inv = x.invii.filter((s) => insede(G.contr(s.contr)));
      const manc = cgMancanti(); const err = manc.filter((c) => cgErrori(c).length);
      const mese = inv.filter((s) => s.stato === 'inviata' && s.inviata >= addD(T, -30)).length;
      const righe = () => {
        const r = inv.map((s) => ({ s, c: G.contr(s.contr) }));
        cgRichiesti().forEach((c) => { if (!cgDi(c.id)) r.push({ s: { id: 'v' + c.id, contr: c.id, stato: 'da inviare', virtuale: true, errori: [] }, c }); });
        return r.filter((o) => o.c);
      };
      const stato = (o) => (o.s.virtuale || o.s.stato === 'da inviare' ? (cgErrori(o.c).length ? 'errore' : 'da inviare') : o.s.stato);
      return head('CaRGOS · comunicazioni alla Polizia di Stato', 'Per ogni noleggio, a privati e ad aziende, i dati del conducente e del veicolo vanno trasmessi prima della consegna.', `<button class="btn btn-line" data-act="cgFile">${I.dl}Scarica file per invio manuale</button><button class="btn btn-dark" data-act="cgTutte">${I.police}Invia tutte le schede pronte</button>`) + `
      <div class="kpis k4">
        <div class="kpi"><small>Da inviare</small><b style="color:${manc.length ? 'var(--warn)' : 'inherit'}">${manc.length}</b><span>consegne nei prossimi 14 giorni</span></div>
        <div class="kpi"><small>Bloccate per dati mancanti</small><b style="color:${err.length ? 'var(--bad)' : 'inherit'}">${err.length}</b><span>da completare in anagrafica</span></div>
        <div class="kpi"><small>Inviate negli ultimi 30 giorni</small><b>${mese}</b><span>con ricevuta</span></div>
        <div class="kpi"><small>Invio</small><b style="font-size:18px">${x.auto ? 'Automatico' : 'Manuale'}</b><span>${x.quando === 'stipula' ? 'alla conferma del contratto' : 'alla consegna del veicolo'}</span></div>
      </div>
      <div class="note info" style="margin-bottom:14px">Il gestionale compila la scheda da anagrafica, documento, patente, veicolo e contratto, la invia e conserva la ricevuta. <b>Se mancano dati obbligatori la consegna resta bloccata.</b> In questa demo l’invio è simulato: per l’invio reale servono le credenziali dell’agenzia rilasciate dalla Questura e il collegamento al servizio, da configurare sul server (mai nel browser).</div>` +
      list('cargos', {
        tabs: [['da inviare', 'Da inviare', (o) => stato(o) === 'da inviare'], ['errore', 'Dati mancanti', (o) => stato(o) === 'errore' && o.c.stato === 'confermata'], ['inviata', 'Inviate', (o) => o.s.stato === 'inviata'], ['annullata', 'Annullate', (o) => o.s.stato === 'annullata'], ['tutte', 'Tutte', () => true]],
        ph: 'Cerca contratto, conducente, targa…', rows: righe,
        text: (o) => `${o.c.num} ${G.cliNome(G.cli(o.c.cli))} ${(G.veh(o.c.veh) || {}).targa} ${o.s.prot || ''}`,
        open: (o) => 'cg:' + o.c.id, sort: { i: 2, d: 1 },
        cols: [
          { l: 'Contratto', main: true, h: (o) => t2(esc(o.c.num), `${esc(G.cliNome(G.cli(o.c.cli)))} · ${G.cli(o.c.cli).tipo === 'azienda' ? 'azienda' : 'privato'}`), c: (o) => o.c.num, s: (o) => o.c.num },
          { l: 'Veicolo', h: (o) => vehCell(G.veh(o.c.veh)), c: (o) => (G.veh(o.c.veh) || {}).targa },
          { l: 'Consegna', h: (o) => t2(fmtDL(o.c.start), G.rel(o.c.start)), c: (o) => o.c.start, s: (o) => o.c.start },
          { l: 'Ricevuta', hm: true, h: (o) => (o.s.prot ? `<span class="mono">${esc(o.s.prot)}</span>` : '<span class="muted">—</span>'), c: (o) => o.s.prot || '' },
          { l: 'Stato', st: true, h: (o) => { const st = stato(o); return pill('cg', st) + (st === 'errore' ? `<small class="err1">${esc(cgErrori(o.c).slice(0, 2).join(', '))}${cgErrori(o.c).length > 2 ? '…' : ''}</small>` : ''); }, c: (o) => P.cg[stato(o)][1] },
          { l: '', act: true, r: true, h: (o) => { const st = stato(o); return st === 'da inviare' ? `<button class="btn btn-line btn-sm" data-act="cgInvia" data-id="${o.c.id}">Invia</button>` : st === 'errore' ? `<button class="btn btn-ghost btn-sm" data-open="k:${o.c.cli}">Completa dati</button>` : ''; }, c: () => '' },
        ],
      }) + `<div class="dash" style="margin-top:18px"><div>
        <section class="card"><div class="card-h"><h2>Registro invii, errori e avvisi</h2></div><div class="card-b"><div class="list">${x.registro.slice(0, 12).map((l) => `<div class="li"><span class="li-ico ${l.liv === 'errore' ? 'bad' : l.liv === 'ok' ? 'good' : 'warn'}">${l.liv === 'errore' ? I.alert : l.liv === 'ok' ? I.check : I.clock}</span><span class="li-m"><span class="li-t" style="white-space:normal">${esc(l.m)}</span></span><span class="li-r">${new Date(l.t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>`).join('') || '<div class="empty">Nessun evento.</div>'}</div></div></section>
      </div><div>
        <section class="card"><div class="card-h"><h2>Impostazioni CaRGOS</h2></div><div class="card-b" style="display:grid;gap:12px">
          <label class="fld"><span>Quando inviare</span><select class="sel" data-xs="cargos.quando">${opt([['stipula', 'Alla conferma del contratto (consigliato)'], ['consegna', 'Al momento della consegna']], x.quando)}</select></label>
          <div class="chk" style="justify-content:space-between"><span>Invio automatico</span>${sw('cargos.auto', x.auto, 'Invio automatico')}</div>
          <label class="fld"><span>Operatore (ragione sociale dell’agenzia)</span><input class="in" data-xs="cargos.agenzia" value="${esc(x.agenzia)}"></label>
          <label class="fld"><span>Codice agenzia CaRGOS</span><input class="in" data-xs="cargos.codice" value="${esc(x.codice)}" placeholder="Rilasciato dalla Questura"></label>
          <label class="fld"><span>Utente del servizio</span><input class="in" data-xs="cargos.utente" value="${esc(x.utente)}" placeholder="Es. tamrent.cargos" autocomplete="off"></label>
          <p class="muted small">Password e chiave del servizio non si salvano qui: vanno nel server del gestionale. Riferimento: art. 17 del D.L. 113/2018 e decreto attuativo del Ministero dell’Interno; verificare i tempi d’invio sul manuale operativo CaRGOS.</p>
        </div></section>
      </div></div>`;
    };
    FAB.cargos = null;
    OPEN.cg = (cid) => {
      const c = G.contr(cid); if (!c) return; setCur('cg', cid);
      const s = cgDi(c.id); const err = cgErrori(c); const rec = cgRecord({ contr: c.id });
      const st = s ? (s.stato === 'da inviare' && err.length ? 'errore' : s.stato) : err.length ? 'errore' : 'da inviare';
      openDrawer(drH('Scheda CaRGOS', esc(c.num), `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${pill('cg', st)}${s && s.prot ? `<span class="tag mono">${esc(s.prot)}</span>` : ''}</div>`) + `<div class="dr-b">
        ${err.length ? `<div class="note bad"><b>Dati mancanti o non validi:</b> ${esc(err.join(', '))}.<br>Correggili nella scheda del cliente, poi invia di nuovo.</div>` : ''}
        ${s && s.stato === 'inviata' ? `<div class="note info">Trasmessa il ${fmtDL(s.inviata)}. Ricevuta <b>${esc(s.prot)}</b>. Il controllo sui dati lo fa la Polizia: non arrivano esiti all’agenzia.</div>` : ''}
        <div class="sec"><h3>Dati trasmessi</h3><dl class="kv">${rec.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v ? esc(v) : '<span class="pill bad">mancante</span>'}</dd>`).join('')}</dl></div>
        <div class="sec"><h3>Contratto</h3><button class="li" data-open="c:${c.id}"><span class="li-m"><span class="li-t">${esc(G.cliNome(G.cli(c.cli)))}</span><span class="li-s">${esc(G.vehNome(G.veh(c.veh)))} · ${periodo(c)}</span></span><span class="li-r">${pill('c', c.stato)}</span></button></div>
      </div><div class="dr-f">${s && s.stato === 'inviata' ? `<button class="btn btn-line" data-act="cgAnnulla" data-id="${c.id}">Annulla scheda</button>` : `<button class="btn btn-primary" data-act="cgInvia" data-id="${c.id}" ${err.length ? 'disabled' : ''}>${I.police}Invia ora</button>`}<button class="btn btn-line" data-open="k:${c.cli}">Apri cliente</button><button class="btn btn-line" data-act="cgUno" data-id="${c.id}">${I.dl}Scarica scheda</button></div>`);
    };
    A.cgInvia = (el) => { const c = G.contr(el.dataset.id); const s = cgCrea(c); const ok = cgInvia(s); G.log(ok ? `ha inviato la scheda CaRGOS di ${c.num}` : `invio CaRGOS di ${c.num} non riuscito`); refresh(ok ? `Scheda CaRGOS inviata · ricevuta ${s.prot}` : 'Mancano dati: scheda non inviata'); };
    A.cgAnnulla = (el) => G.confirm('Annullare la scheda CaRGOS?', 'Va annullata solo se il contratto non ha avuto luogo o i dati erano errati (poi si reinvia).', 'Annulla scheda', () => { const s = cgDi(el.dataset.id); s.stato = 'annullata'; X().cargos.registro.unshift({ t: new Date().toISOString(), liv: 'avviso', m: `${G.contr(s.contr).num}: scheda annullata dall’operatore` }); refresh('Scheda annullata'); });
    A.cgTutte = () => { const m = cgMancanti(); let ok = 0, ko = 0; m.forEach((c) => { const s = cgCrea(c); if (cgInvia(s)) ok++; else ko++; }); G.log(`ha inviato ${ok} schede CaRGOS`); refresh(m.length ? `${ok} schede inviate${ko ? ` · ${ko} bloccate per dati mancanti` : ''}` : 'Nessuna scheda da inviare'); };
    const cgTesto = (cs) => cs.map((c) => cgRecord({ contr: c.id }).map(([k, v]) => `${k}: ${v || ''}`).join('\n')).join('\n\n-----\n\n');
    A.cgUno = (el) => { const c = G.contr(el.dataset.id); scarica(`cargos-${c.num}.txt`, `Scheda CaRGOS · anteprima dati\n\n${cgTesto([c])}\n`); };
    A.cgFile = () => { const cs = cgMancanti().filter((c) => !cgErrori(c).length); if (!cs.length) return G.toast('Nessuna scheda pronta da scaricare'); scarica(`cargos-${T}.txt`, `Schede CaRGOS pronte · ${fmtDL(T)}\nAnteprima dei dati. Per il caricamento sul portale va usato il tracciato record del manuale CaRGOS.\n\n${cgTesto(cs)}\n`); G.toast(`${cs.length} schede nel file`); };

    /* ======================= FATTURE ELETTRONICHE ======================= */
    V.fatture = () => {
      const fs = X().fatture.filter((f) => !f.contr || insede(G.contr(f.contr)));
      const ms = T.slice(0, 8) + '01'; const mese = fs.filter((f) => f.data >= ms);
      const tot = mese.reduce((s, f) => s + f.imp, 0);
      const senza = pagamenti().filter((p) => p.stato === 'pagato' && !X().fatture.some((f) => f.pag === p.id));
      return head('Fatture elettroniche', 'Fattura automatica a ogni incasso, invio allo SdI, nota di credito ed export per il commercialista. Per i privati il codice destinatario è 0000000.', `<button class="btn btn-line" data-act="fExport">${I.dl}Export commercialista</button>${senza.length ? `<button class="btn btn-line" data-act="fGenera">Genera mancanti (${senza.length})</button>` : ''}<button class="btn btn-line" data-act="fEsiti">Aggiorna esiti SdI</button><button class="btn btn-dark" data-act="fInviaTutte">Invia allo SdI</button>`) + `
      <div class="kpis k4">
        <div class="kpi"><small>Fatturato del mese</small><b>${eur(tot)}</b><span>imponibile ${eur(imponibile(tot))} · IVA ${eur(tot - imponibile(tot))}</span></div>
        <div class="kpi"><small>Da inviare</small><b>${fs.filter((f) => f.sdi === 'da inviare').length}</b><span>allo SdI</span></div>
        <div class="kpi"><small>Scartate</small><b style="color:${fs.some((f) => f.sdi === 'scartata') ? 'var(--bad)' : 'inherit'}">${fs.filter((f) => f.sdi === 'scartata').length}</b><span>da correggere</span></div>
        <div class="kpi"><small>Fatturazione automatica</small><b style="font-size:18px">${X().fatt.auto ? 'Attiva' : 'Spenta'}</b><span>${sw('fatt.auto', X().fatt.auto, 'Fattura automatica all’incasso')}</span></div>
      </div>` + list('fatture', {
        tabs: [['tutte', 'Tutte', () => true], ['da inviare', 'Da inviare', (f) => f.sdi === 'da inviare'], ['inviata', 'In attesa', (f) => f.sdi === 'inviata'], ['scartata', 'Scartate', (f) => f.sdi === 'scartata'], ['nc', 'Note di credito', (f) => f.tipo === 'TD04']],
        ph: 'Cerca numero, cliente, contratto…', rows: () => fs,
        text: (f) => `${f.num} ${G.cliNome(G.cli(f.cli))} ${f.desc}`,
        filters: [{ k: 'ct', l: 'Privati e aziende', o: [['privato', 'Solo privati'], ['azienda', 'Solo aziende']], fn: (f, v) => (G.cli(f.cli) || {}).tipo === v }],
        open: (f) => 'f:' + f.id, sort: { i: 0, d: -1 },
        cols: [
          { l: 'Fattura', main: true, h: (f) => t2(`${f.tipo === 'TD04' ? 'NC ' : ''}${esc(f.num)}`, fmtDL(f.data)), c: (f) => f.num, s: (f) => f.data + f.num },
          { l: 'Cliente', h: (f) => { const k = G.cli(f.cli); return t2(esc(G.cliNome(k)), k ? (k.tipo === 'azienda' ? `P.IVA ${esc(k.piva)}` : `Privato · ${esc(k.cf || 'CF mancante')}`) : ''); }, c: (f) => G.cliNome(G.cli(f.cli)), s: (f) => G.cliNome(G.cli(f.cli)) },
          { l: 'Descrizione', hm: true, h: (f) => esc(f.desc) },
          { l: 'Imponibile', r: true, hm: true, h: (f) => `<span class="num">${eur(imponibile(f.imp), true)}</span>`, c: (f) => f2(imponibile(f.imp)).replace('.', ',') },
          { l: 'Totale', r: true, h: (f) => `<b class="num">${eur(f.imp, true)}</b>`, c: (f) => f2(f.imp).replace('.', ','), s: (f) => f.imp },
          { l: 'SdI', st: true, h: (f) => pill('f', f.sdi), c: (f) => P.f[f.sdi][1] },
          { l: '', act: true, r: true, h: (f) => `<span class="nowrap"><button class="btn btn-ghost btn-sm" data-act="fXml" data-id="${f.id}">XML</button><button class="btn btn-ghost btn-sm" data-act="fPdf" data-id="${f.id}">PDF</button></span>`, c: () => '' },
        ],
        sum: (r) => `totale ${eur(r.reduce((s, f) => s + f.imp, 0))}`,
      });
    };
    OPEN.f = (id) => {
      const f = X().fatture.find((x) => x.id === id); if (!f) return; setCur('f', id);
      const k = G.cli(f.cli); const c = G.contr(f.contr);
      openDrawer(drH(f.tipo === 'TD04' ? 'Nota di credito' : 'Fattura elettronica', esc(f.num), `<div style="margin-top:8px;display:flex;gap:6px">${pill('f', f.sdi)}<span class="tag">${f.tipo}</span></div>`) + `<div class="dr-b">
        ${f.sdi === 'scartata' ? `<div class="note bad">Scartata dallo SdI: ${esc(f.scarto || 'dati non validi')}. Correggi i dati del cliente e reinvia.</div>` : ''}
        <div class="sec"><h3>Importi</h3><dl class="kv"><dt>Data</dt><dd>${fmtDL(f.data)}</dd><dt>Descrizione</dt><dd>${esc(f.desc)}</dd><dt>Imponibile</dt><dd>${eur(imponibile(f.imp), true)}</dd><dt>IVA 22%</dt><dd>${eur(f.imp - imponibile(f.imp), true)}</dd><dt>Totale</dt><dd><b>${eur(f.imp, true)}</b></dd>${f.rif ? `<dt>Rettifica</dt><dd>fattura ${esc(f.rif)}</dd>` : ''}</dl></div>
        <div class="sec"><h3>Cliente</h3>${k ? `<button class="li" data-open="k:${k.id}"><span class="li-m"><span class="li-t">${esc(G.cliNome(k))}</span><span class="li-s">${k.tipo === 'azienda' ? `P.IVA ${esc(k.piva)} · SDI ${esc(k.sdi || '—')}` : `Privato · C.F. ${esc(k.cf || 'mancante')} · codice destinatario 0000000`}</span></span></button>` : '<span class="muted">—</span>'}</div>
        ${c ? `<div class="sec"><h3>Contratto</h3><button class="li" data-open="c:${c.id}"><span class="li-m"><span class="li-t">${esc(c.num)}</span><span class="li-s">${esc(G.vehNome(G.veh(c.veh)))} · ${periodo(c)}</span></span></button></div>` : ''}
        <div class="sec"><h3>Anteprima XML (FatturaPA 1.2)</h3><pre class="xml">${esc(fatturaXML(f))}</pre></div>
      </div><div class="dr-f">${['da inviare', 'scartata'].includes(f.sdi) ? `<button class="btn btn-primary" data-act="fInvia" data-id="${f.id}">Invia allo SdI</button>` : ''}<button class="btn btn-line" data-act="fXml" data-id="${f.id}">${I.dl}XML</button><button class="btn btn-line" data-act="fPdf" data-id="${f.id}">${I.print}Copia di cortesia</button>${f.tipo === 'TD01' && !X().fatture.some((n) => n.rif === f.num) ? `<button class="btn btn-danger" data-act="fNc" data-id="${f.id}">Nota di credito</button>` : ''}</div>`);
    };
    const fNome = (f) => `IT${(X().azienda.piva || '00000000000').replace(/\D/g, '')}_${String(f.prog).padStart(5, '0')}.xml`;
    A.fXml = (el) => { const f = X().fatture.find((x) => x.id === el.dataset.id); scarica(fNome(f), fatturaXML(f), 'application/xml'); };
    A.fPdf = (el) => {
      const f = X().fatture.find((x) => x.id === el.dataset.id); const k = G.cli(f.cli) || {}; const az = X().azienda;
      stampa(`Fattura ${f.num}`, `<h1>${f.tipo === 'TD04' ? 'Nota di credito' : 'Fattura'} n. ${esc(f.num)}</h1><p class="muted">del ${fmtDL(f.data)} · copia di cortesia, l’originale è il file XML trasmesso allo SdI</p>
        <table><tr><th>Emittente</th><td>${esc(az.rs)}<br>${esc(az.ind)}, ${esc(az.cap)} ${esc(az.comune)} (${esc(az.prov)})<br>P.IVA ${esc(az.piva || 'da configurare')}</td></tr><tr><th>Cliente</th><td>${esc(G.cliNome(k))}<br>${esc([k.ind, k.cap, k.citta].filter(Boolean).join(', '))}<br>${k.tipo === 'azienda' ? `P.IVA ${esc(k.piva)}` : `C.F. ${esc(k.cf || '')}`}</td></tr></table>
        <table><tr><th style="width:auto">Descrizione</th><th class="r" style="width:20%">Imponibile</th><th class="r" style="width:14%">IVA</th><th class="r" style="width:18%">Totale</th></tr><tr><td>${esc(f.desc)}</td><td class="r">${eur(imponibile(f.imp), true)}</td><td class="r">22%</td><td class="r"><b>${eur(f.imp, true)}</b></td></tr></table>`);
    };
    A.fInvia = (el) => { const f = X().fatture.find((x) => x.id === el.dataset.id); const k = G.cli(f.cli); if (k && k.tipo !== 'azienda' && !G.cfValido(k.cf)) { f.sdi = 'scartata'; f.scarto = '00200 · codice fiscale del cessionario non valido'; return refresh('Scartata: codice fiscale non valido'); } f.sdi = 'inviata'; f.scarto = ''; G.log(`ha inviato allo SdI la fattura ${f.num}`); refresh(`Fattura ${f.num} inviata allo SdI`); };
    A.fInviaTutte = () => { const fs = X().fatture.filter((f) => f.sdi === 'da inviare'); fs.forEach((f) => { const k = G.cli(f.cli); if (k && k.tipo !== 'azienda' && !G.cfValido(k.cf)) { f.sdi = 'scartata'; f.scarto = '00200 · codice fiscale del cessionario non valido'; } else f.sdi = 'inviata'; }); refresh(fs.length ? `${fs.length} fatture inviate allo SdI` : 'Nessuna fattura da inviare'); };
    A.fEsiti = () => { const fs = X().fatture.filter((f) => f.sdi === 'inviata'); fs.forEach((f) => { f.sdi = 'consegnata'; }); refresh(fs.length ? `${fs.length} fatture consegnate` : 'Nessun esito in attesa'); };
    A.fGenera = () => { const ps = pagamenti().filter((p) => p.stato === 'pagato' && !X().fatture.some((f) => f.pag === p.id)); ps.forEach((p) => nuovaFattura(p)); refresh(`${ps.length} fatture generate`); };
    A.fNc = (el) => { const f = X().fatture.find((x) => x.id === el.dataset.id); G.confirm('Emettere una nota di credito?', `Storna la fattura ${esc(f.num)} di ${eur(f.imp, true)}.`, 'Emetti nota di credito', () => { const anno = T.slice(0, 4); const n = X().fatt.prossimo[anno] || 1; X().fatt.prossimo[anno] = n + 1; X().fatture.unshift({ id: G.uid('f'), num: `${anno}/${String(n).padStart(4, '0')}`, data: T, cli: f.cli, contr: f.contr, pag: f.pag, imp: -f.imp, tipo: 'TD04', rif: f.num, desc: `Storno fattura ${f.num}`, sdi: 'da inviare', prog: X().fatt.progressivo++ }); refresh('Nota di credito creata'); }); };
    A.fExport = () => { const L = [['Numero', 'Data', 'Tipo', 'Cliente', 'Privato/Azienda', 'CF/P.IVA', 'Imponibile', 'IVA', 'Totale', 'Stato SdI', 'Contratto']]; X().fatture.forEach((f) => { const k = G.cli(f.cli) || {}; const c = G.contr(f.contr) || {}; L.push([f.num, f.data, f.tipo, G.cliNome(k), k.tipo || '', k.tipo === 'azienda' ? k.piva : k.cf, f2(imponibile(f.imp)).replace('.', ','), f2(f.imp - imponibile(f.imp)).replace('.', ','), f2(f.imp).replace('.', ','), f.sdi, c.num || '']); }); scarica(`tamrent-fatture-${T}.csv`, '﻿' + L.map((r) => r.map((x) => `"${String(x == null ? '' : x).replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv'); G.toast(`${X().fatture.length} documenti esportati`); };

    /* ======================= LISTINO: stagioni, extra, coperture, franchigie, percorrenza ======================= */
    const v0List = V.listino;
    V.listino = () => {
      const t = tabOf('listino', 'prezzi');
      const tabs = segTabs('listino', [['prezzi', 'Prezzi e codici'], ['stagioni', 'Stagionalità'], ['extra', 'Extra e coperture'], ['franchigie', 'Franchigie, depositi e km'], ['km', 'Listino a percorrenza']], t);
      if (t === 'prezzi') return v0List().replace('<section style="margin-bottom:24px">', tabs + '<section style="margin-bottom:24px">');
      const h = head('Listino, extra e tariffe', 'Più listini per lo stesso veicolo: giornaliero, mensile, a percorrenza e promo; stagionalità ed extra venduti in prenotazione.') + tabs;
      if (t === 'stagioni') return h + `<div class="tbl-card"><div class="tbl-scroll"><table class="tbl ed"><thead><tr><th>Periodo</th><th>Dal</th><th>Al</th><th class="r">Variazione %</th><th></th></tr></thead><tbody>${X().stagioni.map((s) => `<tr><td><input class="in" data-xe="stagioni:${s.id}:nome" value="${esc(s.nome)}"></td><td><input class="in" type="date" data-xe="stagioni:${s.id}:dal" value="${s.dal}"></td><td><input class="in" type="date" data-xe="stagioni:${s.id}:al" value="${s.al}"></td><td class="r"><input class="in price-in num" type="number" step="1" data-xe="stagioni:${s.id}:perc" value="${s.perc}"></td><td class="r"><button class="btn btn-ghost btn-sm" data-act="xDel" data-c="stagioni" data-id="${s.id}">Rimuovi</button></td></tr>`).join('')}</tbody></table></div><div class="tbl-foot"><span>Valgono su breve e medio termine, in base alla data di inizio.</span><button class="btn btn-line btn-sm" data-act="xAdd" data-c="stagioni">${I.plus}Aggiungi periodo</button></div></div>`;
      if (t === 'extra') return h + `<h2 class="h2s">Extra e servizi</h2><div class="tbl-card"><div class="tbl-scroll"><table class="tbl ed"><thead><tr><th>Extra</th><th class="r">Prezzo €</th><th>Unità</th><th>Venduti</th><th>Attivo</th><th></th></tr></thead><tbody>${X().extra.map((e) => `<tr><td><input class="in" data-xe="extra:${e.id}:nome" value="${esc(e.nome)}"></td><td class="r"><input class="in price-in num" type="number" min="0" data-xe="extra:${e.id}:prezzo" value="${e.prezzo}"></td><td><select class="sel" data-xe="extra:${e.id}:unita">${opt([['giorno', 'al giorno'], ['noleggio', 'a noleggio'], ['mese', 'al mese']], e.unita)}</select></td><td class="num">${S().contratti.filter((c) => (c.extras || []).includes(e.id)).length}</td><td><label class="switch"><input type="checkbox" data-xe="extra:${e.id}:attivo" ${e.attivo ? 'checked' : ''}><i></i></label></td><td class="r"><button class="btn btn-ghost btn-sm" data-act="xDel" data-c="extra" data-id="${e.id}">Rimuovi</button></td></tr>`).join('')}</tbody></table></div><div class="tbl-foot"><span>Proposti in prenotazione (upselling) sul sito e in sede.</span><button class="btn btn-line btn-sm" data-act="xAdd" data-c="extra">${I.plus}Aggiungi extra</button></div></div>
        <h2 class="h2s">Coperture danni</h2><div class="tbl-card"><table class="tbl ed"><thead><tr><th>Copertura</th><th class="r">Prezzo €/giorno</th><th class="r">Franchigia residua</th></tr></thead><tbody>${X().coperture.map((c) => `<tr><td><input class="in" data-xe="coperture:${c.id}:nome" value="${esc(c.nome)}"></td><td class="r"><input class="in price-in num" type="number" min="0" data-xe="coperture:${c.id}:prezzo" value="${c.prezzo}"></td><td class="r">${Math.round(c.perc * 100)}%</td></tr>`).join('')}</tbody></table></div>`;
      if (t === 'franchigie') return h + `<div class="tbl-card"><div class="tbl-scroll"><table class="tbl ed"><thead><tr><th>Categoria</th><th class="r">Franchigia €</th><th class="r">Deposito cauzionale €</th><th class="r">Km extra €/km</th></tr></thead><tbody>${LF.categorie.map((c) => { const f = X().franchigie[c.id]; return `<tr><td><b>${esc(c.nome)}</b></td><td class="r"><input class="in price-in num" type="number" min="0" data-xs="franchigie.${c.id}.franchigia" value="${f.franchigia}"></td><td class="r"><input class="in price-in num" type="number" min="0" data-xs="franchigie.${c.id}.deposito" value="${f.deposito}"></td><td class="r"><input class="in price-in num" type="number" min="0" step="0.01" data-xs="franchigie.${c.id}.kmExtra" value="${f.kmExtra}"></td></tr>`; }).join('')}</tbody></table></div><div class="tbl-foot"><span>Il deposito si pre-autorizza sulla carta alla consegna e si sblocca o trattiene alla riconsegna.</span></div></div>`;
      return h + `<div class="tbl-card"><div class="tbl-scroll"><table class="tbl ed"><thead><tr><th>Categoria</th><th class="r">€/km</th><th class="r">Esempio 300 km</th><th class="r">Esempio 1.000 km</th></tr></thead><tbody>${LF.categorie.map((c) => { const p = X().kmListino[c.id]; return `<tr><td><b>${esc(c.nome)}</b></td><td class="r"><input class="in price-in num" type="number" min="0" step="0.01" data-xs="kmListino.${c.id}" value="${p}"></td><td class="r num">${eur(p * 300)}</td><td class="r num">${eur(p * 1000)}</td></tr>`; }).join('')}</tbody></table></div><div class="tbl-foot"><span>Listino a percorrenza: si paga solo per i chilometri fatti (car sharing, auto sostitutive, aziende).</span></div></div>`;
    };
    A.xAdd = (el) => {
      const c = el.dataset.c; const id = G.uid('x');
      if (c === 'stagioni') X().stagioni.push({ id, nome: 'Nuovo periodo', dal: T, al: addD(T, 14), perc: 10 });
      if (c === 'extra') X().extra.push({ id, nome: 'Nuovo extra', prezzo: 5, unita: 'giorno', attivo: true });
      refresh('Aggiunto');
    };
    A.xDel = (el) => { const c = el.dataset.c; X()[c] = X()[c].filter((x) => x.id !== el.dataset.id); refresh('Rimosso'); };

    /* ======================= RICHIESTE: preventivi ======================= */
    const v0Rich = V.richieste;
    V.richieste = () => {
      const t = tabOf('richieste', 'lead');
      const tabs = segTabs('richieste', [['lead', 'Richieste e lead'], ['prev', 'Preventivi', X().preventivi.length]], t);
      if (t === 'lead') return addActs(v0Rich(), `<button class="btn btn-line" data-act="newPrev">${I.doc}Nuovo preventivo</button>`).replace('<div class="kanban">', tabs + '<div class="kanban">');
      return head('Richieste e preventivi', 'Preventivi da inviare a privati e aziende: con un tocco diventano prenotazioni.', `<button class="btn btn-primary" data-act="newPrev">${I.plus}Nuovo preventivo</button>`) + tabs + list('preventivi', {
        tabs: [['tutti', 'Tutti', () => true], ['inviato', 'Inviati', (p) => p.stato === 'inviato'], ['accettato', 'Accettati', (p) => p.stato === 'accettato'], ['scaduto', 'Scaduti', (p) => pvStato(p) === 'scaduto']],
        ph: 'Cerca numero, cliente, modello…', rows: () => X().preventivi,
        text: (p) => `${p.num} ${p.nome} ${G.model(p.auto).marca} ${G.model(p.auto).modello}`,
        open: (p) => 'pv:' + p.id, sort: { i: 0, d: -1 },
        cols: [
          { l: 'Preventivo', main: true, h: (p) => t2(esc(p.num), `${esc(p.nome)} · ${fmtDL(p.data)}`), s: (p) => p.data },
          { l: 'Modello', h: (p) => { const a = G.model(p.auto); return `<div class="cell-v"><img src="${G.img(a)}" alt=""><div><b>${esc(a.marca)} ${esc(a.modello)}</b><small>${G.FORMULE[p.tipo]} · ${p.len} ${p.tipo === 'breve' ? 'giorni' : 'mesi'}</small></div></div>`; } },
          { l: 'Importo', r: true, h: (p) => `<b class="num">${eur(p.unit)}${G.UNITA[p.tipo]}</b>`, s: (p) => p.unit },
          { l: 'Valido fino al', hm: true, h: (p) => fmtDL(p.scade), s: (p) => p.scade },
          { l: 'Stato', st: true, h: (p) => pill('pr', pvStato(p)) },
        ],
      });
    };
    const pvStato = (p) => (p.stato === 'inviato' && p.scade < T ? 'scaduto' : p.stato);
    A.newPrev = (el) => {
      const r = el.dataset.lead ? S().richieste.find((x) => x.id === el.dataset.lead) : null;
      const models = LF.auto.filter((a) => !a.arrivo);
      openModal('Nuovo preventivo', `<div class="grid2">
        <label class="fld full"><span>Cliente o azienda</span><input class="in" name="nome" value="${esc(r ? r.azienda || r.nome : '')}" placeholder="Nome e cognome o ragione sociale"></label>
        <label class="fld full"><span>Modello</span><select class="sel" name="auto">${opt(models.map((a) => [a.id, `${a.marca} ${a.modello} · ${a.versione}`]), r && r.auto)}</select></label>
        <label class="fld"><span>Formula</span><select class="sel" name="tipo">${opt(Object.entries(G.FORMULE).map(([k, l]) => [k, l + ' termine']), r ? r.tipo : 'breve')}</select></label>
        <label class="fld"><span>Durata (giorni o mesi)</span><input class="in num" type="number" name="len" min="1" value="${r && r.tipo === 'lungo' ? 36 : r && r.tipo === 'medio' ? 6 : 5}"></label>
        <label class="fld"><span>Dal</span><input class="in" type="date" name="start" value="${addD(T, 7)}" min="${T}"></label>
        <label class="fld"><span>Valido fino al</span><input class="in" type="date" name="scade" value="${addD(T, 10)}"></label>
        <label class="fld full"><span>Copertura</span><select class="sel" name="cop">${opt(X().coperture.map((c) => [c.id, c.nome]), 'ridotta')}</select></label>
      </div><div class="xchk">${X().extra.filter((e) => e.attivo).map((e) => `<label class="chk"><input type="checkbox" name="px_${e.id}" value="1"> ${esc(e.nome)} <span class="muted small">+${eur(e.prezzo)}/${e.unita}</span></label>`).join('')}</div><div class="note info" id="pvr"></div>`, (fd, f) => {
        if (!fd.nome.trim()) return fail(f, 'Inserisci il nome del cliente.');
        const p = pvCalc(fd); X().preventivi.unshift({ id: G.uid('pv'), num: `PV-${T.slice(0, 4)}-${String(Math.floor(Math.random() * 9000) + 1000)}`, lead: r ? r.id : '', cli: '', nome: fd.nome.trim(), auto: fd.auto, tipo: fd.tipo, len: +fd.len, extras: p.ex.map((e) => e.id), cop: fd.cop, unit: p.unit, tot: p.tot, data: T, scade: fd.scade, start: fd.start, stato: 'inviato', tel: r ? r.tel : '', email: r ? r.email : '' });
        if (r && ['nuova', 'contattato'].includes(r.stato)) r.stato = 'preventivo';
        UI.px = UI.px || {}; UI.px.richieste = 'prev'; G.log(`ha creato un preventivo per ${fd.nome.trim()}`); refresh('Preventivo creato'); OPEN.pv(X().preventivi[0].id);
      }, { ok: 'Crea preventivo', kick: 'Preventivi', bind: (f) => { const u = () => { const p = pvCalc(Object.fromEntries(new FormData(f))); $('#pvr', f).innerHTML = `<b>${eur(p.unit)}${G.UNITA[f.tipo.value]}</b> · totale ${eur(p.tot)}${p.st ? ` · stagione “${esc(p.st.nome)}”` : ''}`; }; f.addEventListener('change', u); f.addEventListener('input', u); u(); } });
    };
    const pvCalc = (fd) => { const a = G.model(fd.auto); const ex = X().extra.filter((e) => fd['px_' + e.id]); const r = calcolo(fd.tipo, +fd.len || 1, fd.start || T, null, G.prezzo(a, fd.tipo), ex, copById(fd.cop)); return { ...r, ex }; };
    OPEN.pv = (id) => {
      const p = X().preventivi.find((x) => x.id === id); if (!p) return; setCur('pv', id); const a = G.model(p.auto);
      openDrawer(drH('Preventivo', esc(p.num), `<div style="margin-top:8px">${pill('pr', pvStato(p))}</div>`) + `<div class="dr-b">
        <div class="hero-car"><img src="assets/img/car/${a.img}.webp" alt=""></div>
        <div class="sec"><h3>Proposta</h3><dl class="kv"><dt>Cliente</dt><dd>${esc(p.nome)}</dd><dt>Veicolo</dt><dd>${esc(a.marca)} ${esc(a.modello)} ${esc(a.versione)}</dd><dt>Formula</dt><dd>${G.FORMULE[p.tipo]} termine · ${p.len} ${p.tipo === 'breve' ? 'giorni' : 'mesi'} dal ${fmtDL(p.start)}</dd><dt>Copertura</dt><dd>${esc(copById(p.cop).nome)}</dd><dt>Extra</dt><dd>${esc(p.extras.map((e) => (extraById(e) || {}).nome).join(', ') || 'nessuno')}</dd><dt>Prezzo</dt><dd><b>${eur(p.unit)}${G.UNITA[p.tipo]}</b> · totale ${eur(p.tot)} IVA inclusa</dd><dt>Valido fino al</dt><dd>${fmtDL(p.scade)}</dd></dl></div>
        ${p.tel || p.email ? `<div class="sec"><h3>Invia</h3>${contactBtns(p.tel, p.email)}</div>` : ''}
      </div><div class="dr-f">${p.stato !== 'accettato' ? `<button class="btn btn-primary" data-act="pvAccetta" data-id="${p.id}">${I.check}Accettato: crea prenotazione</button>` : ''}<button class="btn btn-line" data-act="pvStampa" data-id="${p.id}">${I.print}Stampa / PDF</button>${p.tel ? `<a class="btn btn-line" target="_blank" rel="noopener" href="${waHref(p.tel)}?text=${encodeURIComponent(`Buongiorno ${p.nome}, ecco il preventivo TAM Rent ${p.num}: ${a.marca} ${a.modello}, ${G.FORMULE[p.tipo]} termine, ${eur(p.unit)}${G.UNITA[p.tipo]} (totale ${eur(p.tot)}), valido fino al ${fmtDL(p.scade)}.`)}">${I.wa}WhatsApp</a>` : ''}</div>`);
    };
    A.pvStampa = (el) => { const p = X().preventivi.find((x) => x.id === el.dataset.id); const a = G.model(p.auto); stampa(`Preventivo ${p.num}`, `<h1>Preventivo ${esc(p.num)}</h1><p class="muted">${esc(X().azienda.rs)} · ${fmtDL(p.data)} · valido fino al ${fmtDL(p.scade)}</p><table><tr><th>Cliente</th><td>${esc(p.nome)}</td></tr><tr><th>Veicolo</th><td>${esc(a.marca)} ${esc(a.modello)} ${esc(a.versione)}</td></tr><tr><th>Formula</th><td>${G.FORMULE[p.tipo]} termine · ${p.len} ${p.tipo === 'breve' ? 'giorni' : 'mesi'} dal ${fmtDL(p.start)}</td></tr><tr><th>Copertura</th><td>${esc(copById(p.cop).nome)}</td></tr><tr><th>Extra</th><td>${esc(p.extras.map((e) => (extraById(e) || {}).nome).join(', ') || 'nessuno')}</td></tr><tr><th>Prezzo</th><td><b>${eur(p.unit)}${G.UNITA[p.tipo]}</b> · totale ${eur(p.tot)} IVA inclusa</td></tr></table><p>Consegna a domicilio in tutta Italia. Per privati e aziende.</p>`); };
    A.pvAccetta = (el) => { const p = X().preventivi.find((x) => x.id === el.dataset.id); p.stato = 'accettato'; const r = S().richieste.find((x) => x.id === p.lead); if (r) r.stato = 'vinta'; G.save(); const [nome, ...cog] = p.nome.split(' '); const ex = S().clienti.find((k) => (p.tel && k.tel === p.tel) || G.cliNome(k) === p.nome); nuovaPren({ ...(ex ? { cli: ex.id } : { newCli: true, nome, cognome: cog.join(' '), tel: p.tel || '', email: p.email || '' }), auto: p.auto, tipo: p.tipo, start: p.start > T ? p.start : T, extras: p.extras, cop: p.cop, canale: 'Telefono' }); };

    /* ======================= TELEMATICA E CHIAVI ======================= */
    V.telematica = () => {
      const vs = veicoli().filter((v) => !v.arrivo);
      const g = (v) => X().gps[v.id];
      const kb = contratti().filter((c) => c.keybox && ['confermata', 'attivo'].includes(c.stato));
      return head('Telematica e chiavi', 'Posizione GPS, blocco motore e portiere da remoto, consegna senza personale con codice per la cassetta chiavi.') + `
        <div class="kpis k4"><div class="kpi"><small>Veicoli con GPS</small><b>${vs.filter(g).length}</b><span>su ${vs.length}</span></div><div class="kpi"><small>In movimento ora</small><b>${vs.filter((v) => g(v) && g(v).mov).length}</b><span>segnale negli ultimi 15 min</span></div><div class="kpi"><small>Motore bloccato</small><b style="color:${vs.some((v) => g(v) && g(v).blocco) ? 'var(--bad)' : 'inherit'}">${vs.filter((v) => g(v) && g(v).blocco).length}</b><span>da remoto</span></div><div class="kpi"><small>Consegne con keybox</small><b>${kb.length}</b><span>senza personale</span></div></div>
        <div class="note info" style="margin-bottom:14px">Demo: posizioni e comandi sono simulati. Con un box telematico (es. collegato via API) qui arrivano posizione, km e carburante reali.</div>` + list('telematica', {
        tabs: [['tutti', 'Con GPS', (v) => !!g(v)], ['mov', 'In movimento', (v) => g(v) && g(v).mov], ['blocco', 'Bloccati', (v) => g(v) && g(v).blocco], ['senza', 'Senza GPS', (v) => !g(v)]],
        ph: 'Cerca modello o targa…', rows: () => vs,
        text: (v) => `${G.vehNome(v)} ${v.targa}`, open: (v) => 'v:' + v.id,
        cols: [
          { l: 'Veicolo', main: true, h: (v) => vehCell(v), c: (v) => `${G.vehNome(v)} ${v.targa}` },
          { l: 'Stato', h: (v) => pill('v', G.vehStato(v)) },
          { l: 'Posizione', h: (v) => (g(v) ? `<a class="lnk" href="https://www.openstreetmap.org/?mlat=${g(v).lat}&mlon=${g(v).lng}#map=14/${g(v).lat}/${g(v).lng}" target="_blank" rel="noopener">${g(v).lat.toFixed(3)}, ${g(v).lng.toFixed(3)}</a>` : '—'), c: (v) => (g(v) ? `${g(v).lat},${g(v).lng}` : '') },
          { l: 'Ultimo segnale', hm: true, h: (v) => (g(v) ? `${g(v).mov ? '<span class="pill good">In movimento</span> ' : ''}${new Date(g(v).agg).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : '—') },
          { l: 'Carburante', r: true, hm: true, h: (v) => (g(v) ? `${g(v).carb}%` : '—'), s: (v) => (g(v) ? g(v).carb : -1) },
          { l: 'Comandi', act: true, r: true, h: (v) => (g(v) ? `<span class="nowrap"><button class="btn ${g(v).blocco ? 'btn-danger' : 'btn-line'} btn-sm" data-act="gpsBlocco" data-id="${v.id}">${icon16(I.lock)}${g(v).blocco ? 'Sblocca motore' : 'Blocca motore'}</button> <button class="btn btn-ghost btn-sm" data-act="gpsPorte" data-id="${v.id}">${g(v).porte === 'chiuse' ? 'Apri portiere' : 'Chiudi portiere'}</button></span>` : `<button class="btn btn-ghost btn-sm" data-act="gpsInstalla" data-id="${v.id}">Installa box</button>`), c: () => '' },
        ],
      });
    };
    A.gpsBlocco = (el) => { const v = G.veh(el.dataset.id); const g = X().gps[v.id]; const fare = () => { g.blocco = !g.blocco; G.log(`ha ${g.blocco ? 'bloccato' : 'sbloccato'} il motore di ${G.vehNome(v)} ${v.targa}`); refresh(g.blocco ? 'Motore bloccato: si ferma alla prossima sosta' : 'Motore sbloccato'); }; if (!g.blocco) G.confirm('Bloccare il motore da remoto?', `${esc(G.vehNome(v))} ${esc(v.targa)}. Il blocco agisce al prossimo spegnimento, mai in marcia. Usalo per furti, appropriazioni o mancata riconsegna.`, 'Blocca motore', fare); else fare(); };
    A.gpsPorte = (el) => { const v = G.veh(el.dataset.id); const g = X().gps[v.id]; g.porte = g.porte === 'chiuse' ? 'aperte' : 'chiuse'; G.log(`ha ${g.porte === 'aperte' ? 'aperto' : 'chiuso'} le portiere di ${v.targa} da remoto`); refresh(`Portiere ${g.porte}`); };
    A.gpsInstalla = (el) => { const v = G.veh(el.dataset.id); const p = { roma: [41.9, 12.49], caserta: [41.073, 14.333], benevento: [41.13, 14.78] }[v.sede] || [41.9, 12.49]; X().gps[v.id] = { lat: p[0], lng: p[1], agg: new Date().toISOString(), blocco: false, porte: 'chiuse', carb: 80, mov: false }; refresh('Box telematico registrato'); };
    A.keybox = (el) => { const c = G.contr(el.dataset.id); const k = G.cli(c.cli); const v = G.veh(c.veh); c.keybox = { code: String(Math.floor(100000 + Math.random() * 900000)), box: `Cassetta chiavi ${G.sedeNome(v.sede)}`, creato: T }; G.log(`ha generato il codice keybox per ${c.num}`); refresh('Codice keybox generato'); const msg = `Ciao ${k.nome}, il tuo ${G.vehNome(v)} (${v.targa}) ti aspetta. Ritira le chiavi dalla ${c.keybox.box} con il codice ${c.keybox.code}, valido dal ${fmtDL(c.start)} alle ${c.ora}. Buon viaggio da TAM Rent!`; window.open(`${waHref(k.tel)}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener'); };

    /* ======================= VENDITA USATO E SECOND LIFE ======================= */
    const candidati = () => veicoli().filter((v) => !v.arrivo && !vendDi(v.id) && (diff(v.imm, T) > 365 * 3 || v.km > 80000));
    V.vendita = () => {
      const es = X().vendita.filter((e) => G.inSede((G.veh(e.veh) || {}).sede));
      const att = es.filter((e) => e.stato !== 'venduto'); const vend = es.filter((e) => e.stato === 'venduto' && e.venduto && e.venduto.data.slice(0, 4) === T.slice(0, 4));
      const sl = es.filter((e) => e.stato === 'second life');
      const cols = [['valutare', 'Da valutare'], ['ricondizionamento', 'Ricondizionamento'], ['in vendita', 'In vendita'], ['trattativa', 'Trattativa'], ['second life', 'Second Life'], ['venduto', 'Venduti']];
      const cand = candidati();
      const card = (e) => { const v = G.veh(e.veh); const a = G.model(v.auto); return `<button class="kcard" data-open="vd:${e.id}"><div class="cell-v"><img src="${G.img(a)}" alt=""><div><b>${esc(a.marca)} ${esc(a.modello)}</b><small>${esc(v.targa)} · ${num(v.km)} km · ${Math.round(diff(v.imm, T) / 36.5) / 10} anni</small></div></div><div class="ft"><span class="tag">${e.stato === 'second life' ? (e.sl.formula === 'riscatto' ? 'Noleggio con riscatto' : e.sl.formula === 'sostitutiva' ? 'Auto sostitutiva' : 'Noleggio usato') : esc(CANALE_V[e.canale] || '')}</span><b class="num" style="display:inline">${eur(e.stato === 'venduto' && e.venduto ? e.venduto.prezzo : e.prezzo)}</b></div></button>`; };
      return head('Vendita usato e Second Life', 'Quando un’auto esce dal noleggio: rivenderla (a privati, commercianti o all’asta) oppure darle una seconda vita come noleggio usato, con riscatto o come auto sostitutiva.', `<button class="btn btn-primary" data-act="valuta">${I.plus}Valuta un veicolo</button>`) + `
        <div class="kpis k4">
          <div class="kpi"><small>In uscita dalla flotta</small><b>${att.filter((e) => e.stato !== 'second life').length}</b><span>valore stimato ${eur(att.filter((e) => e.stato !== 'second life').reduce((s, e) => s + e.valore, 0))}</span></div>
          <div class="kpi"><small>Second Life attivi</small><b>${sl.length}</b><span>noleggio usato, riscatto, sostitutive</span></div>
          <div class="kpi"><small>Venduti quest’anno</small><b>${vend.length}</b><span>incasso ${eur(vend.reduce((s, e) => s + e.venduto.prezzo, 0))}</span></div>
          <div class="kpi"><small>Plusvalenza sulle stime</small><b>${eur(vend.reduce((s, e) => s + e.venduto.prezzo - e.valore - (e.ricond || 0), 0))}</b><span>prezzo − stima − ricondizionamento</span></div>
        </div>
        ${cand.length ? `<section class="card" style="margin-bottom:16px"><div class="card-h"><h2>Candidati all’uscita · ${cand.length}</h2><span class="muted small">oltre 3 anni o 80.000 km</span></div><div class="card-b"><div class="list">${cand.slice(0, 8).map((v) => `<div class="li"><button style="flex:1;text-align:left;min-width:0" data-open="v:${v.id}">${vehCell(v, `${esc(v.targa)} · ${num(v.km)} km · immatricolata ${fmtD(v.imm, { month: 'short', year: 'numeric' })}`)}</button><span class="li-r"><b>${eur(valoreResiduo(v))}</b>stima</span><button class="btn btn-line btn-sm" data-act="valuta" data-id="${v.id}">Valuta</button></div>`).join('')}</div></div></section>` : ''}
        <div class="kanban k6">${cols.map(([k, l]) => { const xs = es.filter((e) => e.stato === k); return `<section class="kcol"><h3>${l}<i>${xs.length}</i></h3>${xs.map(card).join('') || '<div class="empty" style="padding:12px 0">Vuoto</div>'}</section>`; }).join('')}</div>
        <section class="card" style="margin-top:16px"><div class="card-h"><h2>Cos’è Second Life</h2></div><div class="card-b"><p class="muted">Le auto con qualche anno restano in flotta a un canone più basso invece di essere svendute: <b style="color:var(--ink)">noleggio usato</b> per privati e neopatentati, <b style="color:var(--ink)">noleggio con riscatto</b> (a fine contratto il cliente può comprarla al prezzo fissato), <b style="color:var(--ink)">auto sostitutiva</b> per officine e assicurazioni. In prenotazione lo sconto si applica da solo quando scegli un veicolo Second Life.</p></div></section>`;
    };
    const CANALE_V = { privato: 'Vendita a privato', commerciante: 'Commerciante', asta: 'Asta online', permuta: 'Permuta', 'second-life': 'Second Life' };
    FAB.vendita = 'valuta'; FAB_L.valuta = 'Valuta un veicolo';
    A.valuta = (el) => {
      const pre = el.dataset && el.dataset.id; const vs = veicoli().filter((v) => !v.arrivo && !vendDi(v.id)).sort((a, b) => b.km - a.km);
      openModal('Valuta per vendita o Second Life', `<label class="fld"><span>Veicolo</span><select class="sel" name="veh">${opt(vs.map((v) => [v.id, `${G.vehNome(v)} · ${v.targa} · ${num(v.km)} km`]), pre)}</select></label><div class="note info" id="vst"></div><label class="fld"><span>Prima idea</span><select class="sel" name="canale">${opt(Object.entries(CANALE_V))}</select></label>`, (fd) => {
        const v = G.veh(fd.veh); const val = valoreResiduo(v);
        const e = { id: G.uid('vd'), veh: v.id, stato: 'valutare', creata: T, valore: val, prezzo: Math.round(val * 1.12 / 100) * 100, ricond: 0, canale: fd.canale, annuncio: false, acquirente: '', note: '', sl: null };
        X().vendita.unshift(e); G.log(`ha messo in valutazione ${G.vehNome(v)} ${v.targa}`); refresh('Veicolo in valutazione'); OPEN.vd(e.id);
      }, { ok: 'Avvia valutazione', bind: (f) => { const u = () => { const v = G.veh(f.veh.value); if (!v) return; $('#vst', f).innerHTML = `Valore residuo stimato <b>${eur(valoreResiduo(v))}</b> (valore a nuovo ${eur(v.valoreAcq)}, ${Math.round(diff(v.imm, T) / 36.5) / 10} anni, ${num(v.km)} km).${G.contrInCorso(v.id) ? '<br>È a noleggio ora: uscirà dalla flotta alla riconsegna.' : ''}`; }; f.veh.addEventListener('change', u); u(); } });
    };
    OPEN.vd = (id) => {
      const e = X().vendita.find((x) => x.id === id); if (!e) return; setCur('vd', id);
      const v = G.veh(e.veh); const a = G.model(v.auto); const sl = e.sl || { formula: 'usato', sconto: 30 };
      const costi = X().costi.filter((c) => c.veh === v.id).reduce((s, c) => s + c.imp, 0) + S().interventi.filter((i) => i.veh === v.id).reduce((s, i) => s + i.costo, 0);
      const annuncio = `${a.marca} ${a.modello} ${a.versione} · ${v.imm.slice(0, 4)} · ${num(v.km)} km · ${a.alim} · ${a.cambio} · ${a.cv} CV · colore ${v.colore || ''}. Ex flotta TAM Rent, tagliandi certificati in officina autorizzata, unico proprietario. Prezzo ${eur(e.prezzo)}. Possibile anche il noleggio con riscatto per privati.`;
      openDrawer(drH('Vendita e Second Life', `${esc(a.marca)} ${esc(a.modello)}`, `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${targa(v)} ${pill('vd', e.stato)}</div>`) + `<div class="dr-b">
        <div class="hero-car"><img src="assets/img/car/${a.img}.webp" alt=""></div>
        <div class="sec"><h3>Fase</h3><div class="seg">${Object.entries(P.vd).filter(([k]) => k !== 'venduto').map(([k, [, l]]) => `<button data-act="vdStato" data-id="${e.id}" data-s="${k}" class="${e.stato === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <form class="sec" data-vdform="${e.id}"><h3>Valutazione</h3><div class="grid2">
          <label class="fld"><span>Valore residuo stimato €</span><input class="in num" type="number" name="valore" value="${e.valore}"></label>
          <label class="fld"><span>Costi di ricondizionamento €</span><input class="in num" type="number" name="ricond" value="${e.ricond}"></label>
          <label class="fld"><span>Prezzo richiesto €</span><input class="in num" type="number" name="prezzo" value="${e.prezzo}"></label>
          <label class="fld"><span>Canale</span><select class="sel" name="canale">${opt(Object.entries(CANALE_V), e.canale)}</select></label>
          <label class="fld full"><span>Note</span><textarea class="in" name="note" placeholder="Es. cambiare pneumatici, piccolo ritocco paraurti">${esc(e.note)}</textarea></label>
        </div><button class="btn btn-line btn-sm" style="margin-top:10px" type="submit">Salva</button></form>
        <div class="sec"><h3>Conti del veicolo</h3><dl class="kv"><dt>Valore a nuovo</dt><dd>${eur(v.valoreAcq)}</dd><dt>Età e km</dt><dd>${Math.round(diff(v.imm, T) / 36.5) / 10} anni · ${num(v.km)} km</dd><dt>Costi sostenuti</dt><dd>${eur(costi)}</dd><dt>Margine atteso</dt><dd><b>${eur(e.prezzo - e.valore - e.ricond)}</b> sul valore stimato</dd></dl></div>
        ${e.stato === 'second life' ? `<div class="sec"><h3>Second Life</h3><div class="grid2"><label class="fld"><span>Formula</span><select class="sel" data-vdsl="${e.id}:formula">${opt([['usato', 'Noleggio usato (canone ridotto)'], ['riscatto', 'Noleggio con riscatto'], ['sostitutiva', 'Auto sostitutiva / di cortesia']], sl.formula)}</select></label><label class="fld"><span>Sconto sul listino %</span><input class="in num" type="number" min="0" max="70" data-vdsl="${e.id}:sconto" value="${sl.sconto}"></label></div>${sl.formula === 'riscatto' ? `<p class="muted small" style="margin-top:8px">Riscatto a fine contratto: ${eur(Math.round(e.prezzo * 0.75 / 100) * 100)} dopo 24 mesi (valore indicativo).</p>` : ''}<p class="muted small" style="margin-top:8px">Resta prenotabile: canone ${eur(Math.round(G.prezzo(a, 'medio') * (1 - sl.sconto / 100)))}/mese sul medio termine.</p></div>` : ''}
        ${['in vendita', 'trattativa'].includes(e.stato) ? `<div class="sec"><h3>Annuncio</h3><div class="chk" style="justify-content:space-between"><span>Pubblicato sui portali</span><label class="switch"><input type="checkbox" data-vdann="${e.id}" ${e.annuncio ? 'checked' : ''}><i></i></label></div><p class="small" style="margin-top:8px;background:var(--bg);padding:10px;border-radius:8px">${esc(annuncio)}</p><button class="btn btn-ghost btn-sm" data-act="copia" data-t="${esc(annuncio)}">Copia testo annuncio</button></div>` : ''}
        ${e.stato === 'venduto' && e.venduto ? `<div class="sec"><h3>Vendita</h3><dl class="kv"><dt>Data</dt><dd>${fmtDL(e.venduto.data)}</dd><dt>Prezzo</dt><dd>${eur(e.venduto.prezzo)}</dd><dt>Acquirente</dt><dd>${e.acquirente ? `<button data-open="k:${e.acquirente}" class="lnk">${esc(G.cliNome(G.cli(e.acquirente)))}</button>` : '—'}</dd></dl></div>` : ''}
        <div class="sec"><button class="li" data-open="v:${v.id}"><span class="li-m"><span class="li-t">Apri la scheda del veicolo</span><span class="li-s">storico noleggi, officina, danni, documenti</span></span></button></div>
      </div><div class="dr-f">${e.stato !== 'venduto' ? `<button class="btn btn-primary" data-act="vdVendi" data-id="${e.id}">${I.euro}Registra vendita</button><button class="btn btn-line" data-act="vdStato" data-id="${e.id}" data-s="second life">${I.recycle}Second Life</button><button class="btn btn-line" data-act="vdRientra" data-id="${e.id}">Rimetti in flotta</button>` : ''}</div>`);
    };
    A.vdStato = (el) => { const e = X().vendita.find((x) => x.id === el.dataset.id); e.stato = el.dataset.s; if (e.stato === 'second life') { e.sl = e.sl || { formula: 'usato', sconto: 30 }; e.canale = 'second-life'; } if (['in vendita', 'trattativa'].includes(e.stato) && e.annuncio == null) e.annuncio = false; G.log(`ha spostato ${G.vehNome(G.veh(e.veh))} ${G.veh(e.veh).targa} in “${P.vd[e.stato][1]}”`); refresh(`${P.vd[e.stato][1]}`); };
    UNDOABLE.add('vdStato');
    A.vdRientra = (el) => { const e = X().vendita.find((x) => x.id === el.dataset.id); X().vendita = X().vendita.filter((x) => x !== e); closeDrawer(); refresh('Veicolo di nuovo in flotta per il noleggio'); };
    A.vdVendi = (el) => {
      const e = X().vendita.find((x) => x.id === el.dataset.id); const v = G.veh(e.veh);
      if (G.contrInCorso(v.id) || S().contratti.some((c) => c.veh === v.id && ['confermata', 'richiesta'].includes(c.stato))) return G.toast('Il veicolo ha noleggi aperti: spostali prima di venderlo');
      openModal('Registra vendita', `<div class="grid2"><label class="fld full"><span>Acquirente (privato o azienda)</span><select class="sel" name="cli"><option value="">Scegli…</option>${opt(cliOpts())}</select></label><label class="fld"><span>Prezzo di vendita € (IVA inclusa)</span><input class="in num" type="number" name="prezzo" value="${e.prezzo}" min="0"></label><label class="fld"><span>Data</span><input class="in" type="date" name="data" value="${T}"></label></div><label class="chk"><input type="checkbox" name="pra" value="1"> Passaggio di proprietà avviato (atto di vendita, PRA)</label><label class="chk"><input type="checkbox" name="fatt" value="1" checked> Emetti la fattura di vendita</label><p class="muted small">L’acquirente non c’è ancora? Crealo da Clienti → Nuovo cliente.</p>`, (fd, f) => {
        if (!fd.cli) return fail(f, 'Scegli l’acquirente.'); const prezzo = +fd.prezzo; if (!(prezzo > 0)) return fail(f, 'Inserisci il prezzo.');
        e.stato = 'venduto'; e.acquirente = fd.cli; e.venduto = { data: fd.data, prezzo, pra: !!fd.pra }; v.venduto = e.venduto;
        if (fd.fatt) { const anno = fd.data.slice(0, 4); const n = X().fatt.prossimo[anno] || 1; X().fatt.prossimo[anno] = n + 1; X().fatture.unshift({ id: G.uid('f'), num: `${anno}/${String(n).padStart(4, '0')}`, data: fd.data, cli: fd.cli, contr: '', pag: '', imp: prezzo, tipo: 'TD01', desc: `Vendita veicolo usato ${G.vehNome(v)} targa ${v.targa} telaio ${v.telaio || ''}`, sdi: 'da inviare', prog: X().fatt.progressivo++ }); }
        G.log(`ha venduto ${G.vehNome(v)} ${v.targa} a ${G.cliNome(G.cli(fd.cli))} per ${eur(prezzo)}`); refresh('Vendita registrata, veicolo uscito dalla flotta');
      }, { ok: 'Registra vendita' });
    };

    /* ======================= CANALI, BOOKING ENGINE, PARTNER, API ======================= */
    V.canali = () => {
      const t = tabOf('canali', 'be'); const be = X().be;
      const tabs = segTabs('canali', [['be', 'Booking engine'], ['disp', 'Stop sale / free sale', X().stop.length], ['broker', 'Broker e OTA'], ['partner', 'Partner'], ['api', 'API e webhook']], t);
      const h = head('Canali, booking e partner', 'Prenotazioni dal sito, dall’app, dai broker e dai partner in un unico calendario, senza overbooking.') + tabs;
      const nC = (nome) => S().contratti.filter((c) => c.canale === nome && c.stato !== 'annullato');
      if (t === 'be') return h + `<div class="dash"><div><section class="card"><div class="card-h"><h2>Motore di prenotazione</h2>${sw('be.online', be.online, 'Prenotazioni online attive')}</div><div class="card-b" style="display:grid;gap:12px">
          <p class="muted">Sul sito i clienti vedono solo le auto davvero libere nelle date scelte, con prezzi, extra e coperture di questo gestionale.</p>
          <div class="fld"><span>Lingue del sito e dei documenti</span><div class="xchk">${Object.entries(LINGUE).map(([k, l]) => `<label class="chk"><input type="checkbox" data-lang="${k}" ${be.lingue.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>
          <div class="fld"><span>Modi di completare la prenotazione</span><div class="xchk"><label class="chk"><input type="checkbox" data-xs="be.ospite" ${be.ospite ? 'checked' : ''}> Ospite (senza account)</label><label class="chk"><input type="checkbox" data-xs="be.registrazione" ${be.registrazione ? 'checked' : ''}> Registrazione</label><label class="chk"><input type="checkbox" data-xs="be.rapido" ${be.rapido ? 'checked' : ''}> Accesso rapido per chi è già cliente</label></div></div>
          <div class="grid3"><label class="fld"><span>Consegne dalle</span><input class="in" type="time" data-xs="be.dalle" value="${be.dalle}"></label><label class="fld"><span>alle</span><input class="in" type="time" data-xs="be.alle" value="${be.alle}"></label><label class="fld"><span>Fuori orario €</span><input class="in num" type="number" data-xs="be.fuoriOrario" value="${be.fuoriOrario}"></label><label class="fld"><span>Preavviso minimo (ore)</span><input class="in num" type="number" data-xs="be.anticipoOre" value="${be.anticipoOre}"></label><label class="fld"><span>Durata minima (giorni)</span><input class="in num" type="number" data-xs="be.minGiorni" value="${be.minGiorni}"></label></div>
          <div class="xchk"><label class="chk"><input type="checkbox" data-xs="be.upgrade" ${be.upgrade ? 'checked' : ''}> Proponi l’upgrade alla categoria superiore</label><label class="chk"><input type="checkbox" data-xs="be.upsell" ${be.upsell ? 'checked' : ''}> Proponi extra e coperture prima del pagamento</label><label class="chk"><input type="checkbox" data-xs="be.deposito" ${be.deposito ? 'checked' : ''}> Pre-autorizza il deposito online</label></div>
        </div></section></div><div>
        <section class="card"><div class="card-h"><h2>Pubblica sul tuo sito</h2></div><div class="card-b" style="display:grid;gap:10px"><p class="muted">Il motore è già attivo su <a class="lnk" href="prenota.html" target="_blank" rel="noopener">prenota.html</a>. Per un sito esterno basta incollare:</p><pre class="xml">&lt;div id="tamrent-booking"&gt;&lt;/div&gt;
&lt;script src="https://booking.tamrent.it/widget.js" data-key="${esc(X().api.keys[0] ? X().api.keys[0].key.slice(0, 18) + '…' : 'CHIAVE')}" data-lang="it"&gt;&lt;/script&gt;</pre><p class="muted small">Indirizzo del widget di esempio: va pubblicato con il gestionale vero.</p></div></section>
        <section class="card"><div class="card-h"><h2>App clienti</h2></div><div class="card-b"><p class="muted">App iOS e Android con prenotazione, check-in online, contratto, pagamenti e assistenza: usa questo stesso motore e le stesse API.</p></div></section>
        </div></div>`;
      if (t === 'disp') return addActs(h, `<button class="btn btn-dark" data-act="newStop">${I.plus}Nuovo blocco</button>`) + `<div class="tbl-card"><div class="tbl-scroll"><table class="tbl"><thead><tr><th>Categoria</th><th>Dal</th><th>Al</th><th>Tipo</th><th>Nota</th><th></th></tr></thead><tbody>${X().stop.map((s) => `<tr><td><b>${esc(G.catNome(s.cat))}</b></td><td>${fmtDL(s.dal)}</td><td>${fmtDL(s.al)}</td><td>${s.tipo === 'stop' ? '<span class="pill bad">Stop sale</span>' : '<span class="pill good">Free sale</span>'}</td><td>${esc(s.nota || '')}</td><td class="r"><button class="btn btn-ghost btn-sm" data-act="xDel" data-c="stop" data-id="${s.id}">Rimuovi</button></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty">Nessun blocco: si vende in base alla disponibilità reale.</div></td></tr>'}</tbody></table></div><div class="tbl-foot"><span><b>Stop sale</b>: la categoria non si prenota online in quelle date. <b>Free sale</b>: si accettano prenotazioni anche oltre le unità libere (poi le assegni dal planning).</span></div></div>`;
      if (t === 'broker') return h + `<div class="tbl-card"><div class="tbl-scroll"><table class="tbl"><thead><tr><th>Canale</th><th>Tipo</th><th class="r">Commissione %</th><th class="r">Prenotazioni</th><th>Attivo</th></tr></thead><tbody>${X().canali.map((c) => `<tr><td><b>${esc(c.nome)}</b></td><td>${esc(c.tipo)}</td><td class="r">${c.tipo === 'Diretto' ? '—' : `<input class="in price-in num" type="number" min="0" max="40" data-xe="canali:${c.id}:comm" value="${c.comm}">`}</td><td class="r num">${nC(c.tipo === 'Diretto' ? (c.id === 'ch2' ? 'App' : 'Sito') : c.nome).length}</td><td><label class="switch"><input type="checkbox" data-xe="canali:${c.id}:attivo" ${c.attivo ? 'checked' : ''}><i></i></label></td></tr>`).join('')}</tbody></table></div><div class="tbl-foot"><span>Collegare un broker richiede il contratto con il broker e le sue credenziali API. Le prenotazioni arrivano in Prenotazioni e contratti con il nome del canale.</span></div></div>`;
      if (t === 'partner') return addActs(h, `<button class="btn btn-dark" data-act="newPartner">${I.plus}Nuovo partner</button>`) + `<div class="tbl-card"><div class="tbl-scroll"><table class="tbl"><thead><tr><th>Partner</th><th>Codice</th><th class="r">Commissione</th><th class="r">Prenotazioni</th><th class="r">Fatturato</th><th class="r">Commissioni maturate</th><th></th></tr></thead><tbody>${X().partner.map((p) => { const cs = S().contratti.filter((c) => c.partner === p.id && c.stato !== 'annullato'); const fat = cs.reduce((s, c) => s + c.tot, 0); const link = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}prenota.html?partner=${p.codice}`; return `<tr><td>${t2(esc(p.nome), esc(p.tipo))}</td><td><span class="mono">${esc(p.codice)}</span></td><td class="r"><input class="in price-in num" type="number" min="0" max="40" data-xe="partner:${p.id}:comm" value="${p.comm}">%</td><td class="r num">${cs.length}</td><td class="r num">${eur(fat)}</td><td class="r num"><b>${eur(fat * p.comm / 100)}</b></td><td class="r"><button class="btn btn-ghost btn-sm" data-act="copia" data-t="${esc(link)}">${icon16(I.link)}Link partner</button></td></tr>`; }).join('')}</tbody></table></div><div class="tbl-foot"><span>Hotel, agenzie e concessionarie prenotano con il loro link o codice: le prenotazioni e le commissioni si vedono qui.</span></div></div>`;
      return addActs(h, `<button class="btn btn-dark" data-act="newKey">${I.key}Nuova chiave API</button>`) + `<div class="dash"><div>
        <section class="card"><div class="card-h"><h2>Chiavi API</h2></div><div class="card-b"><div class="list">${X().api.keys.map((k) => `<div class="li"><span class="li-ico">${I.key}</span><span class="li-m"><span class="li-t">${esc(k.nome)}</span><span class="li-s mono">${esc(k.key.slice(0, 14))}••••••••${esc(k.key.slice(-4))} · creata ${fmtDL(k.creata)}</span></span><button class="btn btn-ghost btn-sm" data-act="xDelApi" data-id="${k.id}">Revoca</button></div>`).join('') || '<div class="empty">Nessuna chiave.</div>'}</div><p class="muted small" style="margin-top:10px">API REST per sito, app, broker e gestionali di terzi: veicoli e disponibilità, preventivo, prenotazione, clienti, contratti, pagamenti.</p></div></section>
        <section class="card"><div class="card-h"><h2>Webhook</h2><button class="btn btn-line btn-sm" data-act="newHook">${I.plus}Aggiungi</button></div><div class="card-b"><div class="list">${X().api.hooks.map((w) => `<div class="li"><span class="li-ico">${I.link}</span><span class="li-m"><span class="li-t mono">${esc(w.url)}</span><span class="li-s">${esc(w.eventi.join(', '))}</span></span><button class="btn btn-ghost btn-sm" data-act="xDelHook" data-id="${w.id}">Rimuovi</button></div>`).join('') || '<div class="empty">Nessun webhook.</div>'}</div></div></section>
      </div><div><section class="card"><div class="card-h"><h2>Esempio di evento</h2></div><div class="card-b"><pre class="xml">POST ${esc((X().api.hooks[0] || {}).url || 'https://…')}
{
  "evento": "prenotazione.creata",
  "contratto": "LF-2026-48213",
  "cliente": { "tipo": "privato", "nome": "Marco Rossi" },
  "veicolo": { "modello": "Mercedes Classe A", "targa": "GH123AB" },
  "dal": "2026-12-20", "al": "2026-12-27",
  "totale": 420.00, "canale": "Sito"
}</pre></div></section></div></div>`;
    };
    const EVENTI = ['prenotazione.creata', 'prenotazione.confermata', 'contratto.consegnato', 'contratto.chiuso', 'pagamento.incassato', 'cargos.inviata', 'fattura.emessa', 'veicolo.venduto'];
    A.newStop = () => openModal('Nuovo blocco vendite', `<div class="grid2"><label class="fld"><span>Categoria</span><select class="sel" name="cat">${opt(LF.categorie.map((c) => [c.id, c.nome]))}</select></label><label class="fld"><span>Tipo</span><select class="sel" name="tipo">${opt([['stop', 'Stop sale (non vendere)'], ['free', 'Free sale (vendi comunque)']])}</select></label><label class="fld"><span>Dal</span><input class="in" type="date" name="dal" value="${T}"></label><label class="fld"><span>Al</span><input class="in" type="date" name="al" value="${addD(T, 7)}"></label><label class="fld full"><span>Nota</span><input class="in" name="nota"></label></div>`, (fd, f) => { if (fd.al < fd.dal) return fail(f, 'La fine è prima dell’inizio.'); X().stop.push({ id: G.uid('ss'), ...fd }); refresh('Blocco salvato'); }, { ok: 'Salva' });
    A.newPartner = () => openModal('Nuovo partner', `<div class="grid2"><label class="fld full"><span>Nome</span><input class="in" name="nome"></label><label class="fld"><span>Tipo</span><select class="sel" name="tipo">${opt(['Hotel', 'Struttura ricettiva', 'Agenzia viaggi', 'Concessionaria', 'Officina', 'Assicurazione', 'Azienda'].map((x) => [x, x]))}</select></label><label class="fld"><span>Commissione %</span><input class="in num" type="number" name="comm" value="8"></label><label class="fld"><span>Codice</span><input class="in" name="codice" style="text-transform:uppercase"></label><label class="fld"><span>Email</span><input class="in" type="email" name="email"></label></div>`, (fd, f) => { if (!fd.nome.trim()) return fail(f, 'Inserisci il nome.'); X().partner.push({ id: G.uid('pt'), nome: fd.nome.trim(), tipo: fd.tipo, comm: +fd.comm || 0, codice: (fd.codice || fd.nome).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10), email: fd.email }); refresh('Partner aggiunto'); }, { ok: 'Aggiungi' });
    A.newKey = () => openModal('Nuova chiave API', '<label class="fld"><span>A cosa serve</span><input class="in" name="nome" placeholder="Es. App clienti, broker, sito esterno"></label>', (fd, f) => { if (!fd.nome.trim()) return fail(f, 'Dai un nome alla chiave.'); const key = 'tam_live_' + Array.from(crypto.getRandomValues(new Uint8Array(18))).map((b) => b.toString(16).padStart(2, '0')).join(''); X().api.keys.push({ id: G.uid('ak'), nome: fd.nome.trim(), key, creata: T }); refresh('Chiave creata'); setTimeout(() => openModal('Copia la chiave adesso', `<p>La chiave completa si vede solo ora:</p><pre class="xml">${key}</pre>`, () => { copia(key); }, { ok: 'Copia e chiudi' }), 300); }, { ok: 'Crea' });
    A.xDelApi = (el) => G.confirm('Revocare la chiave?', 'Le app che la usano smetteranno di funzionare.', 'Revoca', () => { X().api.keys = X().api.keys.filter((k) => k.id !== el.dataset.id); refresh('Chiave revocata'); });
    A.newHook = () => openModal('Nuovo webhook', `<label class="fld"><span>URL (https)</span><input class="in" name="url" placeholder="https://…"></label><div class="xchk">${EVENTI.map((e) => `<label class="chk"><input type="checkbox" name="e_${e}" value="1"> ${e}</label>`).join('')}</div>`, (fd, f) => { if (!/^https:\/\/\S+$/.test(fd.url)) return fail(f, 'Serve un indirizzo https.'); const ev = EVENTI.filter((e) => fd['e_' + e]); if (!ev.length) return fail(f, 'Scegli almeno un evento.'); X().api.hooks.push({ id: G.uid('wh'), url: fd.url, eventi: ev }); refresh('Webhook aggiunto'); }, { ok: 'Aggiungi' });
    A.xDelHook = (el) => { X().api.hooks = X().api.hooks.filter((w) => w.id !== el.dataset.id); refresh('Webhook rimosso'); };

    /* ======================= COMUNICAZIONI E NPS ======================= */
    const MSG = {
      it: { consegna: (k, c, v) => `Ciao ${k.nome}, domani alle ${c.ora} ti consegniamo ${v}${c.modo === 'domicilio' ? ` a ${c.ind}` : ''}. Tieni a portata patente e documento. A domani da TAM Rent!`, ritiro: (k, c, v) => `Ciao ${k.nome}, domani alle ${c.oraR} è prevista la riconsegna di ${v}. Ricorda lo stesso livello di carburante. Grazie da TAM Rent!`, nps: (k) => `Ciao ${k.nome}, com’è andato il noleggio? Da 0 a 10 quanto ci consiglieresti a un amico? Rispondi a questo messaggio, ci aiuti molto.` },
      en: { consegna: (k, c, v) => `Hi ${k.nome}, tomorrow at ${c.ora} we will deliver your ${v}${c.modo === 'domicilio' ? ` to ${c.ind}` : ''}. Please have your driving licence and ID ready. See you, TAM Rent`, ritiro: (k, c, v) => `Hi ${k.nome}, your ${v} is due back tomorrow at ${c.oraR}. Please return it with the same fuel level. Thanks, TAM Rent`, nps: (k) => `Hi ${k.nome}, how was your rental? From 0 to 10, how likely are you to recommend us to a friend?` },
    };
    const msg = (k, tipo, c) => { const L = MSG[k.lingua] || MSG.it; return L[tipo](k, c, c ? G.vehNome(G.veh(c.veh)) : ''); };
    const logInvio = (cli, canale, ogg, auto) => { X().invii.unshift({ t: new Date().toISOString(), cli, canale, ogg, auto: !!auto, a: (G.cli(cli) || {}).lingua || 'it' }); X().invii = X().invii.slice(0, 300); };
    G.on('ritiro', (c) => { const a = X().auto.find((x) => x.id === 'a5'); if (a && a.attivo) { logInvio(c.cli, 'Email', 'Questionario di gradimento (NPS)', true); a.inviati++; } });
    G.on('conferma', (c) => { const a = X().auto.find((x) => x.id === 'a4'); if (a && a.attivo) { nuovoCheckin(c, true); a.inviati++; } });
    V.comunicazioni = () => {
      const t = tabOf('com', 'auto');
      const nps = X().nps; const pro = nps.filter((n) => n.voto >= 9).length, det = nps.filter((n) => n.voto <= 6).length; const score = nps.length ? Math.round((pro - det) / nps.length * 100) : 0;
      const tabs = segTabs('com', [['auto', 'Automazioni'], ['invia', 'Invia messaggio'], ['reg', 'Registro', X().invii.length], ['nps', 'NPS e recensioni']], t);
      const h = head('Comunicazioni e NPS', 'Email, SMS e WhatsApp automatici nella lingua del cliente: promemoria, solleciti, check-in, gradimento.') + tabs;
      if (t === 'auto') {
        const dom = U.jobs(addD(T, 1), addD(T, 1)).filter((j) => !j.done);
        return addActs(h, `<button class="btn btn-dark" data-act="autoEsegui">Esegui ora i promemoria di domani (${dom.length})</button>`) + `<div class="codes">${X().auto.map((a) => `<article class="code"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="color:var(--ink)">${esc(a.nome)}</b><label class="switch"><input type="checkbox" data-xe="auto:${a.id}:attivo" ${a.attivo ? 'checked' : ''}><i></i></label></div><p class="muted small">${esc(a.desc)}</p><div class="small muted" style="display:flex;justify-content:space-between"><span>${a.canali.map((c) => ({ email: 'Email', whatsapp: 'WhatsApp', sms: 'SMS' }[c])).join(' · ')}</span><span><b style="color:var(--ink)">${num(a.inviati)}</b> inviati</span></div></article>`).join('')}</div>`;
      }
      if (t === 'invia') return h + `<section class="card" style="max-width:720px"><div class="card-b"><form data-msgform style="display:grid;gap:12px"><label class="fld"><span>Cliente</span><select class="sel" name="cli">${opt(cliOpts())}</select></label><div class="grid2"><label class="fld"><span>Canale</span><select class="sel" name="canale">${opt([['WhatsApp', 'WhatsApp'], ['Email', 'Email'], ['SMS', 'SMS']])}</select></label><label class="fld"><span>Modello</span><select class="sel" name="tpl">${opt([['libero', 'Testo libero'], ['consegna', 'Promemoria consegna'], ['ritiro', 'Promemoria riconsegna'], ['nps', 'Richiesta di gradimento']])}</select></label></div><label class="fld"><span>Messaggio</span><textarea class="in" name="testo" rows="5"></textarea></label><div><button class="btn btn-primary" type="submit">Invia</button></div></form></div></section>`;
      if (t === 'reg') return h + list('invii', { ph: 'Cerca cliente o oggetto…', rows: () => X().invii, text: (m) => `${G.cliNome(G.cli(m.cli))} ${m.ogg} ${m.canale}`, open: (m) => 'k:' + m.cli, cols: [{ l: 'Quando', main: true, h: (m) => t2(new Date(m.t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), esc(m.ogg)), s: (m) => m.t }, { l: 'Cliente', h: (m) => esc(G.cliNome(G.cli(m.cli))) }, { l: 'Canale', h: (m) => esc(m.canale) }, { l: 'Lingua', hm: true, h: (m) => esc(LINGUE[m.a] || m.a) }, { l: 'Tipo', st: true, h: (m) => (m.auto ? '<span class="tag">Automatico</span>' : '<span class="tag">Manuale</span>') }] });
      return addActs(h, `<button class="btn btn-dark" data-act="npsInvia">Invia il questionario ai noleggi chiusi di recente</button>`) + `<div class="dash"><div><section class="card"><div class="card-h"><h2>Ultimi commenti</h2></div><div class="card-b"><div class="list">${nps.filter((n) => n.commento).slice(0, 14).map((n) => `<button class="li" data-open="k:${n.cli}"><span class="li-ico ${n.voto >= 9 ? 'good' : n.voto <= 6 ? 'bad' : 'warn'}"><b>${n.voto}</b></span><span class="li-m"><span class="li-t" style="white-space:normal">“${esc(n.commento)}”</span><span class="li-s">${esc(G.cliNome(G.cli(n.cli)))} · ${fmtDL(n.data)}</span></span></button>`).join('') || '<div class="empty">Nessun commento.</div>'}</div></div></section></div><div>
        <section class="card"><div class="card-h"><h2>Net Promoter Score</h2></div><div class="card-b"><div class="nps"><b style="color:${score >= 50 ? 'var(--good)' : score >= 0 ? 'var(--warn)' : 'var(--bad)'}">${score > 0 ? '+' : ''}${score}</b><span>su ${nps.length} risposte</span></div><div class="hb" style="margin-top:14px"><div class="hb-r"><span>Promotori 9–10</span><span class="tr"><i style="width:${nps.length ? pro / nps.length * 100 : 0}%;background:var(--good)"></i></span><b>${pro}</b></div><div class="hb-r"><span>Passivi 7–8</span><span class="tr"><i style="width:${nps.length ? (nps.length - pro - det) / nps.length * 100 : 0}%;background:#C9C9CF"></i></span><b>${nps.length - pro - det}</b></div><div class="hb-r"><span>Detrattori 0–6</span><span class="tr"><i style="width:${nps.length ? det / nps.length * 100 : 0}%;background:var(--bad)"></i></span><b>${det}</b></div></div><p class="muted small" style="margin-top:10px">NPS = % promotori − % detrattori. I promotori ricevono l’invito a lasciare una recensione.</p></div></section></div></div>`;
    };
    A.autoEsegui = () => { const dom = U.jobs(addD(T, 1), addD(T, 1)).filter((j) => !j.done); dom.forEach((j) => { const k = G.cli(j.c.cli); const a = X().auto.find((x) => x.id === (j.k === 'consegna' ? 'a1' : 'a2')); if (!a.attivo) return; logInvio(k.id, 'WhatsApp', j.k === 'consegna' ? 'Promemoria consegna' : 'Promemoria riconsegna', true); a.inviati++; }); refresh(`${dom.length} promemoria inviati`); };
    A.npsInvia = () => { const cs = contratti().filter((c) => c.stato === 'chiuso' && c.end >= addD(T, -14) && !X().invii.some((m) => m.cli === c.cli && m.ogg.includes('NPS'))); cs.forEach((c) => logInvio(c.cli, 'Email', 'Questionario di gradimento (NPS)', false)); refresh(`${cs.length} questionari inviati`); };

    /* ======================= REPORT E REVENUE MANAGEMENT ======================= */
    const ricaviVeh = (v) => S().contratti.filter((c) => c.veh === v.id && ['attivo', 'chiuso'].includes(c.stato)).reduce((s, c) => s + (c.tipo === 'breve' ? c.tot : c.unit * Math.max(1, Math.min(c.len, Math.round(diff(c.start, c.end < T ? c.end : T) / 30.4)))), 0);
    const costiVeh = (v) => X().costi.filter((c) => c.veh === v.id).reduce((s, c) => s + c.imp, 0) + S().interventi.filter((i) => i.veh === v.id).reduce((s, i) => s + i.costo, 0);
    const occupazione = (cat, giorni = 30) => { const vs = veicoli().filter((v) => !v.arrivo && G.model(v.auto).categoria === cat); if (!vs.length) return null; const fine = addD(T, giorni); let busy = 0; vs.forEach((v) => { S().contratti.filter((c) => c.veh === v.id && G.APERTI.includes(c.stato) && c.start < fine && c.end > T).forEach((c) => { busy += diff(c.start > T ? c.start : T, c.end < fine ? c.end : fine); }); }); return Math.min(1, busy / (vs.length * giorni)); };
    V.report = () => {
      const t = tabOf('report', 'andamento');
      const tabs = segTabs('report', [['andamento', 'Andamento'], ['privati', 'Privati e aziende'], ['redd', 'Redditività veicoli'], ['revenue', 'Revenue e prezzi dinamici']], t);
      const h = head('Report e revenue', `Ricavi, margini e prezzi · ${sedeLbl()}`) + tabs;
      const cs = contratti().filter((c) => c.stato !== 'annullato');
      const bar = (rows, fmt) => { const mx = Math.max(...rows.map((r) => r[1]), 1); return `<div class="hb">${rows.map(([l, n, sub]) => `<div class="hb-r hb-w" title="${esc(sub || '')}"><span>${esc(l)}</span><span class="tr"><i style="width:${n / mx * 100}%"></i></span><b>${fmt(n)}</b></div>`).join('')}</div>`; };
      if (t === 'andamento') {
        const perCat = LF.categorie.map((c) => [c.nome, cs.filter((x) => G.model(G.veh(x.veh).auto).categoria === c.id).reduce((s, x) => s + x.tot, 0)]).filter((r) => r[1]);
        const perCan = [...new Set(cs.map((c) => c.canale))].map((k) => [k, cs.filter((c) => c.canale === k).length]).sort((a, b) => b[1] - a[1]);
        const perSede = LF.sedi.filter((s) => G.inSede(s.id)).map((s) => [s.citta, cs.filter((c) => G.contrSede(c) === s.id).reduce((a, c) => a + c.tot, 0)]);
        const perF = ['breve', 'medio', 'lungo'].map((f) => [G.FORMULE[f] + ' termine', cs.filter((c) => c.tipo === f).reduce((s, c) => s + c.tot, 0)]);
        return h + `<div class="dash"><div><section class="card"><div class="card-h"><h2>Valore contratti per categoria</h2></div><div class="card-b">${bar(perCat, (n) => eur(n))}</div></section><section class="card"><div class="card-h"><h2>Per formula</h2></div><div class="card-b">${bar(perF, (n) => eur(n))}</div></section></div><div><section class="card"><div class="card-h"><h2>Contratti per canale</h2></div><div class="card-b">${bar(perCan, (n) => String(n))}</div></section><section class="card"><div class="card-h"><h2>Per sede</h2></div><div class="card-b">${bar(perSede, (n) => eur(n))}</div></section></div></div>`;
      }
      if (t === 'privati') {
        const grp = (tp) => { const ks = S().clienti.filter((k) => k.tipo === tp && G.inSede(k.sede)); const cc = cs.filter((c) => (G.cli(c.cli) || {}).tipo === tp); const val = cc.reduce((s, c) => s + c.tot, 0); return { ks, cc, val, att: cc.filter((c) => c.stato === 'attivo').length, mix: ['breve', 'medio', 'lungo'].map((f) => cc.filter((c) => c.tipo === f).length), tm: cc.length ? val / cc.length : 0, nps: X().nps.filter((n) => (G.cli(n.cli) || {}).tipo === tp) }; };
        const p = grp('privato'), a = grp('azienda');
        const col = (n, l, x) => `<section class="card"><div class="card-h"><h2>${l}</h2></div><div class="card-b"><dl class="kv"><dt>Clienti</dt><dd><b>${x.ks.length}</b></dd><dt>Contratti</dt><dd>${x.cc.length} (${x.att} in corso)</dd><dt>Valore contratti</dt><dd><b>${eur(x.val)}</b></dd><dt>Valore medio</dt><dd>${eur(x.tm)}</dd><dt>Breve · medio · lungo</dt><dd>${x.mix.join(' · ')}</dd><dt>Gradimento medio</dt><dd>${x.nps.length ? (x.nps.reduce((s, q) => s + q.voto, 0) / x.nps.length).toFixed(1).replace('.', ',') + ' / 10' : '—'}</dd><dt>Prezzi</dt><dd>${n === 'p' ? 'IVA inclusa' : 'IVA esclusa in offerta, fattura con P.IVA e SDI'}</dd></dl></div></section>`;
        return h + `<div class="note info" style="margin-bottom:14px"><b>TAM Rent noleggia anche ai privati</b>, non solo alle aziende: breve, medio e lungo termine, Second Life e noleggio con riscatto con consegna a casa. Qui il confronto tra i due tipi di clienti.</div><div class="dash"><div>${col('p', 'Privati', p)}</div><div>${col('a', 'Aziende e partite IVA', a)}</div></div>`;
      }
      if (t === 'redd') return h + list('redd', {
        ph: 'Cerca modello o targa…', rows: () => veicoli().filter((v) => !v.arrivo), text: (v) => `${G.vehNome(v)} ${v.targa}`, open: (v) => 'v:' + v.id, sort: { i: 3, d: -1 },
        filters: [{ k: 'cat', l: 'Tutte le categorie', o: LF.categorie.map((c) => [c.id, c.nome]), fn: (v, x) => G.model(v.auto).categoria === x }],
        cols: [{ l: 'Veicolo', main: true, h: (v) => vehCell(v), c: (v) => `${G.vehNome(v)} ${v.targa}` }, { l: 'Ricavi', r: true, h: (v) => `<span class="num">${eur(ricaviVeh(v))}</span>`, c: (v) => Math.round(ricaviVeh(v)), s: (v) => ricaviVeh(v) }, { l: 'Costi', r: true, h: (v) => `<span class="num">${eur(costiVeh(v))}</span>`, c: (v) => costiVeh(v), s: (v) => costiVeh(v) }, { l: 'Margine', r: true, h: (v) => { const m = ricaviVeh(v) - costiVeh(v); return `<b class="num" style="color:${m < 0 ? 'var(--bad)' : 'var(--good)'}">${eur(m)}</b>`; }, c: (v) => Math.round(ricaviVeh(v) - costiVeh(v)), s: (v) => ricaviVeh(v) - costiVeh(v) }, { l: 'Valore residuo', r: true, hm: true, h: (v) => `<span class="num">${eur(valoreResiduo(v))}</span>`, s: (v) => valoreResiduo(v) }, { l: 'Stato', st: true, h: (v) => pill('v', G.vehStato(v)) }],
        sum: (r) => `margine totale ${eur(r.reduce((s, v) => s + ricaviVeh(v) - costiVeh(v), 0))}`,
      });
      const dyn = X().dyn;
      const righe = LF.categorie.map((c) => { const o = occupazione(c.id); if (o == null) return null; const sugg = o > 0.85 ? Math.min(dyn.max, 15) : o > 0.7 ? 8 : o < 0.35 ? Math.max(dyn.min, -12) : o < 0.5 ? -6 : 0; const ms = LF.auto.filter((a) => a.categoria === c.id); const med = ms.reduce((s, a) => s + G.prezzo(a, 'breve'), 0) / ms.length; return { c, o, sugg, med }; }).filter(Boolean);
      return addActs(h, `<button class="btn btn-dark" data-act="dynTutti">Applica tutti i suggerimenti</button>`) + `<div class="note info" style="margin-bottom:14px">I prezzi del breve termine si adattano alla domanda: se una categoria è quasi piena nei prossimi 30 giorni il prezzo sale, se è vuota scende, sempre entro i limiti che scegli.</div>
        <section class="card" style="margin-bottom:14px"><div class="card-b" style="display:flex;gap:16px;flex-wrap:wrap;align-items:end"><div class="chk"><span>Prezzi dinamici automatici</span>${sw('dyn.attivo', dyn.attivo, 'Prezzi dinamici automatici')}</div><label class="fld"><span>Ribasso massimo %</span><input class="in num" type="number" max="0" data-xs="dyn.min" value="${dyn.min}" style="width:110px"></label><label class="fld"><span>Rialzo massimo %</span><input class="in num" type="number" min="0" data-xs="dyn.max" value="${dyn.max}" style="width:110px"></label></div></section>
        <div class="tbl-card"><div class="tbl-scroll"><table class="tbl"><thead><tr><th>Categoria</th><th>Occupazione 30 gg</th><th class="r">Prezzo medio breve</th><th class="r">Suggerimento</th><th></th></tr></thead><tbody>${righe.map((r) => `<tr><td><b>${esc(r.c.nome)}</b></td><td><div class="hb-r" style="grid-template-columns:1fr 48px"><span class="tr"><i style="width:${Math.round(r.o * 100)}%;background:${r.o > 0.85 ? 'var(--bad)' : r.o < 0.4 ? 'var(--warn)' : 'var(--blue)'}"></i></span><b>${Math.round(r.o * 100)}%</b></div></td><td class="r num">${eur(r.med)}/g</td><td class="r">${r.sugg ? `<b style="color:${r.sugg > 0 ? 'var(--good)' : 'var(--warn)'}">${r.sugg > 0 ? '+' : ''}${r.sugg}%</b>` : '<span class="muted">invariato</span>'}</td><td class="r">${r.sugg ? `<button class="btn btn-line btn-sm" data-act="dynApplica" data-cat="${r.c.id}" data-p="${r.sugg}">Applica</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
    };
    const dynApp = (cat, p) => { LF.auto.filter((a) => a.categoria === cat).forEach((a) => { const o = S().listino[a.id] = S().listino[a.id] || {}; o.breve = Math.max(1, Math.round(G.prezzo(a, 'breve') * (1 + p / 100))); }); };
    A.dynApplica = (el) => { dynApp(el.dataset.cat, +el.dataset.p); G.log(`ha cambiato i prezzi ${G.catNome(el.dataset.cat)} del ${el.dataset.p}%`); refresh(`Prezzi ${G.catNome(el.dataset.cat)} aggiornati`); };
    A.dynTutti = () => { $$('[data-act="dynApplica"]').forEach((b) => dynApp(b.dataset.cat, +b.dataset.p)); G.log('ha applicato i prezzi suggeriti'); refresh('Prezzi aggiornati su tutte le categorie'); };
    UNDOABLE.add('dynApplica'); UNDOABLE.add('dynTutti');

    /* ======================= IMPOSTAZIONI ======================= */
    const v0Imp = V.impostazioni;
    const AREE = ROUTES.filter((x) => x[0] !== 'grp');
    V.impostazioni = () => {
      const az = X().azienda; const me = G.user(); const admin = me.ruolo === 'Amministratore';
      const ruoli = Object.keys(X().permessi);
      const lng = tabOf('tpl', 'it');
      return v0Imp() + `<div class="dash" style="margin-top:16px"><div>
        <section class="card"><div class="card-h"><h2>Dati dell’azienda (fatture e contratti)</h2></div><div class="card-b"><div class="grid2">${[['rs', 'Ragione sociale'], ['piva', 'Partita IVA'], ['cf', 'Codice fiscale'], ['regime', 'Regime fiscale (es. RF01)'], ['ind', 'Indirizzo'], ['cap', 'CAP'], ['comune', 'Comune'], ['prov', 'Provincia'], ['email', 'Email amministrazione'], ['iban', 'IBAN per bonifici']].map(([k, l]) => `<label class="fld"><span>${l}</span><input class="in" data-xs="azienda.${k}" value="${esc(az[k])}"></label>`).join('')}</div></div></section>
        <section class="card"><div class="card-h"><h2>Modello di contratto</h2><div class="seg">${Object.keys(TPL_CONTRATTO).map((k) => `<button data-act="pxTab" data-k="tpl" data-t="${k}" class="${lng === k ? 'on' : ''}">${LINGUE[k]}</button>`).join('')}</div></div><div class="card-b" style="display:grid;gap:10px"><p class="muted small">Variabili: ${VARS.map((v) => `<code>{{${v}}}</code>`).join(' ')}. Ogni cliente riceve il contratto nella sua lingua.</p><textarea class="in mono" rows="12" data-tpl="${lng}">${esc((X().tpl.contratto || TPL_CONTRATTO)[lng])}</textarea><div style="display:flex;gap:8px"><button class="btn btn-line btn-sm" data-act="tplReset" data-l="${lng}">Ripristina il modello base</button></div></div></section>
      </div><div>
        <section class="card"><div class="card-h"><h2>Permessi per ruolo</h2></div><div class="card-b">${admin ? '' : '<p class="note" style="margin-bottom:10px">Solo l’amministratore può cambiarli.</p>'}<div class="tbl-scroll"><table class="tbl perm"><thead><tr><th>Area</th>${ruoli.map((r) => `<th class="r">${esc(r)}</th>`).join('')}</tr></thead><tbody>${AREE.map(([k, l]) => `<tr><td>${esc(l)}</td>${ruoli.map((r) => { const p = X().permessi[r]; const on = !p || p.includes(k); return `<td class="r"><input type="checkbox" data-perm="${esc(r)}:${k}" ${on ? 'checked' : ''} ${!admin || r === 'Amministratore' ? 'disabled' : ''} aria-label="${esc(r)} vede ${esc(l)}"></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="muted small" style="margin-top:8px">Utenti illimitati. L’amministratore vede tutto.</p></div></section>
      </div></div>`;
    };
    AFTER.impostazioni = () => { const ta = $('[data-tpl]'); if (ta) ta.addEventListener('change', () => { X().tpl.contratto = { ...(X().tpl.contratto || TPL_CONTRATTO), [ta.dataset.tpl]: ta.value }; G.save(); G.toast('Modello salvato'); }); };
    A.tplReset = (el) => { X().tpl.contratto = { ...(X().tpl.contratto || TPL_CONTRATTO), [el.dataset.l]: TPL_CONTRATTO[el.dataset.l] }; refresh('Modello ripristinato'); };

    /* ======================= DASHBOARD: privati e aziende ======================= */
    const v0Dash = V.dashboard;
    V.dashboard = (arg) => {
      const ks = S().clienti.filter((k) => G.inSede(k.sede)); const att = contratti().filter((c) => c.stato === 'attivo');
      const pAtt = att.filter((c) => (G.cli(c.cli) || {}).tipo !== 'azienda').length;
      const strip = `<div class="pa-strip"><span><b>Noleggio per privati e aziende</b></span><button data-go="clienti" class="pa-i">${I.users}<span><b>${ks.filter((k) => k.tipo === 'privato').length}</b> clienti privati</span></button><button data-go="clienti" class="pa-i">${I.doc}<span><b>${ks.filter((k) => k.tipo === 'azienda').length}</b> aziende</span></button><span class="pa-i">${I.car}<span>Contratti in corso: <b>${pAtt}</b> privati · <b>${att.length - pAtt}</b> aziende</span></span><button data-go="cargos" class="pa-i">${I.police}<span>CaRGOS da inviare: <b>${cgMancanti().length}</b></span></button></div>`;
      return v0Dash(arg).replace('<div class="kpis">', strip + '<div class="kpis">');
    };

    /* ======================= PAGAMENTI: POS e link ======================= */
    const v0Pag = V.pagamenti;
    V.pagamenti = () => addActs(v0Pag(), `<button class="btn btn-line" data-act="posIncasso">${I.card}POS e link di pagamento</button>`);
    A.posIncasso = (el) => {
      const ps = pagamenti().filter((p) => p.stato !== 'pagato').sort((a, b) => a.due.localeCompare(b.due));
      openModal('Incassa con POS o link', `<label class="fld"><span>Pagamento</span><select class="sel" name="p">${opt(ps.map((p) => [p.id, `${G.cliNome(G.cli(p.cli))} · ${p.desc} · ${eur(p.imp, true)} · ${fmtD(p.due)}`]), el.dataset.id)}</select></label><div class="seg"><button type="button" data-pm="pos" class="on">${icon16(I.card)}POS fisico (contactless)</button><button type="button" data-pm="link">${icon16(I.link)}Link di pagamento</button></div><input type="hidden" name="m" value="pos"><div class="note info" id="pmn">Avvicina carta, telefono o smartwatch al POS. Alla conferma il pagamento risulta incassato.</div>`, (fd, f) => {
        const p = S().pagamenti.find((x) => x.id === fd.p); if (!p) return fail(f, 'Nessun pagamento aperto.');
        if (fd.m === 'pos') { p.stato = 'pagato'; p.pagatoIl = T; p.metodo = 'POS'; G.emit('incasso', p); G.log(`ha incassato con POS ${eur(p.imp, true)}`); refresh('Incassato con POS'); return; }
        const k = G.cli(p.cli); const link = `https://pay.tamrent.it/p/${p.id}`; p.link = link; G.save();
        logInvio(k.id, 'WhatsApp', `Link di pagamento ${eur(p.imp, true)}`, false);
        window.open(`${waHref(k.tel)}?text=${encodeURIComponent(`Ciao ${k.nome}, ecco il link per pagare "${p.desc}" di ${eur(p.imp, true)}: ${link}`)}`, '_blank', 'noopener');
        refresh('Link di pagamento inviato');
      }, { ok: 'Conferma', bind: (f) => $$('[data-pm]', f).forEach((b) => b.addEventListener('click', () => { f.m.value = b.dataset.pm; $$('[data-pm]', f).forEach((x) => x.classList.toggle('on', x === b)); $('#pmn', f).textContent = b.dataset.pm === 'pos' ? 'Avvicina carta, telefono o smartwatch al POS. Alla conferma il pagamento risulta incassato.' : 'Il cliente riceve su WhatsApp un link per pagare con carta (POS virtuale). Demo: l’indirizzo del link è di esempio.'; })) });
    };

    /* ======================= MULTE: lettura del verbale ======================= */
    const v0Mul = V.multe;
    V.multe = () => { const h = v0Mul(); return UI.mul && UI.mul.t === 'sinistri' ? h : addActs(h, `<button class="btn btn-line" data-act="leggiVerbale">${I.scan}Leggi verbale</button>`); };
    A.leggiVerbale = () => openModal('Leggi il verbale', '<p class="muted">Incolla il testo del verbale (da PEC o da PDF). Il gestionale trova targa, data, ora, luogo, numero e importo, poi trova chi aveva l’auto.</p><textarea class="in" name="t" rows="9" placeholder="Es. Verbale n. 12/345678 … veicolo targato GH123AB … il giorno 03/11/2026 alle ore 10:42 in Roma, Via Cola di Rienzo … importo € 42,00"></textarea>', (fd, f) => {
      const t = fd.t || ''; const tg = (t.toUpperCase().match(/\b([A-Z]{2})\s?(\d{3})\s?([A-Z]{2})\b/) || []).slice(1).join('');
      const v = S().veicoli.find((x) => x.targa === tg); if (!v) return fail(f, tg ? `La targa ${tg} non è in flotta.` : 'Non trovo una targa nel testo.');
      const d = t.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); const data = d ? `${d[3].length === 2 ? '20' + d[3] : d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}` : '';
      const o = t.match(/\b(?:ore|h)\.?\s*(\d{1,2})[:.](\d{2})/i) || t.match(/\b(\d{1,2}):(\d{2})\b/); const imp = t.match(/(?:€|euro|EUR)\s*(\d{1,4}(?:[.,]\d{2})?)/i) || t.match(/(\d{1,4}[.,]\d{2})\s*(?:€|euro)/i);
      const vb = t.match(/verbale\s*(?:n\.?|nr\.?|numero)?\s*[:°]?\s*([A-Z0-9/-]{4,})/i); const lu = t.match(/\b(?:in|presso|località)\s+([A-ZÀ-Ü][^\n.;]{2,80}?)(?=\s*[.;\n]|,?\s+(?:il|alle|ore|sostava|circolava|transitava|superava|importo|con)\b)/);
      setTimeout(() => {
        A.newMulta({ dataset: {} }); const g = $('.modal form'); if (!g) return;
        g.veh.value = v.id; if (data) g.data.value = data; if (o) g.ora.value = `${o[1].padStart(2, '0')}:${o[2]}`; if (lu) g.luogo.value = lu[1].trim(); if (vb) g.verbale.value = vb[1]; if (imp) g.importo.value = Math.round(parseFloat(imp[1].replace(',', '.')));
        g.data.dispatchEvent(new Event('change')); G.toast('Dati letti dal verbale: controllali e registra');
      }, 260);
      closeModal();
    }, { ok: 'Leggi' });

    /* ======================= PANNELLI: contratto ======================= */
    const inject = (html) => { const b = $('.drawer .dr-b'); if (!b) return; const t = $$(':scope > .sec', b).find((s) => /^(Note interne|Note)$/.test((($('h3', s) || {}).textContent || '').trim())); if (t) t.insertAdjacentHTML('beforebegin', html); else b.insertAdjacentHTML('beforeend', html); };
    const injectF = (html) => { const f = $('.drawer .dr-f'); if (f) f.insertAdjacentHTML('beforeend', html); else $('.drawer').insertAdjacentHTML('beforeend', `<div class="dr-f">${html}</div>`); };
    const o0c = OPEN.c;
    OPEN.c = (id, r) => {
      o0c(id, r); const c = G.contr(id); if (!c) return; const k = G.cli(c.cli); const v = G.veh(c.veh);
      const s = cgDi(c.id); const err = cgErrori(c); const cgSt = s ? (s.stato === 'da inviare' && err.length ? 'errore' : s.stato) : err.length ? 'errore' : 'da inviare';
      const fat = X().fatture.filter((f) => f.contr === c.id); const n = X().nps.find((x) => x.contr === c.id); const ck = X().checkin.find((x) => x.contr === c.id);
      const pt = c.partner && X().partner.find((p) => p.id === c.partner);
      if (c.stato === 'annullato') return;
      inject(
        sec('CaRGOS · Polizia di Stato', `<button class="li" data-open="cg:${c.id}"><span class="li-ico ${cgSt === 'inviata' ? 'good' : cgSt === 'errore' ? 'bad' : 'warn'}">${I.police}</span><span class="li-m"><span class="li-t">${P.cg[cgSt][1]}${s && s.prot ? ` · ${esc(s.prot)}` : ''}</span><span class="li-s">${cgSt === 'errore' ? 'Mancano: ' + esc(err.join(', ')) : cgSt === 'inviata' ? `Trasmessa il ${fmtDL(s.inviata)}` : 'Va trasmessa prima della consegna'}</span></span>${cgSt === 'da inviare' && ['confermata', 'attivo'].includes(c.stato) ? `<button class="btn btn-line btn-sm" data-act="cgInvia" data-id="${c.id}">Invia</button>` : ''}</button>`) +
        sec('Extra, coperture e deposito', `<dl class="kv"><dt>Copertura</dt><dd>${esc(copById(c.cop || 'base').nome)} · franchigia cliente ${eur(franchigiaC(c))}</dd><dt>Extra</dt><dd>${esc((c.extras || []).map((e) => (extraById(e) || {}).nome).filter(Boolean).join(', ') || 'nessuno')}</dd><dt>Deposito cauzionale</dt><dd>${c.deposito ? `${eur(c.deposito.imp)} · ${c.deposito.stato === 'bloccato' ? '<span class="pill warn">bloccato sulla carta</span>' : c.deposito.stato === 'trattenuto' ? `<span class="pill bad">trattenuti ${eur(c.deposito.trattenuto)}</span>` : '<span class="pill good">sbloccato</span>'}` : '—'}</dd>${pt ? `<dt>Partner</dt><dd>${esc(pt.nome)} · commissione ${pt.comm}%</dd>` : ''}${c.secondLife ? '<dt>Second Life</dt><dd>Veicolo Second Life, canone scontato</dd>' : ''}</dl><button class="btn btn-ghost btn-sm" style="margin-top:6px" data-act="modExtra" data-id="${c.id}">Modifica extra e copertura</button>`) +
        sec('Conducenti', `<div class="list"><div class="li"><span class="av lt">${ini(k.nome + ' ' + k.cognome)}</span><span class="li-m"><span class="li-t">${esc(k.nome)} ${esc(k.cognome)}</span><span class="li-s">Principale · patente ${esc(k.patNum || 'mancante')}</span></span></div>${c.cond2 ? `<div class="li"><span class="av lt">${ini((c.cond2.nome || '?') + ' ' + (c.cond2.cognome || ''))}</span><span class="li-m"><span class="li-t">${esc(c.cond2.nome || 'Da completare')} ${esc(c.cond2.cognome || '')}</span><span class="li-s">Secondo conducente · patente ${esc(c.cond2.patNum || 'mancante')}</span></span><button class="btn btn-ghost btn-sm" data-act="cond2" data-id="${c.id}">Modifica</button></div>` : ''}</div>${c.cond2 ? '' : `<button class="btn btn-ghost btn-sm" data-act="cond2" data-id="${c.id}">${I.plus}Aggiungi secondo conducente</button>`}`) +
        sec('Contratto, firma e check-in', `<dl class="kv"><dt>Firma</dt><dd>${c.firma ? `${esc(c.firma.metodo)} · ${fmtDL(c.firma.quando)}${c.firma.img ? `<br><img src="${c.firma.img}" alt="Firma" class="sig-img">` : ''}` : '<span class="pill warn">da firmare</span>'}</dd><dt>Check-in online</dt><dd>${ck ? (ck.stato === 'completato' ? '<span class="pill good">completato dal cliente</span>' : `<span class="pill info">link inviato il ${fmtDL(ck.data)}</span>`) : '—'}</dd><dt>Lingua documenti</dt><dd>${esc(LINGUE[k.lingua || 'it'])}</dd>${c.keybox ? `<dt>Keybox</dt><dd><b class="mono">${esc(c.keybox.code)}</b> · ${esc(c.keybox.box)}</dd>` : ''}</dl>
          <div class="btn-row"><button class="btn btn-line btn-sm" data-act="stampaContr" data-id="${c.id}">${icon16(I.print)}Contratto</button>${!c.firma && c.stato !== 'chiuso' ? `<button class="btn btn-line btn-sm" data-act="firmaOtp" data-id="${c.id}">${icon16(I.pen)}Firma a distanza (OTP)</button>` : ''}${['richiesta', 'confermata'].includes(c.stato) ? `<button class="btn btn-line btn-sm" data-act="checkinLink" data-id="${c.id}">${icon16(I.scan)}Link check-in online</button><button class="btn btn-line btn-sm" data-act="keybox" data-id="${c.id}">${icon16(I.key)}Consegna con keybox</button>` : ''}</div>`) +
        (fat.length ? sec('Fatture', `<div class="list">${fat.map((f) => `<button class="li" data-open="f:${f.id}"><span class="li-m"><span class="li-t">${f.tipo === 'TD04' ? 'Nota di credito ' : 'Fattura '}${esc(f.num)}</span><span class="li-s">${fmtDL(f.data)} · ${esc(f.desc)}</span></span><span class="li-r"><b>${eur(f.imp, true)}</b>${pill('f', f.sdi)}</span></button>`).join('')}</div>`) : '') +
        (n ? sec('Gradimento', `<p><b>${n.voto}/10</b>${n.commento ? ` · “${esc(n.commento)}”` : ''}</p>`) : ''),
      );
    };
    A.modExtra = (el) => {
      const c = G.contr(el.dataset.id);
      openModal('Extra e copertura', `<label class="fld"><span>Copertura</span><select class="sel" name="cop">${opt(X().coperture.map((x) => [x.id, `${x.nome}${x.prezzo ? ` · +${eur(x.prezzo)}/giorno` : ''}`]), c.cop || 'base')}</select></label><div class="xchk">${X().extra.map((e) => `<label class="chk"><input type="checkbox" name="px_${e.id}" value="1" ${(c.extras || []).includes(e.id) ? 'checked' : ''}> ${esc(e.nome)} <span class="muted small">+${eur(e.prezzo)}/${e.unita}</span></label>`).join('')}</div><p class="muted small">La differenza di prezzo viene addebitata (o stornata) con un pagamento separato.</p>`, (fd) => {
        const a = G.model(G.veh(c.veh).auto); const old = calcolo(c.tipo, c.len, c.start, null, 0, (c.extras || []).map(extraById).filter(Boolean), copById(c.cop || 'base'));
        const ex = X().extra.filter((e) => fd['px_' + e.id]); const nw = calcolo(c.tipo, c.len, c.start, null, 0, ex, copById(fd.cop));
        const d = Math.round((nw.tot - old.tot) * 100) / 100; c.extras = ex.map((e) => e.id); c.cop = fd.cop;
        if (d && c.stato !== 'richiesta') S().pagamenti.push({ id: G.uid('p'), contr: c.id, cli: c.cli, due: T, imp: d, desc: d > 0 ? 'Extra aggiunti' : 'Storno extra', metodo: 'Carta', stato: 'aperto', pagatoIl: null, solleciti: 0 });
        if (ex.some((e) => e.cond2) && !c.cond2) c.cond2 = { nome: '', cognome: '', nascita: '', patNum: '' };
        void a; G.log(`ha modificato gli extra di ${c.num}`); refresh(d ? `Extra aggiornati · ${d > 0 ? 'addebito' : 'storno'} ${eur(Math.abs(d))}` : 'Extra aggiornati');
      }, { ok: 'Salva' });
    };
    A.cond2 = (el) => {
      const c = G.contr(el.dataset.id); const d = c.cond2 || {};
      openModal('Secondo conducente', `<div class="grid2">${[['nome', 'Nome'], ['cognome', 'Cognome'], ['nascita', 'Data di nascita', 'date'], ['luogoNascita', 'Luogo di nascita'], ['cf', 'Codice fiscale'], ['patNum', 'Numero patente'], ['patScad', 'Scadenza patente', 'date'], ['tel', 'Telefono', 'tel']].map(([k, l, t]) => `<label class="fld"><span>${l}</span><input class="in" name="${k}" type="${t || 'text'}" value="${esc(d[k] || '')}"></label>`).join('')}</div><p class="muted small">Viene comunicato anche lui nella scheda CaRGOS.</p>`, (fd, f) => {
        if (!fd.nome.trim() || !fd.cognome.trim() || !fd.patNum.trim()) return fail(f, 'Servono nome, cognome e patente.');
        if (fd.patScad && fd.patScad < c.end) return fail(f, 'La patente scade prima della fine del noleggio.');
        c.cond2 = { ...fd, cf: fd.cf.toUpperCase() }; if (!(c.extras || []).includes('x1') && extraById('x1')) c.extras = [...(c.extras || []), 'x1'];
        const s = cgDi(c.id); if (s && s.stato === 'inviata') { s.stato = 'da inviare'; X().cargos.registro.unshift({ t: new Date().toISOString(), liv: 'avviso', m: `${c.num}: aggiunto un conducente, scheda da reinviare` }); }
        refresh('Secondo conducente salvato');
      }, { ok: 'Salva' });
    };
    A.stampaContr = (el) => { const c = G.contr(el.dataset.id); const k = G.cli(c.cli); stampa(`Contratto ${c.num}`, compila(c, k.lingua || 'it')); };
    A.firmaOtp = (el) => {
      const c = G.contr(el.dataset.id); const k = G.cli(c.cli); const code = String(Math.floor(100000 + Math.random() * 900000));
      openModal('Firma a distanza con OTP', `<p class="muted">Il cliente riceve il contratto via email e un codice via SMS al ${esc(k.tel)}. Inserendo il codice firma il contratto (firma elettronica avanzata con OTP).</p><div class="note info">Demo: il codice inviato è <b class="mono">${code}</b></div><label class="fld"><span>Codice comunicato dal cliente</span><input class="in num" name="otp" inputmode="numeric" maxlength="6"></label>`, (fd, f) => { if (fd.otp !== code) return fail(f, 'Codice errato.'); c.firma = { quando: T, metodo: 'OTP via SMS (a distanza)', img: '' }; logInvio(k.id, 'SMS', 'Codice OTP firma contratto', false); G.log(`ha raccolto la firma OTP di ${G.cliNome(k)} su ${c.num}`); refresh('Contratto firmato'); }, { ok: 'Verifica e firma' });
    };

    /* Check-in online: link al cliente, dati che tornano nel gestionale */
    function nuovoCheckin(c, auto) {
      let ck = X().checkin.find((x) => x.contr === c.id && x.stato === 'inviato');
      if (!ck) { ck = { token: Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(16).padStart(2, '0')).join(''), contr: c.id, cli: c.cli, stato: 'inviato', data: T }; X().checkin.unshift(ck); logInvio(c.cli, 'Email', 'Link check-in online', auto); }
      return ck;
    }
    const ckLink = (ck) => { const k = G.cli(ck.cli); const c = G.contr(ck.contr); return `${location.origin}${location.pathname.replace(/[^/]*$/, '')}checkin.html?t=${ck.token}&n=${encodeURIComponent(k.nome)}&c=${encodeURIComponent(c.num)}`; };
    A.checkinLink = (el) => {
      const c = G.contr(el.dataset.id); const k = G.cli(c.cli); const ck = nuovoCheckin(c); G.save(); const link = ckLink(ck);
      openModal('Check-in online', `<p class="muted">Il cliente compila dati, documento e patente dal telefono prima della consegna: in sede o a domicilio si fa solo la firma.</p><pre class="xml">${esc(link)}</pre><div class="btn-row"><button type="button" class="btn btn-line btn-sm" data-act="copia" data-t="${esc(link)}">Copia link</button><a class="btn btn-line btn-sm" target="_blank" rel="noopener" href="${waHref(k.tel)}?text=${encodeURIComponent(`Ciao ${k.nome}, completa qui il check-in online del noleggio ${c.num}: ${link}`)}">${I.wa}WhatsApp</a><a class="btn btn-line btn-sm" target="_blank" rel="noopener" href="${esc(link)}">Apri come il cliente</a></div><p class="muted small">Demo: i dati inseriti dal cliente arrivano qui se il link si apre in questo stesso browser.</p>`, () => { closeModal(); }, { ok: 'Fatto' });
    };
    function syncCheckin() {
      let m; try { m = JSON.parse(localStorage.getItem('lf-checkin') || '{}'); } catch (e) { m = {}; }
      let n = 0;
      X().checkin.filter((ck) => ck.stato === 'inviato' && m[ck.token]).forEach((ck) => {
        const d = m[ck.token]; const k = G.cli(ck.cli); if (!k) return;
        ['nome', 'cognome', 'cf', 'nascita', 'luogoNascita', 'cittadinanza', 'ind', 'cap', 'citta', 'docTipo', 'docNum', 'docRil', 'docScad', 'patNum', 'patRil', 'patScad', 'lingua'].forEach((f) => { if (d[f]) k[f] = f === 'cf' ? d[f].toUpperCase() : d[f]; });
        if (d.patScad) k.patenteScad = d.patScad;
        k.docs = 'attesa'; ck.stato = 'completato'; ck.completato = d.quando || T; n++;
        if (d.cond2 && d.cond2.nome) { const c = G.contr(ck.contr); c.cond2 = d.cond2; }
        G.S.log.unshift({ t: new Date().toISOString(), u: 'Cliente', m: `${G.cliNome(k)} ha completato il check-in online` });
      });
      if (n) { G.save(); return true; }
      return false;
    }
    addEventListener('focus', () => { if (G.user() && syncCheckin()) { renderNav(); renderView(true); G.toast('Nuovo check-in online ricevuto'); } });
    addEventListener('storage', (e) => { if (e.key === 'lf-checkin' && G.user() && syncCheckin()) { renderNav(); renderView(true); G.toast('Nuovo check-in online ricevuto'); } });

    /* ======================= PANNELLI: cliente ======================= */
    const o0k = OPEN.k;
    OPEN.k = (id, r) => {
      o0k(id, r); const k = G.cli(id); if (!k) return;
      const f = (n, l, t = 'text') => `<label class="fld"><span>${l}</span><input class="in" name="${n}" type="${t}" value="${esc(k[n] || '')}"></label>`;
      const ck = X().checkin.filter((x) => x.cli === k.id && x.stato === 'completato' && !x.visto);
      const fat = X().fatture.filter((x) => x.cli === k.id).slice(0, 6);
      const miss = cgErrori({ cli: k.id, veh: '', start: T }).filter((e) => e !== 'targa del veicolo');
      inject(
        (ck.length ? `<div class="note info px">Il cliente ha completato il check-in online il ${fmtDL(ck[0].completato)}: controlla dati e documenti. <button class="btn btn-ghost btn-sm" data-act="ckVisto" data-id="${k.id}">Segna come visto</button></div>` : '') +
        `<form class="sec px" data-cliplus="${k.id}"><h3>Dati per contratto, CaRGOS e fattura ${miss.length ? `<span class="pill bad" style="margin-left:6px;text-transform:none;letter-spacing:0">${miss.length} mancanti</span>` : '<span class="pill good" style="margin-left:6px;text-transform:none;letter-spacing:0">completi</span>'}</h3>
          ${miss.length ? `<p class="small" style="color:var(--bad);margin-bottom:8px">Mancano: ${esc(miss.join(', '))}</p>` : ''}
          <div class="grid2">${f('cf', 'Codice fiscale')}<label class="fld"><span>Sesso</span><select class="sel" name="sesso">${opt([['', '—'], ['M', 'M'], ['F', 'F']], k.sesso || '')}</select></label>${f('nascita', 'Data di nascita', 'date')}${f('luogoNascita', 'Luogo di nascita')}${f('cittadinanza', 'Cittadinanza')}${f('cap', 'CAP')}
          <label class="fld"><span>Documento</span><select class="sel" name="docTipo">${opt(['Carta d’identità elettronica', 'Carta d’identità cartacea', 'Passaporto', 'Patente (come documento)', 'Permesso di soggiorno'].map((x) => [x, x]), k.docTipo || 'Carta d’identità elettronica')}</select></label>${f('docNum', 'Numero documento')}${f('docRil', 'Rilasciato da')}${f('docScad', 'Scadenza documento', 'date')}${f('patNum', 'Numero patente')}${f('patRil', 'Patente rilasciata da')}${f('patScad', 'Scadenza patente', 'date')}
          <label class="fld"><span>Lingua per documenti e messaggi</span><select class="sel" name="lingua">${opt(Object.entries(LINGUE), k.lingua || 'it')}</select></label>
          ${k.tipo === 'azienda' ? `${f('sdi', 'Codice destinatario SDI')}${f('pec', 'PEC')}` : ''}</div>
          <div class="btn-row" style="margin-top:10px"><button class="btn btn-line btn-sm" type="submit">Salva dati</button><button class="btn btn-ghost btn-sm" type="button" data-act="mrz" data-id="${k.id}">${icon16(I.scan)}Leggi documento (MRZ)</button><button class="btn btn-ghost btn-sm" type="button" data-act="calcCf" data-id="${k.id}">Calcola codice fiscale</button></div>
          ${k.cf && !G.cfValido(k.cf) ? '<p class="small" style="color:var(--bad);margin-top:6px">Il codice fiscale non supera il controllo: la fattura verrebbe scartata.</p>' : ''}
        </form>` +
        (fat.length ? sec('Fatture', `<div class="list">${fat.map((x) => `<button class="li" data-open="f:${x.id}"><span class="li-m"><span class="li-t">${esc(x.num)}</span><span class="li-s">${fmtDL(x.data)} · ${esc(x.desc)}</span></span><span class="li-r"><b>${eur(x.imp, true)}</b>${pill('f', x.sdi)}</span></button>`).join('')}</div>`) : '') +
        sec('Documenti caricati', `<div class="list">${X().docs.filter((d) => d.cli === k.id).map((d) => `<div class="li"><span class="li-ico">${I.doc}</span><span class="li-m"><span class="li-t">${esc(d.nome)}</span><span class="li-s">${esc(d.tipo)} · ${Math.round(d.size / 1024)} KB · ${fmtDL(d.data)}</span></span></div>`).join('') || '<div class="empty" style="padding:8px 0">Nessun file.</div>'}</div><label class="btn btn-line btn-sm" style="cursor:pointer;margin-top:6px">${icon16(I.plus)}Carica foto o PDF<input type="file" hidden multiple accept="image/*,application/pdf" data-updoc="k:${k.id}"></label>`),
      );
    };
    A.ckVisto = (el) => { X().checkin.filter((x) => x.cli === el.dataset.id).forEach((x) => { x.visto = true; }); refresh('Check-in verificato'); };
    A.calcCf = (el) => { const k = G.cli(el.dataset.id); const frm = $(`[data-cliplus="${k.id}"]`); const fd = Object.fromEntries(new FormData(frm)); const bel = (U.plus.COMUNI[fd.luogoNascita] || [])[0]; if (!fd.nascita || !fd.sesso || !bel) return G.toast(!bel ? 'Luogo di nascita non in elenco: inserisci il codice a mano' : 'Servono data di nascita e sesso'); frm.cf.value = G.codiceFiscale(k.nome, k.cognome, fd.nascita, fd.sesso, bel); G.toast('Codice fiscale calcolato: salva per confermare'); };
    /* Lettura della zona MRZ di carta d’identità (3 righe) e passaporto (2 righe) */
    const mrzCk = (s) => { const w = [7, 3, 1]; let t = 0; [...s].forEach((ch, i) => { const v = ch === '<' ? 0 : /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 55; t += v * w[i % 3]; }); return String(t % 10); };
    const mrzData = (s, fut) => { const y = +s.slice(0, 2); const now = +T.slice(2, 4); const yy = fut ? 2000 + y : y > now ? 1900 + y : 2000 + y; return `${yy}-${s.slice(2, 4)}-${s.slice(4, 6)}`; };
    const NAZ = { ITA: 'Italiana', ROU: 'Rumena', ALB: 'Albanese', UKR: 'Ucraina', DEU: 'Tedesca', D: 'Tedesca', FRA: 'Francese', ESP: 'Spagnola', GBR: 'Britannica', USA: 'Statunitense', POL: 'Polacca', MAR: 'Marocchina' };
    G.parseMRZ = (txt) => {
      const L = txt.toUpperCase().split(/\s*\n\s*/).map((x) => x.replace(/\s/g, '')).filter((x) => x.length >= 28);
      if (L.length >= 3 && L[0].length === 30) { const [a, b, c] = L; const n = c.split('<<'); return { tipo: 'Carta d’identità elettronica', docNum: a.slice(5, 14).replace(/</g, ''), ok1: mrzCk(a.slice(5, 14)) === a[14], nascita: mrzData(b.slice(0, 6)), ok2: mrzCk(b.slice(0, 6)) === b[6], sesso: b[7], scad: mrzData(b.slice(8, 14), true), naz: b.slice(15, 18).replace(/</g, ''), cognome: n[0].replace(/</g, ' ').trim(), nome: (n[1] || '').replace(/</g, ' ').trim() }; }
      if (L.length >= 2 && L[0].length === 44) { const [a, b] = L; const n = a.slice(5).split('<<'); return { tipo: 'Passaporto', docNum: b.slice(0, 9).replace(/</g, ''), ok1: mrzCk(b.slice(0, 9)) === b[9], naz: b.slice(10, 13).replace(/</g, ''), nascita: mrzData(b.slice(13, 19)), ok2: mrzCk(b.slice(13, 19)) === b[19], sesso: b[20], scad: mrzData(b.slice(21, 27), true), cognome: n[0].replace(/</g, ' ').trim(), nome: (n[1] || '').replace(/</g, ' ').trim() }; }
      return null;
    };
    A.mrz = (el) => {
      const k = G.cli(el.dataset.id);
      openModal('Leggi documento (MRZ)', '<p class="muted">Copia le righe con i simboli &lt;&lt;&lt; in fondo alla carta d’identità elettronica (3 righe) o alla pagina foto del passaporto (2 righe), anche con l’app fotocamera del telefono che riconosce il testo.</p><textarea class="in mono" name="m" rows="4" placeholder="C&lt;ITACA12345AB0&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;"></textarea><div id="mrzr"></div>', (fd, f) => {
        const r = G.parseMRZ(fd.m || ''); if (!r) return fail(f, 'Righe MRZ non riconosciute: controlla di averle copiate tutte.');
        if (!r.ok1 || !r.ok2) return fail(f, 'Le cifre di controllo non tornano: c’è un errore di lettura.');
        Object.assign(k, { docTipo: r.tipo, docNum: r.docNum, docScad: r.scad, nascita: r.nascita, sesso: r.sesso === 'F' ? 'F' : 'M', cittadinanza: NAZ[r.naz] || k.cittadinanza || r.naz });
        if (!k.cognome || k.cognome === 'dal sito') k.cognome = r.cognome.replace(/\b\w/g, (x) => x).toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase());
        G.log(`ha letto il documento di ${G.cliNome(k)}`); refresh('Dati del documento inseriti');
      }, { ok: 'Leggi e compila', bind: (f) => f.m.addEventListener('input', () => { const r = G.parseMRZ(f.m.value); $('#mrzr', f).innerHTML = r ? `<div class="note ${r.ok1 && r.ok2 ? 'info' : 'bad'}">${esc(r.tipo)} n. <b>${esc(r.docNum)}</b> · ${esc(r.cognome)} ${esc(r.nome)} · nato/a il ${fmtDL(r.nascita)} · scade il ${fmtDL(r.scad)} · ${esc(NAZ[r.naz] || r.naz)} ${r.ok1 && r.ok2 ? '· controlli ok' : '· cifre di controllo errate'}</div>` : ''; }) });
    };

    /* ======================= PANNELLI: veicolo ======================= */
    const o0v = OPEN.v;
    OPEN.v = (id, r) => {
      o0v(id, r); const v = G.veh(id); if (!v) return; const a = G.model(v.auto);
      const g = X().gps[v.id]; const e = X().vendita.find((x) => x.veh === v.id); const cs = X().costi.filter((c) => c.veh === v.id).sort((x, y) => y.data.localeCompare(x.data));
      const ri = ricaviVeh(v), co = costiVeh(v); const dn = X().danni.filter((d) => d.veh === v.id).sort((x, y) => y.data.localeCompare(x.data));
      if (v.venduto) { inject(`<div class="note info px">Venduto il ${fmtDL(v.venduto.data)} a ${eur(v.venduto.prezzo)}. Non è più in flotta.</div>`); return; }
      inject(
        sec('Ciclo di vita', e ? `<button class="li" data-open="vd:${e.id}"><span class="li-ico">${I.recycle}</span><span class="li-m"><span class="li-t">${P.vd[e.stato][1]}</span><span class="li-s">valore stimato ${eur(e.valore)} · prezzo ${eur(e.prezzo)}</span></span></button>` : `<p class="muted small">In noleggio da ${Math.round(diff(v.imm || T, T) / 36.5) / 10} anni · valore residuo stimato <b style="color:var(--ink)">${eur(valoreResiduo(v))}</b></p><div class="btn-row" style="margin-top:6px"><button class="btn btn-line btn-sm" data-act="valuta" data-id="${v.id}">${icon16(I.recycle)}Valuta vendita o Second Life</button></div>`) +
        (v.arrivo ? '' : sec('Telematica', g ? `<dl class="kv"><dt>Posizione</dt><dd><a class="lnk" href="https://www.openstreetmap.org/?mlat=${g.lat}&mlon=${g.lng}#map=14/${g.lat}/${g.lng}" target="_blank" rel="noopener">${g.lat.toFixed(4)}, ${g.lng.toFixed(4)}</a> · ${new Date(g.agg).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</dd><dt>Carburante / carica</dt><dd>${g.carb}%</dd><dt>Motore</dt><dd>${g.blocco ? '<span class="pill bad">Bloccato</span>' : '<span class="pill good">Libero</span>'}</dd><dt>Portiere</dt><dd>${g.porte}</dd></dl><div class="btn-row" style="margin-top:8px"><button class="btn ${g.blocco ? 'btn-danger' : 'btn-line'} btn-sm" data-act="gpsBlocco" data-id="${v.id}">${icon16(I.lock)}${g.blocco ? 'Sblocca motore' : 'Blocca motore'}</button><button class="btn btn-line btn-sm" data-act="gpsPorte" data-id="${v.id}">${g.porte === 'chiuse' ? 'Apri portiere' : 'Chiudi portiere'}</button></div>` : `<p class="muted small">Nessun box GPS.</p><button class="btn btn-ghost btn-sm" data-act="gpsInstalla" data-id="${v.id}">Registra box telematico</button>`)) +
        (v.arrivo ? '' : sec('Danni', `${SAGOMA(dn.filter((d) => !d.riparato))}<div class="list" style="margin-top:6px">${dn.slice(0, 8).map((d, i) => `<div class="li"><span class="li-ico ${d.riparato ? 'good' : 'bad'}"><b>${i + 1}</b></span><span class="li-m"><span class="li-t">${esc(d.desc)}</span><span class="li-s">${fmtDL(d.data)} · ${d.fase === 'consegna' ? 'alla consegna' : d.fase === 'ritiro' ? 'alla riconsegna' : 'sinistro'}${d.riparato ? ' · riparato' : ''}</span></span>${d.riparato ? '' : `<button class="btn btn-ghost btn-sm" data-act="dnRip" data-id="${d.id}">Riparato</button>`}</div>`).join('') || '<div class="empty" style="padding:8px 0">Nessun danno registrato.</div>'}</div>`)) +
        (v.arrivo ? '' : sec('Costi e redditività', `<div class="kpis k3" style="margin:0 0 10px"><div class="kpi"><small>Ricavi</small><b>${eur(ri)}</b></div><div class="kpi"><small>Costi</small><b>${eur(co)}</b></div><div class="kpi"><small>Margine</small><b style="color:${ri - co < 0 ? 'var(--bad)' : 'var(--good)'}">${eur(ri - co)}</b></div></div><div class="list">${cs.slice(0, 6).map((c) => `<div class="li"><span class="li-m"><span class="li-t">${esc(c.voce)}</span><span class="li-s">${fmtDL(c.data)} · ${c.tipo === 'interno' ? 'costo interno' : 'costo esterno'}</span></span><span class="li-r"><b>${eur(c.imp)}</b></span></div>`).join('')}</div><button class="btn btn-ghost btn-sm" data-act="newCosto" data-id="${v.id}">${I.plus}Aggiungi costo</button><span class="muted small"> · officina inclusa nei costi</span>`)) +
        sec('Documenti del veicolo', `<div class="list">${X().docs.filter((d) => d.veh === v.id).map((d) => `<div class="li"><span class="li-ico">${I.doc}</span><span class="li-m"><span class="li-t">${esc(d.nome)}</span><span class="li-s">${esc(d.tipo)} · ${Math.round(d.size / 1024)} KB · ${fmtDL(d.data)}</span></span></div>`).join('') || '<div class="empty" style="padding:8px 0">Nessun file.</div>'}</div><label class="btn btn-line btn-sm" style="cursor:pointer;margin-top:6px">${icon16(I.plus)}Carica libretto, polizza, foto…<input type="file" hidden multiple accept="image/*,application/pdf" data-updoc="v:${v.id}"></label>`),
      );
      const dati = $$('.drawer .dr-b > .sec').find((s) => ($('h3', s) || {}).textContent === 'Dati'); if (dati) $('dl', dati).insertAdjacentHTML('beforeend', `<dt>Colore</dt><dd>${esc(v.colore || '—')}</dd><dt>Valore a nuovo</dt><dd>${eur(v.valoreAcq || 0)}</dd>`);
      if (slDi(v.id)) $('.drawer .dr-h > div').insertAdjacentHTML('beforeend', '<div style="margin-top:6px"><span class="pill good">Second Life · canone scontato</span></div>');
    };
    A.dnRip = (el) => { const d = X().danni.find((x) => x.id === el.dataset.id); d.riparato = T; refresh('Danno segnato come riparato'); };
    A.newCosto = (el) => openModal('Nuovo costo', `<div class="grid2"><label class="fld full"><span>Voce</span><input class="in" name="voce" list="voci" placeholder="Es. pneumatici, lavaggio, rata leasing"><datalist id="voci">${['Rata leasing', 'Assicurazione RCA + Kasko', 'Bollo', 'Pneumatici', 'Lavaggio e igienizzazione', 'Carburante', 'Trasferimento con bisarca', 'Telepass e pedaggi', 'Ricondizionamento'].map((x) => `<option value="${x}">`).join('')}</datalist></label><label class="fld"><span>Importo €</span><input class="in num" type="number" name="imp" min="0"></label><label class="fld"><span>Data</span><input class="in" type="date" name="data" value="${T}"></label><label class="fld"><span>Tipo</span><select class="sel" name="tipo">${opt([['esterno', 'Esterno (fornitore)'], ['interno', 'Interno (personale, mezzi)']])}</select></label></div>`, (fd, f) => { if (!fd.voce.trim() || !(+fd.imp > 0)) return fail(f, 'Servono voce e importo.'); X().costi.push({ id: G.uid('co'), veh: el.dataset.id, data: fd.data, voce: fd.voce.trim(), imp: +fd.imp, tipo: fd.tipo }); refresh('Costo registrato'); }, { ok: 'Aggiungi' });

    /* Officina: ordine di lavoro */
    const o0i = OPEN.i;
    OPEN.i = (id, r) => {
      o0i(id, r); const i = S().interventi.find((x) => x.id === id); if (!i) return; const v = G.veh(i.veh);
      const testo = `Ordine di lavoro TAM Rent\nVeicolo: ${G.vehNome(v)} targa ${v.targa}, telaio ${v.telaio || ''}, km ${num(v.km)}\nLavoro: ${i.tipo}\nDal ${fmtDL(i.apertura)}, pronto entro il ${fmtDL(i.fine)}\nNote: ${i.note || '—'}`;
      injectF(`<button class="btn btn-line" data-act="odl" data-id="${i.id}">${I.print}Ordine di lavoro</button><a class="btn btn-line" href="mailto:?subject=${encodeURIComponent(`Ordine di lavoro ${v.targa}`)}&body=${encodeURIComponent(testo)}">${I.mail}Invia all’officina</a>`);
    };
    A.odl = (el) => { const i = S().interventi.find((x) => x.id === el.dataset.id); const v = G.veh(i.veh); stampa(`Ordine di lavoro ${v.targa}`, `<h1>Ordine di lavoro</h1><p class="muted">${esc(X().azienda.rs)} · ${fmtDL(T)}</p><table><tr><th>Officina</th><td>${esc(i.officina)}</td></tr><tr><th>Veicolo</th><td>${esc(G.vehNome(v))} · targa ${esc(v.targa)} · telaio ${esc(v.telaio || '')}</td></tr><tr><th>Km</th><td>${num(v.km)}</td></tr><tr><th>Lavoro</th><td>${esc(i.tipo)}</td></tr><tr><th>Periodo</th><td>dal ${fmtDL(i.apertura)} · pronto entro il ${fmtDL(i.fine)}</td></tr><tr><th>Preventivo</th><td>${eur(i.costo)}</td></tr><tr><th>Note</th><td>${esc(i.note || '—')}</td></tr></table><div class="sig"><div>TAM Rent</div><div>Officina</div></div>`); };

    /* Richiesta: preventivo */
    const o0r = OPEN.r;
    OPEN.r = (id, r) => { o0r(id, r); injectF(`<button class="btn btn-line" data-act="newPrev" data-lead="${id}">${I.doc}Crea preventivo</button>`); };

    /* ======================= EVENTI GENERICI ======================= */
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.xs) { const v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; setPath(X(), t.dataset.xs, v); G.save(); G.toast('Salvato'); if (t.type === 'checkbox' || t.tagName === 'SELECT') { renderNav(); renderView(true); } return; }
      if (t.dataset.xe) { const [c, id, f] = t.dataset.xe.split(':'); const o = X()[c].find((x) => x.id === id); if (!o) return; o[f] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; G.save(); G.toast('Salvato'); return; }
      if (t.dataset.lang) { const be = X().be; const k = t.dataset.lang; be.lingue = t.checked ? [...new Set([...be.lingue, k])] : be.lingue.filter((x) => x !== k); if (!be.lingue.length) be.lingue = ['it']; G.save(); G.toast('Lingue aggiornate'); return; }
      if (t.dataset.perm) { const [r, k] = t.dataset.perm.split(':'); const p = X().permessi[r] || AREE.map((x) => x[0]); X().permessi[r] = t.checked ? [...new Set([...p, k])] : p.filter((x) => x !== k); G.save(); G.toast('Permessi aggiornati'); return; }
      if (t.dataset.vdsl) { const [id, f] = t.dataset.vdsl.split(':'); const e2 = X().vendita.find((x) => x.id === id); e2.sl = e2.sl || {}; e2.sl[f] = f === 'sconto' ? Math.max(0, Math.min(70, +t.value || 0)) : t.value; refresh('Second Life aggiornato'); return; }
      if (t.dataset.vdann) { const e2 = X().vendita.find((x) => x.id === t.dataset.vdann); e2.annuncio = t.checked; refresh(t.checked ? 'Annuncio pubblicato' : 'Annuncio ritirato'); return; }
      if (t.dataset.updoc) {
        const [ty, id] = t.dataset.updoc.split(':'); [...t.files].forEach((fl) => X().docs.push({ id: G.uid('d'), [ty === 'v' ? 'veh' : 'cli']: id, nome: fl.name, tipo: fl.type.includes('pdf') ? 'PDF' : 'Foto', size: fl.size, data: T }));
        refresh(`${t.files.length} file archiviati (demo: si salva solo il nome)`);
      }
    });
    document.addEventListener('submit', (e) => {
      const f = e.target;
      if (f.dataset.cliplus) {
        e.preventDefault(); const k = G.cli(f.dataset.cliplus); const fd = Object.fromEntries(new FormData(f));
        if (fd.cf && !G.cfValido(fd.cf) && (fd.cittadinanza || 'Italiana') === 'Italiana' && !confirm('Il codice fiscale non supera il controllo. Salvare lo stesso?')) return;
        Object.keys(fd).forEach((x) => { k[x] = x === 'cf' ? fd[x].trim().toUpperCase() : fd[x].trim(); }); if (fd.patScad) k.patenteScad = fd.patScad;
        X().cargos.invii.filter((s) => s.stato === 'errore').forEach((s) => { const c = G.contr(s.contr); if (c && c.cli === k.id) s.stato = 'da inviare'; });
        G.log(`ha completato i dati di ${G.cliNome(k)}`); refresh(cgErrori({ cli: k.id, veh: '', start: T }).filter((x) => x !== 'targa del veicolo').length ? 'Salvato, mancano ancora dei dati' : 'Dati completi: pronti per CaRGOS e fattura');
      }
      if (f.dataset.vdform) { e.preventDefault(); const e2 = X().vendita.find((x) => x.id === f.dataset.vdform); const fd = Object.fromEntries(new FormData(f)); Object.assign(e2, { valore: +fd.valore || 0, ricond: +fd.ricond || 0, prezzo: +fd.prezzo || 0, canale: fd.canale, note: fd.note }); refresh('Valutazione salvata'); }
      if (f.dataset.msgform) {
        e.preventDefault(); const fd = Object.fromEntries(new FormData(f)); const k = G.cli(fd.cli); if (!k || !fd.testo.trim()) return G.toast('Scegli il cliente e scrivi il messaggio');
        logInvio(k.id, fd.canale, fd.tpl === 'libero' ? 'Messaggio' : { consegna: 'Promemoria consegna', ritiro: 'Promemoria riconsegna', nps: 'Richiesta di gradimento' }[fd.tpl], false); G.save();
        if (fd.canale === 'WhatsApp') window.open(`${waHref(k.tel)}?text=${encodeURIComponent(fd.testo)}`, '_blank', 'noopener');
        else if (fd.canale === 'Email') location.href = `mailto:${encodeURIComponent(k.email)}?subject=${encodeURIComponent('TAM Rent')}&body=${encodeURIComponent(fd.testo)}`;
        else location.href = `sms:${encodeURIComponent(k.tel)}?&body=${encodeURIComponent(fd.testo)}`;
        G.toast('Messaggio registrato');
      }
    });
    document.addEventListener('change', (e) => {
      const f = e.target.closest('[data-msgform]'); if (!f || !['tpl', 'cli'].includes(e.target.name)) return;
      const k = G.cli(f.cli.value); if (!k || f.tpl.value === 'libero') return;
      const c = S().contratti.filter((x) => x.cli === k.id && x.stato !== 'annullato').sort((a, b) => b.start.localeCompare(a.start))[0];
      if (!c && f.tpl.value !== 'nps') { f.testo.value = ''; return G.toast('Il cliente non ha contratti'); }
      f.testo.value = msg(k, f.tpl.value, c);
    });

    /* Avvio: dati pronti, check-in arrivati */
    X(); syncCheckin();
  });
})();
