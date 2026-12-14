/* TAM Rent — Gestionale, moduli aggiuntivi:
   CaRGOS (Polizia di Stato), fatturazione elettronica, extra e coperture, stagionalità, franchigie e depositi,
   booking engine, broker e partner, API, comunicazioni automatiche e NPS, report e revenue management,
   telematica e chiavi, danni su sagoma, costi e documenti dei veicoli, firma digitale, check-in online,
   lettura documenti (MRZ) e verbali, preventivi, permessi per ruolo, vendita usato e Second Life.
   Demo: tutto resta nel browser come il resto del gestionale. */
(function () {
  G.plugins = G.plugins || [];
  G.plugins.push((U) => {
    const { I, P, sv, pill, targa, vehCell, t2, ini, waHref, periodo, durata, UI, list, renderList, V, OPEN, A, ROUTES, FAB, FAB_L, UNDOABLE, TODO_X, PREN_X, CHECK_X, AFTER,
      head, openDrawer, openModal, closeModal, drH, fail, refresh, opt, cliOpts, contactBtns, quote, renderView, contratti, veicoli, pagamenti, setCur } = U;
    const { esc, eur, fmtD, fmtDL, T, addD, addM, diff, num } = G;
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const S = () => G.S;
    const r2 = (n) => Math.round(n * 100) / 100;
    const f2 = (n) => r2(n).toFixed(2);
    const today = () => new Date().toISOString();

    /* Icone in più */
    Object.assign(I, {
      police: sv('<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>'),
      invoice: sv('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>'),
      recycle: sv('<path d="M7 19H4.5a1.8 1.8 0 0 1-1.5-2.7L5.5 12M14 5.6 12.6 3.2a1.8 1.8 0 0 0-3.1 0L7.3 7M17 19h2.5a1.8 1.8 0 0 0 1.5-2.7L18.7 13"/><path d="m4 9 1.5 3L9 11M14 3l-1.4 2.6L15.5 7M14 22l-2.5-3 2.5-2.5M11.5 19H17"/>'),
      chart: sv('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
      globe: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'),
      chat: sv('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
      gps: sv('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>'),
      lock: sv('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
      pen: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
      print: sv('<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>'),
      scan: sv('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>'),
      link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
      card: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'),
      star: sv('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    });

    /* Etichette di stato nuove */
    Object.assign(P, {
      cg: { 'da inviare': ['warn', 'Da inviare'], inviata: ['good', 'Inviata'], errore: ['bad', 'Dati mancanti'], annullata: ['', 'Annullata'] },
      f: { 'da inviare': ['warn', 'Da inviare allo SdI'], inviata: ['info', 'Inviata, in attesa'], consegnata: ['good', 'Consegnata'], scartata: ['bad', 'Scartata'] },
      vd: { valutare: ['info', 'Da valutare'], ricondizionamento: ['warn', 'In ricondizionamento'], 'in vendita': ['warn', 'In vendita'], trattativa: ['info', 'In trattativa'], 'second life': ['good', 'Second Life'], venduto: ['good', 'Venduto'] },
      pr: { bozza: ['', 'Bozza'], inviato: ['info', 'Inviato'], accettato: ['good', 'Accettato'], scaduto: ['bad', 'Scaduto'] },
    });
    P.v.vendita = ['warn', 'Defleet / vendita'];

    /* ======================= DATI ======================= */
    let sd = 4242;
    const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const chance = (p) => rnd() < p;

    /* Codice fiscale vero (con carattere di controllo) */
    const COMUNI = { Roma: ['H501', 'RM', '00100'], Napoli: ['F839', 'NA', '80100'], Caserta: ['B963', 'CE', '81100'], Benevento: ['A783', 'BN', '82100'], Milano: ['F205', 'MI', '20100'], Avellino: ['A509', 'AV', '83100'], Salerno: ['H703', 'SA', '84100'], Marcianise: ['E932', 'CE', '81025'], Aversa: ['A512', 'CE', '81031'], Montesarchio: ['F636', 'BN', '82016'], Tivoli: ['L182', 'RM', '00019'], Fiumicino: ['M297', 'RM', '00054'], Guidonia: ['E263', 'RM', '00012'], Maddaloni: ['E791', 'CE', '81024'], 'Telese Terme': ['L086', 'BN', '82037'], 'San Giorgio del Sannio': ['H894', 'BN', '82018'], 'Santa Maria C.V.': ['I233', 'CE', '81055'] };
    const ESTERI = [['Bucarest (Romania)', 'Z129', 'Rumena'], ['Tirana (Albania)', 'Z100', 'Albanese'], ['Kiev (Ucraina)', 'Z138', 'Ucraina'], ['Monaco di Baviera (Germania)', 'Z112', 'Tedesca'], ['Londra (Regno Unito)', 'Z114', 'Britannica']];
    const cfCons = (s) => s.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').replace(/[AEIOU]/g, '');
    const cfVow = (s) => s.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').replace(/[^AEIOU]/g, '');
    const ODD = { 0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21, A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18, N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23 };
    const cfCheck = (s15) => { let t = 0; [...s15].forEach((ch, i) => { t += i % 2 === 0 ? ODD[ch] : /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 65; }); return String.fromCharCode(65 + (t % 26)); };
    G.codiceFiscale = (nome, cognome, nascita, sesso, belfiore) => {
      const c = cfCons(cognome), v = cfVow(cognome); const a = (c + v + 'XXX').slice(0, 3);
      const cn = cfCons(nome), vn = cfVow(nome); const b = cn.length >= 4 ? cn[0] + cn[2] + cn[3] : (cn + vn + 'XXX').slice(0, 3);
      const d = G.parse(nascita); const day = d.getDate() + (sesso === 'F' ? 40 : 0);
      const s15 = a + b + String(d.getFullYear()).slice(2) + 'ABCDEHLMPRST'[d.getMonth()] + String(day).padStart(2, '0') + belfiore;
      return s15 + cfCheck(s15);
    };
    G.cfValido = (cf) => { cf = String(cf || '').toUpperCase(); return /^[A-Z]{6}[\dLMNPQRSTUV]{2}[ABCDEHLMPRST][\dLMNPQRSTUV]{2}[A-Z][\dLMNPQRSTUV]{3}[A-Z]$/.test(cf) && cfCheck(cf.slice(0, 15)) === cf[15]; };
    const FEMM = new Set(['Giulia', 'Francesca', 'Chiara', 'Sara', 'Valentina', 'Martina', 'Federica', 'Elena', 'Anna', 'Laura', 'Serena', 'Alessia', 'Ilaria', 'Rosa']);
    const alnum = (n) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'[int(0, 32)]).join('');
    const LINGUE = { it: 'Italiano', en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', pt: 'Português', el: 'Ελληνικά' };
    const COLORI = ['Bianco', 'Nero', 'Grigio scuro', 'Grigio chiaro', 'Blu', 'Rosso', 'Argento', 'Verde scuro'];
    const valoreNuovo = (a) => Math.round(((a.prezzi.lungo || a.prezzi.medio * 0.8 || 400) * 58) / 500) * 500;

    function datiPersona(k, seedi) {
      const sesso = FEMM.has(k.nome) ? 'F' : 'M';
      const nascita = G.ymd(new Date(int(1956, 2004), int(0, 11), int(1, 28)));
      const estero = chance(0.08) ? pick(ESTERI) : null;
      const luogo = estero ? estero[0] : chance(0.55) ? (COMUNI[k.citta] ? k.citta : 'Roma') : pick(Object.keys(COMUNI));
      const bel = estero ? estero[1] : (COMUNI[luogo] || COMUNI.Roma)[0];
      const passaporto = !!estero && chance(0.5);
      Object.assign(k, {
        sesso, nascita, luogoNascita: luogo, cittadinanza: estero ? estero[2] : 'Italiana', cf: G.codiceFiscale(k.nome, k.cognome, nascita, sesso, bel),
        docTipo: passaporto ? 'Passaporto' : 'Carta d’identità elettronica', docNum: passaporto ? 'YA' + int(1000000, 9999999) : 'CA' + int(10000, 99999) + alnum(2),
        docRil: passaporto ? 'Questura di ' + G.sedeNome(k.sede) : 'Comune di ' + (COMUNI[k.citta] ? k.citta : G.sedeNome(k.sede)), docScad: addD(T, int(200, 3400)),
        patNum: (COMUNI[k.citta] ? COMUNI[k.citta][1] : 'RM') + int(1000000, 9999999) + alnum(1), patRil: 'MIT-UCO', patScad: k.patenteScad || addD(T, int(200, 3000)),
        lingua: estero && chance(0.6) ? pick(['en', 'de', 'fr', 'es']) : 'it', cap: (COMUNI[k.citta] || COMUNI.Roma)[2], prov: (COMUNI[k.citta] || COMUNI.Roma)[1],
      });
      if (seedi % 13 === 5) k.docNum = '';
      if (seedi % 17 === 8) k.luogoNascita = '';
      if (k.tipo === 'azienda') { k.sdi = alnum(7); k.pec = `${(k.rs || 'azienda').toLowerCase().replace(/[^a-z]/g, '').slice(0, 14)}@pec.it`; }
    }

    function seedX() {
      sd = 4242;
      const x = {
        v: 1,
        azienda: { rs: 'TAM Rent S.r.l.', piva: '', cf: '', ind: 'Via di esempio 1', cap: '00100', comune: 'Roma', prov: 'RM', regime: 'RF01', email: 'amministrazione@tamrent.it', sdiIn: '', iban: '' },
        cargos: { quando: 'stipula', auto: true, utente: '', agenzia: 'TAM Rent S.r.l.', codice: '', invii: [], registro: [] },
        fatt: { auto: true, prossimo: {}, progressivo: 1 },
        fatture: [],
        extra: [
          { id: 'x1', nome: 'Secondo conducente', prezzo: 8, unita: 'giorno', attivo: true, cond2: true },
          { id: 'x2', nome: 'Seggiolino bambino', prezzo: 6, unita: 'giorno', attivo: true },
          { id: 'x3', nome: 'Navigatore / hotspot Wi-Fi', prezzo: 5, unita: 'giorno', attivo: true },
          { id: 'x4', nome: 'Catene da neve', prezzo: 25, unita: 'noleggio', attivo: true },
          { id: 'x5', nome: 'Pieno prepagato', prezzo: 70, unita: 'noleggio', attivo: true },
          { id: 'x6', nome: 'Km illimitati', prezzo: 12, unita: 'giorno', attivo: true },
          { id: 'x7', nome: 'Consegna fuori orario (20:00–8:00)', prezzo: 30, unita: 'noleggio', attivo: true },
          { id: 'x8', nome: 'Pneumatici e cristalli protetti', prezzo: 4, unita: 'giorno', attivo: true },
        ],
        coperture: [
          { id: 'base', nome: 'Base (franchigia standard)', prezzo: 0, perc: 1 },
          { id: 'ridotta', nome: 'Riduzione franchigia (−70%)', prezzo: 9, perc: 0.3 },
          { id: 'zero', nome: 'Kasko zero franchigia', prezzo: 16, perc: 0 },
        ],
        stagioni: [
          { id: 'st1', nome: 'Natale e Capodanno', dal: '2026-12-20', al: '2027-01-06', perc: 15 },
          { id: 'st2', nome: 'Pasqua', dal: '2027-03-25', al: '2027-04-05', perc: 10 },
          { id: 'st3', nome: 'Alta stagione estiva', dal: '2027-07-01', al: '2027-08-31', perc: 20 },
          { id: 'st4', nome: 'Bassa stagione', dal: '2027-01-07', al: '2027-02-28', perc: -10 },
        ],
        franchigie: {},
        kmListino: {},
        stop: [{ id: 'ss1', cat: 'suv', dal: addD(T, 6), al: addD(T, 12), tipo: 'stop', nota: 'Unità riservate a un cliente aziendale' }],
        be: { online: true, lingue: ['it', 'en'], ospite: true, registrazione: true, rapido: true, dalle: '08:00', alle: '20:00', fuoriOrario: 30, anticipoOre: 12, minGiorni: 1, upgrade: true, upsell: true, deposito: true },
        canali: [
          { id: 'ch1', nome: 'Sito TAM Rent (booking engine)', tipo: 'Diretto', attivo: true, comm: 0 },
          { id: 'ch2', nome: 'App clienti (iOS / Android)', tipo: 'Diretto', attivo: true, comm: 0 },
          { id: 'ch3', nome: 'Rentalcars.com', tipo: 'Broker', attivo: false, comm: 18 },
          { id: 'ch4', nome: 'DiscoverCars', tipo: 'Broker', attivo: false, comm: 15 },
          { id: 'ch5', nome: 'Booking.com Cars', tipo: 'OTA', attivo: false, comm: 20 },
          { id: 'ch6', nome: 'Expedia Cars', tipo: 'OTA', attivo: false, comm: 20 },
        ],
        partner: [
          { id: 'pt1', nome: 'Hotel Villa Reale (Caserta)', tipo: 'Hotel', codice: 'VREALE', comm: 10, email: 'booking@example.com' },
          { id: 'pt2', nome: 'Agenzia Viaggi Sannio Tour', tipo: 'Agenzia viaggi', codice: 'SANNIOT', comm: 8, email: 'info@example.com' },
          { id: 'pt3', nome: 'Concessionaria Appia Motori', tipo: 'Concessionaria', codice: 'APPIAM', comm: 6, email: 'service@example.com' },
          { id: 'pt4', nome: 'B&B Roma Prati', tipo: 'Struttura ricettiva', codice: 'RPRATI', comm: 10, email: 'ciao@example.com' },
        ],
        api: { keys: [{ id: 'ak1', nome: 'Sito web', key: 'tam_live_' + alnum(24).toLowerCase(), creata: addD(T, -60) }], hooks: [{ id: 'wh1', url: 'https://example.com/webhook/tamrent', eventi: ['prenotazione.creata', 'contratto.chiuso'] }] },
        auto: [
          { id: 'a1', nome: 'Promemoria consegna', desc: '24 ore prima della consegna: ora, luogo, documenti da preparare', canali: ['email', 'whatsapp'], attivo: true, inviati: 0 },
          { id: 'a2', nome: 'Promemoria riconsegna', desc: '24 ore prima della fine del noleggio', canali: ['email', 'whatsapp'], attivo: true, inviati: 0 },
          { id: 'a3', nome: 'Sollecito pagamento', desc: '3 e 10 giorni dopo una rata scaduta (recupero crediti)', canali: ['email', 'sms'], attivo: true, inviati: 0 },
          { id: 'a4', nome: 'Check-in online', desc: 'Alla conferma: link per caricare documenti e dati prima della consegna', canali: ['email', 'whatsapp'], attivo: true, inviati: 0 },
          { id: 'a5', nome: 'Questionario di gradimento (NPS)', desc: 'Il giorno dopo la riconsegna', canali: ['email'], attivo: true, inviati: 0 },
          { id: 'a6', nome: 'Patente in scadenza', desc: '30 giorni prima della scadenza della patente del cliente', canali: ['email'], attivo: false, inviati: 0 },
          { id: 'a7', nome: 'Rinnovo lungo termine', desc: '90 giorni prima della fine: proposta di rinnovo o di riscatto', canali: ['email', 'whatsapp'], attivo: true, inviati: 0 },
        ],
        tpl: {},
        invii: [], nps: [], costi: [], docs: [], danni: [], gps: {}, vendita: [], preventivi: [], checkin: [],
        permessi: {
          'Amministratore': null,
          'Responsabile sede': ['dashboard', 'contratti', 'planning', 'consegne', 'flotta', 'telematica', 'clienti', 'richieste', 'cargos', 'pagamenti', 'fatture', 'officina', 'multe', 'listino', 'vendita', 'canali', 'comunicazioni', 'report'],
          'Consulente': ['dashboard', 'contratti', 'planning', 'consegne', 'flotta', 'clienti', 'richieste', 'cargos', 'pagamenti', 'listino', 'comunicazioni'],
          'Amministrazione': ['dashboard', 'contratti', 'clienti', 'cargos', 'pagamenti', 'fatture', 'multe', 'report', 'vendita'],
          'Driver': ['dashboard', 'contratti', 'planning', 'consegne', 'flotta', 'telematica'],
        },
        dyn: { attivo: false, min: -15, max: 20 },
      };
      LF.categorie.forEach((c) => { x.franchigie[c.id] = { franchigia: { citycar: 600, utilitaria: 700, berlina: 900, suv: 1200, premium: 1800, furgone: 1200, elettrica: 1000, moto: 500 }[c.id] || 900, deposito: { premium: 800, suv: 500, furgone: 500 }[c.id] || 300, kmExtra: { premium: 0.45, suv: 0.3 }[c.id] || 0.25 }; x.kmListino[c.id] = { premium: 0.55, suv: 0.4, furgone: 0.38 }[c.id] || 0.29; });
      x.tpl = { contratto: TPL_CONTRATTO };
      G.S.x = x;
      /* Id dei pagamenti generati nello stesso millisecondo: li rendo unici, servono a fatture e incassi */
      const visti = new Set(); S().pagamenti.forEach((p, i) => { if (visti.has(p.id)) p.id = `${p.id}-${i.toString(36)}`; visti.add(p.id); });

      /* Clienti: dati per contratto, CaRGOS e fattura */
      S().clienti.forEach((k, i) => { if (!k.cf) datiPersona(k, i); });
      /* Veicoli: colore, valore, telematica */
      const POS = { roma: [41.9, 12.49], caserta: [41.073, 14.333], benevento: [41.13, 14.78] };
      S().veicoli.forEach((v) => {
        const a = G.model(v.auto);
        v.colore = v.colore || pick(COLORI); v.valoreAcq = v.valoreAcq || valoreNuovo(a);
        if (!v.arrivo && chance(0.75)) { const p = POS[v.sede] || POS.roma; const away = G.vehStato(v) === 'noleggiato'; x.gps[v.id] = { lat: r2(p[0] + (rnd() - 0.5) * (away ? 0.6 : 0.03)) , lng: r2(p[1] + (rnd() - 0.5) * (away ? 0.8 : 0.03)), agg: new Date(Date.now() - int(1, 90) * 60000).toISOString(), blocco: false, porte: 'chiuse', carb: int(15, 100), mov: away && chance(0.3) }; }
        if (!v.arrivo) {
          const anni = Math.max(1, Math.round(diff(v.imm, T) / 365));
          x.costi.push({ id: G.uid('co'), veh: v.id, data: v.imm, voce: 'Acquisto / anticipo', imp: Math.round(v.valoreAcq * 0.2), tipo: 'esterno' });
          for (let y = 0; y < anni; y++) x.costi.push({ id: G.uid('co'), veh: v.id, data: addM(v.imm, y * 12), voce: 'Assicurazione RCA + Kasko', imp: int(700, 1400), tipo: 'esterno' });
          x.costi.push({ id: G.uid('co'), veh: v.id, data: addD(T, -int(20, 300)), voce: 'Lavaggio e igienizzazione', imp: int(80, 260), tipo: 'interno' });
          if (chance(0.5)) x.docs.push({ id: G.uid('d'), veh: v.id, nome: `Libretto ${v.targa}.pdf`, tipo: 'Libretto', size: int(180, 900) * 1024, data: v.imm });
          if (chance(0.5)) x.docs.push({ id: G.uid('d'), veh: v.id, nome: `Polizza ${v.targa}.pdf`, tipo: 'Assicurazione', size: int(120, 600) * 1024, data: addD(T, -int(10, 200)) });
        }
      });
      /* Danni sulla sagoma dai sinistri esistenti */
      S().sinistri.forEach((s) => x.danni.push({ id: G.uid('dn'), veh: s.veh, contr: s.contr, x: int(40, 320), y: int(30, 130), desc: s.desc, data: s.data, fase: 'sinistro' }));

      /* Contratti: extra, coperture, firma, deposito */
      S().contratti.forEach((c, i) => {
        if (!['annullato'].includes(c.stato)) {
          c.extras = c.extras || (chance(0.35) ? [pick(x.extra).id] : []);
          c.cop = c.cop || (c.tipo === 'breve' ? pick(['base', 'base', 'ridotta', 'zero']) : 'zero');
          if (['attivo', 'chiuso'].includes(c.stato)) c.firma = c.firma || { quando: c.start, metodo: pick(['Firma su tablet', 'OTP via SMS']) };
          if (c.tipo === 'breve' && c.stato === 'attivo') c.deposito = { imp: x.franchigie[G.model(G.veh(c.veh).auto).categoria].deposito, stato: 'bloccato', quando: c.start };
          if (i % 9 === 2) { const pt = pick(x.partner); c.partner = pt.id; }
        }
      });

      /* CaRGOS: schede già inviate per i contratti recenti */
      S().contratti.filter((c) => c.stato === 'attivo' || (['confermata', 'chiuso'].includes(c.stato) && c.start >= addD(T, -75))).forEach((c) => {
        const err = c.stato === 'confermata' ? cgErrori(c) : [];
        const st = err.length ? 'errore' : c.stato === 'confermata' && chance(0.4) ? 'da inviare' : 'inviata';
        x.cargos.invii.push({ id: G.uid('cg'), contr: c.id, stato: st, creata: c.creato, inviata: st === 'inviata' ? (c.creato < c.start ? c.creato : c.start) : null, prot: st === 'inviata' ? protocollo() : '', errori: err, tentativi: st === 'errore' ? 1 : st === 'inviata' ? 1 : 0 });
        if (st === 'errore') x.cargos.registro.push({ t: new Date(G.parse(c.creato).getTime() + 3600000 * 10).toISOString(), liv: 'errore', m: `${c.num}: ${err.join(', ')}` });
      });
      x.cargos.registro.push({ t: new Date(Date.now() - 86400000 * 2).toISOString(), liv: 'avviso', m: 'Connessione al servizio lenta: 2 invii ritentati automaticamente' });

      /* Fatture per i pagamenti incassati negli ultimi 3 mesi */
      S().pagamenti.filter((p) => p.stato === 'pagato' && p.pagatoIl >= addD(T, -90)).sort((a, b) => a.pagatoIl.localeCompare(b.pagatoIl)).forEach((p, i, arr) => {
        const f = nuovaFattura(p, true); if (!f) return;
        f.sdi = i > arr.length - 4 ? 'da inviare' : i === 7 || i === 61 ? 'scartata' : i > arr.length - 9 ? 'inviata' : 'consegnata';
        if (f.sdi === 'scartata') f.scarto = '00305 · IdFiscaleIVA del cessionario non valido';
      });

      /* Comunicazioni e NPS sullo storico */
      const chiusi = S().contratti.filter((c) => c.stato === 'chiuso').sort((a, b) => b.end.localeCompare(a.end)).slice(0, 60);
      const COMM = ['Ottimo servizio, consegna puntuale a casa', 'Auto pulitissima', 'Tutto online, comodissimo', 'Un po’ di attesa al telefono', 'Prezzo giusto', 'Driver gentilissimo', 'Avrei voluto più scelta di SUV', 'Lo riprenderò per le vacanze', '', '', ''];
      chiusi.forEach((c, i) => { if (i % 3 !== 2) x.nps.push({ id: G.uid('n'), contr: c.id, cli: c.cli, voto: pick([10, 10, 9, 9, 9, 8, 8, 7, 10, 6, 9, 4]), commento: pick(COMM), data: addD(c.end, 1) }); });
      x.auto.forEach((a) => { a.inviati = int(40, 400); });
      chiusi.slice(0, 14).forEach((c, i) => { const k = G.cli(c.cli); x.invii.push({ t: new Date(G.parse(addD(c.end, -1)).getTime() + 9 * 3600000).toISOString(), cli: c.cli, canale: i % 2 ? 'WhatsApp' : 'Email', ogg: 'Promemoria riconsegna', auto: true, a: k ? k.lingua : 'it' }); });

      /* Vendita usato e Second Life: candidati e pipeline */
      const cand = S().veicoli.filter((v) => !v.arrivo && (diff(v.imm, T) > 365 * 3.2 || v.km > 85000)).slice(0, 9);
      const STATI = ['valutare', 'valutare', 'ricondizionamento', 'in vendita', 'trattativa', 'second life', 'second life', 'venduto', 'in vendita'];
      cand.forEach((v, i) => {
        if (G.vehStato(v) === 'noleggiato' && !['valutare', 'second life'].includes(STATI[i])) return;
        const st = STATI[i]; const val = valoreResiduo(v);
        const e = { id: G.uid('vd'), veh: v.id, stato: st, creata: addD(T, -int(5, 60)), valore: val, prezzo: Math.round(val * 1.12 / 100) * 100, ricond: st === 'valutare' ? 0 : int(250, 1400), canale: st === 'second life' ? 'second-life' : pick(['privato', 'commerciante', 'asta']), annuncio: ['in vendita', 'trattativa'].includes(st), acquirente: '', note: '', sl: st === 'second life' ? { formula: pick(['usato', 'riscatto']), sconto: pick([25, 30, 35]) } : null };
        if (st === 'venduto') { const k = pick(S().clienti.filter((c) => c.tipo === 'privato')); e.acquirente = k.id; e.venduto = { data: addD(T, -int(3, 20)), prezzo: e.prezzo - 300 }; v.venduto = e.venduto; }
        x.vendita.push(e);
      });

      /* Preventivi */
      S().richieste.filter((r) => r.stato === 'preventivo').forEach((r) => {
        const a = G.model(r.auto); if (!a || a.arrivo) return; const len = r.tipo === 'breve' ? 5 : r.tipo === 'medio' ? 6 : 36;
        const unit = G.prezzo(a, r.tipo);
        x.preventivi.push({ id: G.uid('pv'), num: `PV-${T.slice(0, 4)}-${int(1000, 9999)}`, lead: r.id, cli: '', nome: r.azienda || r.nome, auto: a.id, tipo: r.tipo, len, extras: [], cop: 'zero', unit, tot: unit * len, data: addD(T, -int(1, 8)), scade: addD(T, int(2, 12)), stato: 'inviato', start: addD(T, int(5, 20)) });
      });
      G.save();
      return x;
    }
    const X = () => G.S.x || seedX();
    const r0 = G.reset; G.reset = () => { r0(); seedX(); };

    /* Il noleggio online porta con sé codice fiscale e data di nascita */
    (function datiDalSito() {
      let o; try { o = JSON.parse(localStorage.getItem('lf-ordine') || 'null'); } catch (e) { o = null; }
      if (!o || !o.d || !o.d.cf) return;
      const k = S().clienti.find((c) => o.d.email && c.email === o.d.email); if (!k || k.cf) return;
      const cf = o.d.cf.toUpperCase(); const m = 'ABCDEHLMPRST'.indexOf(cf[8]); const dd = +cf.slice(9, 11);
      Object.assign(k, { cf, sesso: dd > 40 ? 'F' : 'M', nascita: o.d.nascita || '', cap: o.d.cap || '', lingua: 'it', cittadinanza: 'Italiana' });
      if (m < 0) delete k.sesso;
      G.save();
    })();

    function valoreResiduo(v) {
      const anni = Math.max(0, diff(v.imm, T) / 365);
      const base = v.valoreAcq || valoreNuovo(G.model(v.auto));
      return Math.max(1500, Math.round(base * Math.pow(0.84, anni) * (1 - Math.min(0.35, v.km / 400000)) / 100) * 100);
    }

    /* ======================= CaRGOS ======================= */
    const protocollo = () => `CG${T.replace(/-/g, '').slice(2)}${String(int(100000, 999999))}`;
    const conducente = (c) => G.cli(c.cli);
    function cgErrori(c) {
      const k = conducente(c); const v = G.veh(c.veh); const e = [];
      if (!k) return ['cliente mancante'];
      const need = [['cognome', 'cognome'], ['nome', 'nome'], ['nascita', 'data di nascita'], ['luogoNascita', 'luogo di nascita'], ['cittadinanza', 'cittadinanza'], ['ind', 'indirizzo di residenza'], ['citta', 'comune di residenza'], ['docTipo', 'tipo documento'], ['docNum', 'numero documento'], ['docRil', 'ente di rilascio documento'], ['patNum', 'numero patente'], ['patRil', 'rilascio patente']];
      need.forEach(([f, l]) => { if (!String(k[f] || '').trim()) e.push(l); });
      if (k.cf && !G.cfValido(k.cf) && (k.cittadinanza || 'Italiana') === 'Italiana') e.push('codice fiscale non valido');
      if (k.patScad && k.patScad < c.start) e.push('patente scaduta alla data del noleggio');
      if (!v || !v.targa) e.push('targa del veicolo');
      if (c.cond2) { ['cognome', 'nome', 'nascita', 'patNum'].forEach((f) => { if (!String(c.cond2[f] || '').trim()) e.push(`secondo conducente: ${f === 'patNum' ? 'patente' : f === 'nascita' ? 'data di nascita' : f}`); }); }
      return e;
    }
    const cgDi = (cid) => X().cargos.invii.filter((s) => s.contr === cid).sort((a, b) => (b.creata || '').localeCompare(a.creata || ''))[0];
    function cgCrea(c) {
      let s = cgDi(c.id);
      if (s && s.stato !== 'annullata') return s;
      s = { id: G.uid('cg'), contr: c.id, stato: 'da inviare', creata: T, inviata: null, prot: '', errori: [], tentativi: 0 };
      X().cargos.invii.unshift(s); return s;
    }
    function cgInvia(s) {
      const c = G.contr(s.contr); s.errori = cgErrori(c); s.tentativi++;
      if (s.errori.length) { s.stato = 'errore'; X().cargos.registro.unshift({ t: today(), liv: 'errore', m: `${c.num}: ${s.errori.join(', ')}` }); return false; }
      s.stato = 'inviata'; s.inviata = T; s.prot = protocollo();
      X().cargos.registro.unshift({ t: today(), liv: 'ok', m: `${c.num}: scheda trasmessa, ricevuta ${s.prot}` });
      return true;
    }
    G.on('conferma', (c) => { if (X().cargos.quando === 'stipula') { const s = cgCrea(c); if (X().cargos.auto) cgInvia(s); } });
    G.on('nuovo', (c) => { if (c.stato === 'confermata' && X().cargos.quando === 'stipula') { const s = cgCrea(c); if (X().cargos.auto) cgInvia(s); } });
    G.on('annulla', (c) => { const s = cgDi(c.id); if (s && s.stato !== 'annullata') { s.stato = 'annullata'; X().cargos.registro.unshift({ t: today(), liv: 'avviso', m: `${c.num}: contratto annullato, scheda annullata` }); } });
    const cgRichiesti = () => contratti().filter((c) => c.stato === 'confermata' && c.start <= addD(T, 14));
    const cgMancanti = () => cgRichiesti().filter((c) => { const s = cgDi(c.id); return !s || s.stato !== 'inviata'; });

    const cgRecord = (s) => {
      const c = G.contr(s.contr), k = conducente(c), v = G.veh(c.veh), a = G.model(v.auto);
      const d = (x) => (x ? x.split('-').reverse().join('/') : '');
      return [
        ['Contratto', c.num], ['Data contratto', d(c.creato)], ['Tipo pagamento', ((S().pagamenti.find((p) => p.contr === c.id) || {}).metodo) || 'Carta'],
        ['Data e ora consegna', `${d(c.start)} ${c.ora}`], ['Luogo consegna', c.modo === 'domicilio' ? c.ind : `Sede ${G.sedeNome(v.sede)}`],
        ['Data e ora riconsegna prevista', `${d(c.end)} ${c.oraR}`], ['Luogo riconsegna', c.modo === 'domicilio' ? c.ind : `Sede ${G.sedeNome(v.sede)}`],
        ['Operatore', X().cargos.agenzia], ['Tipo veicolo', a.categoria === 'furgone' ? 'Autocarro' : a.categoria === 'moto' ? 'Motociclo' : 'Autovettura'],
        ['Marca', a.marca], ['Modello', a.modello], ['Targa', v.targa], ['Colore', v.colore || ''], ['GPS', X().gps[v.id] ? 'Sì' : 'No'], ['Blocco motore', X().gps[v.id] ? 'Sì' : 'No'],
        ['Cognome', k.cognome], ['Nome', k.nome], ['Sesso', k.sesso || ''], ['Data di nascita', d(k.nascita)], ['Luogo di nascita', k.luogoNascita || ''], ['Cittadinanza', k.cittadinanza || ''],
        ['Residenza', [k.ind, k.cap, k.citta].filter(Boolean).join(', ')], ['Codice fiscale', k.cf || ''], ['Documento', `${k.docTipo || ''} n. ${k.docNum || ''}`], ['Rilasciato da', k.docRil || ''],
        ['Patente', k.patNum || ''], ['Patente rilasciata da', k.patRil || ''],
        ...(c.cond2 ? [['Secondo conducente', `${c.cond2.cognome} ${c.cond2.nome}, nato il ${d(c.cond2.nascita)}, patente ${c.cond2.patNum}`]] : []),
        ...(k.tipo === 'azienda' ? [['Intestatario (azienda)', `${k.rs} · P.IVA ${k.piva}`]] : []),
      ];
    };

    /* ======================= FATTURE ======================= */
    function nuovaFattura(p, seeding) {
      if (X().fatture.some((f) => f.pag === p.id && f.tipo === 'TD01')) return null;
      const data = seeding ? p.pagatoIl : T; const anno = data.slice(0, 4);
      const n = (X().fatt.prossimo[anno] || 1); X().fatt.prossimo[anno] = n + 1;
      const c = G.contr(p.contr);
      const f = { id: G.uid('f'), num: `${anno}/${String(n).padStart(4, '0')}`, data, cli: p.cli, contr: p.contr, pag: p.id, imp: p.imp, tipo: 'TD01', desc: `${p.desc} · ${c ? c.num : ''}`, sdi: 'da inviare', prog: X().fatt.progressivo++ };
      X().fatture.unshift(f); return f;
    }
    G.on('incasso', (p) => { if (X().fatt.auto) nuovaFattura(p); });
    const fattCli = (f) => (f.cli ? G.cli(f.cli) : null);
    const imponibile = (imp) => r2(imp / 1.22);
    const xmlE = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[ch]));
    function fatturaXML(f) {
      const az = X().azienda; const k = fattCli(f) || {}; const piva = (az.piva || '00000000000').replace(/\D/g, '');
      const tot = Math.abs(f.imp); const imp = imponibile(tot); const iva = r2(tot - imp);
      const pag = S().pagamenti.find((p) => p.id === f.pag) || {};
      const mp = { SEPA: 'MP19', Carta: 'MP08', Bonifico: 'MP05', POS: 'MP08' }[pag.metodo] || 'MP08';
      const azi = k.tipo === 'azienda';
      const cess = `<CessionarioCommittente><DatiAnagrafici>${azi && k.piva ? `<IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${xmlE(k.piva)}</IdCodice></IdFiscaleIVA>` : `<CodiceFiscale>${xmlE((k.cf || '').toUpperCase())}</CodiceFiscale>`}<Anagrafica>${azi ? `<Denominazione>${xmlE(k.rs)}</Denominazione>` : `<Nome>${xmlE(k.nome)}</Nome><Cognome>${xmlE(k.cognome)}</Cognome>`}</Anagrafica></DatiAnagrafici><Sede><Indirizzo>${xmlE(k.ind || 'N.D.')}</Indirizzo><CAP>${xmlE(k.cap || '00000')}</CAP><Comune>${xmlE(k.citta || 'N.D.')}</Comune>${k.prov ? `<Provincia>${xmlE(k.prov)}</Provincia>` : ''}<Nazione>IT</Nazione></Sede></CessionarioCommittente>`;
      return `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
 <FatturaElettronicaHeader>
  <DatiTrasmissione><IdTrasmittente><IdPaese>IT</IdPaese><IdCodice>${piva}</IdCodice></IdTrasmittente><ProgressivoInvio>${String(f.prog).padStart(5, '0')}</ProgressivoInvio><FormatoTrasmissione>FPR12</FormatoTrasmissione><CodiceDestinatario>${azi && k.sdi ? xmlE(k.sdi) : '0000000'}</CodiceDestinatario>${azi && !k.sdi && k.pec ? `<PECDestinatario>${xmlE(k.pec)}</PECDestinatario>` : ''}</DatiTrasmissione>
  <CedentePrestatore><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${piva}</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>${xmlE(az.rs)}</Denominazione></Anagrafica><RegimeFiscale>${xmlE(az.regime)}</RegimeFiscale></DatiAnagrafici><Sede><Indirizzo>${xmlE(az.ind)}</Indirizzo><CAP>${xmlE(az.cap)}</CAP><Comune>${xmlE(az.comune)}</Comune><Provincia>${xmlE(az.prov)}</Provincia><Nazione>IT</Nazione></Sede></CedentePrestatore>
  ${cess}
 </FatturaElettronicaHeader>
 <FatturaElettronicaBody>
  <DatiGenerali><DatiGeneraliDocumento><TipoDocumento>${f.tipo}</TipoDocumento><Divisa>EUR</Divisa><Data>${f.data}</Data><Numero>${xmlE(f.num)}</Numero><ImportoTotaleDocumento>${f2(tot)}</ImportoTotaleDocumento><Causale>${xmlE(f.tipo === 'TD04' ? 'Nota di credito' : 'Noleggio veicolo senza conducente')}</Causale></DatiGeneraliDocumento>${f.rif ? `<DatiFattureCollegate><IdDocumento>${xmlE(f.rif)}</IdDocumento></DatiFattureCollegate>` : ''}</DatiGenerali>
  <DatiBeniServizi><DettaglioLinee><NumeroLinea>1</NumeroLinea><Descrizione>${xmlE(f.desc)}</Descrizione><Quantita>1.00</Quantita><PrezzoUnitario>${f2(imp)}</PrezzoUnitario><PrezzoTotale>${f2(imp)}</PrezzoTotale><AliquotaIVA>22.00</AliquotaIVA></DettaglioLinee><DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>${f2(imp)}</ImponibileImporto><Imposta>${f2(iva)}</Imposta><EsigibilitaIVA>I</EsigibilitaIVA></DatiRiepilogo></DatiBeniServizi>
  <DatiPagamento><CondizioniPagamento>TP02</CondizioniPagamento><DettaglioPagamento><ModalitaPagamento>${mp}</ModalitaPagamento><ImportoPagamento>${f2(tot)}</ImportoPagamento></DettaglioPagamento></DatiPagamento>
 </FatturaElettronicaBody>
</p:FatturaElettronica>`;
    }
    const scarica = (nome, testo, tipo = 'text/plain') => { const b = new Blob([testo], { type: tipo + ';charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    const stampa = (titolo, html) => {
      const w = window.open('', '_blank'); if (!w) { G.toast('Consenti i popup per stampare'); return; }
      w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${esc(titolo)}</title><style>body{font:13px/1.5 Arial,sans-serif;color:#111;max-width:780px;margin:32px auto;padding:0 24px}h1{font-size:20px;margin:0 0 4px}h2{font-size:14px;margin:22px 0 6px;text-transform:uppercase;letter-spacing:.05em}table{width:100%;border-collapse:collapse;margin:8px 0}td,th{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f3f3f3;width:34%}.r{text-align:right}.muted{color:#666}.sig{display:flex;gap:40px;margin-top:40px}.sig div{flex:1;border-top:1px solid #333;padding-top:6px;min-height:60px}img.sig{max-height:70px}@media print{button{display:none}}</style></head><body>${html}<p style="margin-top:30px"><button onclick="print()">Stampa / salva PDF</button></p></body></html>`);
      w.document.close();
    };

    /* ======================= TEMPLATE CONTRATTO ======================= */
    var TPL_CONTRATTO = {
      it: `<h1>Contratto di noleggio {{numero}}</h1><p class="muted">{{azienda}} · {{data_oggi}}</p>
<h2>Le parti</h2><p>Il Locatore <b>{{azienda}}</b> concede in noleggio senza conducente al Cliente <b>{{cliente}}</b>{{cf}}, residente in {{indirizzo}}, il veicolo descritto di seguito.</p>
<h2>Veicolo e periodo</h2><table><tr><th>Veicolo</th><td>{{veicolo}} · targa {{targa}} · colore {{colore}}</td></tr><tr><th>Periodo</th><td>dal {{dal}} ore {{ora}} al {{al}} ore {{ora_rientro}}</td></tr><tr><th>Consegna e riconsegna</th><td>{{luogo}}</td></tr><tr><th>Km inclusi</th><td>{{km}} · extra € {{km_extra}}/km</td></tr></table>
<h2>Prezzo e garanzie</h2><table><tr><th>Canone</th><td>{{canone}}</td></tr><tr><th>Extra</th><td>{{extra}}</td></tr><tr><th>Copertura</th><td>{{copertura}} · franchigia a carico del cliente {{franchigia}}</td></tr><tr><th>Deposito cauzionale</th><td>{{deposito}}</td></tr><tr><th>Conducenti</th><td>{{conducenti}}</td></tr></table>
<h2>Condizioni principali</h2><p>Il veicolo va restituito con lo stesso livello di carburante o carica. Multe e pedaggi del periodo sono a carico del Cliente, con spese di gestione per la rinotifica. I dati del conducente sono comunicati alla Polizia di Stato tramite il sistema CaRGOS come previsto dalla legge. Il Cliente può essere un privato o un’azienda: per i privati i prezzi sono IVA inclusa.</p>
<div class="sig"><div>Il Locatore</div><div>Il Cliente {{firma}}</div></div>`,
      en: `<h1>Rental agreement {{numero}}</h1><p class="muted">{{azienda}} · {{data_oggi}}</p>
<h2>Parties</h2><p>The Lessor <b>{{azienda}}</b> rents without driver to the Customer <b>{{cliente}}</b>{{cf}}, resident in {{indirizzo}}, the vehicle described below.</p>
<h2>Vehicle and period</h2><table><tr><th>Vehicle</th><td>{{veicolo}} · plate {{targa}} · colour {{colore}}</td></tr><tr><th>Period</th><td>from {{dal}} {{ora}} to {{al}} {{ora_rientro}}</td></tr><tr><th>Pick-up and return</th><td>{{luogo}}</td></tr><tr><th>Included mileage</th><td>{{km}} · extra € {{km_extra}}/km</td></tr></table>
<h2>Price and cover</h2><table><tr><th>Rate</th><td>{{canone}}</td></tr><tr><th>Extras</th><td>{{extra}}</td></tr><tr><th>Cover</th><td>{{copertura}} · customer excess {{franchigia}}</td></tr><tr><th>Security deposit</th><td>{{deposito}}</td></tr><tr><th>Drivers</th><td>{{conducenti}}</td></tr></table>
<h2>Main terms</h2><p>Return the vehicle with the same fuel or charge level. Fines and tolls during the rental are charged to the Customer, plus an admin fee. Driver data is sent to the Italian State Police through the CaRGOS system as required by law.</p>
<div class="sig"><div>Lessor</div><div>Customer {{firma}}</div></div>`,
    };
    const VARS = ['numero', 'azienda', 'data_oggi', 'cliente', 'cf', 'indirizzo', 'veicolo', 'targa', 'colore', 'dal', 'al', 'ora', 'ora_rientro', 'luogo', 'km', 'km_extra', 'canone', 'extra', 'copertura', 'franchigia', 'deposito', 'conducenti', 'firma'];
    const extraById = (id) => X().extra.find((e) => e.id === id);
    const copById = (id) => X().coperture.find((e) => e.id === id) || X().coperture[0];
    const catDi = (c) => G.model(G.veh(c.veh).auto).categoria;
    const franchigiaC = (c) => Math.round(X().franchigie[catDi(c)].franchigia * copById(c.cop || 'base').perc);
    function compila(c, lingua) {
      const tpl = (X().tpl.contratto || TPL_CONTRATTO)[lingua] || (X().tpl.contratto || TPL_CONTRATTO).it;
      const k = G.cli(c.cli), v = G.veh(c.veh), a = G.model(v.auto), fr = X().franchigie[a.categoria];
      const val = {
        numero: c.num, azienda: X().azienda.rs, data_oggi: fmtDL(T), cliente: G.cliNome(k) + (k.tipo === 'azienda' ? ` (referente ${k.nome} ${k.cognome})` : ''), cf: k.cf ? `, C.F. ${k.cf}` : k.piva ? `, P.IVA ${k.piva}` : '',
        indirizzo: [k.ind, k.cap, k.citta].filter(Boolean).join(', ') || '—', veicolo: `${a.marca} ${a.modello} ${a.versione}`, targa: v.targa, colore: v.colore || '—', dal: fmtDL(c.start), al: fmtDL(c.end), ora: c.ora, ora_rientro: c.oraR,
        luogo: c.modo === 'domicilio' ? `a domicilio, ${c.ind}` : `sede di ${G.sedeNome(v.sede)}`, km: num(c.km) + (c.tipo === 'lungo' ? '/anno' : ''), km_extra: String(fr.kmExtra).replace('.', ','),
        canone: `${eur(c.unit)}${G.UNITA[c.tipo]} · totale ${eur(c.tot)}`, extra: (c.extras || []).map((id) => (extraById(id) || {}).nome).filter(Boolean).join(', ') || 'nessuno',
        copertura: copById(c.cop || 'base').nome, franchigia: eur(franchigiaC(c)), deposito: c.deposito ? `${eur(c.deposito.imp)} (pre-autorizzazione su carta)` : 'nessuno',
        conducenti: `${k.nome} ${k.cognome}${c.cond2 ? `, ${c.cond2.nome} ${c.cond2.cognome}` : ''}`, firma: c.firma && c.firma.img ? `<br><img class="sig" src="${c.firma.img}" alt="firma">` : c.firma ? `<br><i>firmato digitalmente il ${fmtDL(c.firma.quando)} (${esc(c.firma.metodo)})</i>` : '',
      };
      return tpl.replace(/\{\{(\w+)\}\}/g, (m, key) => (key in val ? (key === 'firma' ? val[key] : esc(val[key])) : m));
    }

    G.plusData = X; // per il debug dalla console
    U.plus = { X, seedX, cgErrori, cgDi, cgCrea, cgInvia, cgRecord, cgMancanti, cgRichiesti, nuovaFattura, fatturaXML, imponibile, scarica, stampa, compila, VARS, TPL_CONTRATTO, extraById, copById, franchigiaC, catDi, valoreResiduo, valoreNuovo, datiPersona, LINGUE, COMUNI, r2, f2, protocollo, int, pick };
  });
})();
