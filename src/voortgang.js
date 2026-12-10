/* ===== Voortgang, rating en voortgangscode ===== */
/* De site heeft geen server: de code bevat zelf de voortgang (rating, aantal sessies en per hoofdstuk wat er gedaan is).
   Daardoor werkt de code op elk apparaat. */
const VG_ALF = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; /* 32 tekens, zonder 0, 1, I en O */
const VG_VERSIE = 1;
const vg = { rating: 5, sessies: 0, h: {}, metCode: false };
/* h[sleutel] = { n: opgaven gemaakt, g: goed, t: toetsen, b: beste toetscijfer × 10, o: oefensessies } */
const vgReset = () => { vg.rating = 5; vg.sessies = 0; vg.h = {}; vg.metCode = false; };

function vgHash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return (h ^ (h >>> 16)) & 0xffff; }
const vgHString = (n, k, v, h) => `${n}|${k}|${v}|${h[0] == null ? '' : h[0]}|${h[1]}`;
let vgIndex = null;
function vgAlleHoofdstukken() {
  if (vgIndex) return vgIndex; vgIndex = {};
  for (const n of ['havo', 'vwo']) for (const k of klassen()) for (const v of vakken(n, k)) hfdstVan(n, k, v).forEach((h, hi) => { const id = vgHash(vgHString(n, k, v, h)); if (!vgIndex[id]) vgIndex[id] = { n, k, v, hi, h }; });
  return vgIndex;
}
function vgSleutel() { return st.hi == null ? null : vgHash(vgHString(st.niveau, st.klas, st.vak, H())); }

/* ---- rating ---- */
const VG_VERWACHT = [0.75, 0.6, 0.45]; /* verwachte score bij rating 5 per niveau: makkelijk, gemiddeld, moeilijk */
function vgVerwacht(lvlGem) { const basis = VG_VERWACHT[0] + (VG_VERWACHT[2] - VG_VERWACHT[0]) * (Math.max(0, Math.min(2, lvlGem)) / 2); return Math.max(0.2, Math.min(0.95, basis + 0.04 * (vg.rating - 5))); }
/* registreer een afgeronde oefensessie of toets; geeft { voor, na, delta } terug */
function vgRegistreer({ goed, n, lvlGem, toets, cijfer }) {
  if (!n) return null;
  const voor = vg.rating, p = goed / n, K = (toets ? 0.2 : 0.15) * n;
  const na = Math.round(Math.max(1, Math.min(10, voor + K * (p - vgVerwacht(lvlGem)))) * 10) / 10;
  vg.rating = na; vg.sessies = Math.min(1023, vg.sessies + 1);
  const k = vgSleutel();
  if (k != null) { const e = vg.h[k] || (vg.h[k] = { n: 0, g: 0, t: 0, b: 0, o: 0 }); e.n = Math.min(511, e.n + n); e.g = Math.min(e.n, e.g + goed); if (toets) { e.t = Math.min(31, e.t + 1); e.b = Math.max(e.b, Math.round(cijfer * 10)); } else e.o = Math.min(31, e.o + 1); }
  return { voor, na, delta: Math.round((na - voor) * 10) / 10 };
}
function vgZin(d) {
  if (!d) return '';
  if (d.delta >= 0.5) return pick(['Wat een sprong vooruit! Ga zo door.', 'Geweldig gedaan, je groeit zichtbaar.', 'Sterk werk: je rating schiet omhoog!']);
  if (d.delta > 0) return pick(['Mooi, je gaat vooruit. Elke oefening telt!', 'Goed bezig, stap voor stap word je beter.', 'Je rating stijgt. Houd dit tempo vast!']);
  if (d.delta === 0) return pick(['Je rating blijft gelijk. Probeer het nog eens, dan lukt het beter!', 'Stabiel! Met een paar extra oefeningen ga je omhoog.']);
  if (d.delta > -0.5) return pick(['Een kleine dip, geen probleem. Lees de theorie nog eens en probeer opnieuw.', 'Niet getreurd: van fouten leer je het meest.', 'Bijna! Oefen de lastige opgaven nog een keer.']);
  return pick(['Deze ging nog niet zo goed. Bekijk de uitwerkingen en probeer het opnieuw, je kunt het!', 'Even doorbijten: herhaal je fouten en je rating klimt weer omhoog.', 'Iedereen heeft zo’n ronde. Begin rustig op makkelijk en bouw het weer op.']);
}
function vgSterren(r, groot) { return `<span class="vgster${groot ? ' groot' : ''}" role="img" aria-label="Rating ${NT(r, 1)} van 10">${Array.from({ length: 10 }, (_, i) => `<span class="vs"><span class="vsv" style="width:${Math.round(Math.max(0, Math.min(1, r - i)) * 100)}%"></span></span>`).join('')}</span>`; }
function vgDeltaHTML(d) {
  if (!d) return '';
  const kl = d.delta > 0 ? 'op' : d.delta < 0 ? 'neer' : 'gelijk', pijl = d.delta > 0 ? '▲' : d.delta < 0 ? '▼' : '●';
  return `<div class="vgdelta ${kl}"><div class="vgd-r">${vgSterren(d.na)}<span class="vgd-getal">Rating ${NT(d.voor, 1)} → <b>${NT(d.na, 1)}</b> <span class="vgd-p">${pijl} ${d.delta > 0 ? '+' : ''}${NT(d.delta, 1)}</span></span></div><p class="vgd-zin">${vgZin(d)}</p></div>`;
}

/* ---- code maken en lezen ---- */
function vgBitsNaarCode(bits) { while (bits.length % 5) bits.push(0); let s = ''; for (let i = 0; i < bits.length; i += 5) s += VG_ALF[bits.slice(i, i + 5).reduce((a, b) => a * 2 + b, 0)]; return s; }
const vgPush = (bits, v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
function vgCheck(bits) { let c = 0x2a5; for (let i = 0; i < bits.length; i++) c = ((c << 1) ^ (bits[i] ? 0x3b7 : 0) ^ (c >>> 9 ? 0x205 : 0)) & 0x3ff; return c; }
function vgMaakCode() {
  const items = Object.entries(vg.h).sort((a, b) => b[1].n - a[1].n).slice(0, 31);
  const bits = []; vgPush(bits, VG_VERSIE, 3); vgPush(bits, Math.round(vg.rating * 10), 7); vgPush(bits, vg.sessies, 10); vgPush(bits, items.length, 5);
  items.forEach(([k, e]) => { vgPush(bits, +k, 16); vgPush(bits, e.n, 9); vgPush(bits, e.g, 9); vgPush(bits, e.o, 5); vgPush(bits, e.t, 5); vgPush(bits, e.b, 7); });
  vgPush(bits, vgCheck(bits), 10);
  return vgBitsNaarCode(bits).match(/.{1,4}/g).join('-');
}
function vgLeesCode(txt) {
  const s = String(txt || '').toUpperCase().replace(/[\s\-–.]/g, '');
  if (s.length < 7) return { fout: 'Deze code is te kort. Controleer of je alle tekens hebt overgenomen.' };
  const bits = []; for (const ch of s) { const v = VG_ALF.indexOf(ch); if (v < 0) return { fout: `Het teken "${ch}" komt niet voor in een voortgangscode. Codes bevatten geen 0, 1, I en O.` }; vgPush(bits, v, 5); }
  let p = 0; const lees = n => { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + (bits[p++] || 0); return v; };
  const versie = lees(3); if (versie !== VG_VERSIE) return { fout: 'Deze code wordt niet herkend. Controleer de code nog eens.' };
  const rating = lees(7) / 10, sessies = lees(10), m = lees(5), h = {};
  for (let i = 0; i < m; i++) { const k = lees(16); h[k] = { n: lees(9), g: lees(9), o: lees(5), t: lees(5), b: lees(7) }; }
  const eind = p, chk = lees(10);
  if (p > bits.length || vgCheck(bits.slice(0, eind)) !== chk || rating < 1 || rating > 10) return { fout: 'Deze code klopt niet. Waarschijnlijk is er een teken verkeerd overgenomen.' };
  return { rating, sessies, h };
}

/* ---- schermen ---- */
function viewStart() {
  return `<section class="hero"><div class="hero-in"><p class="hero-chip">Havo en vwo · klas 1 t/m 6</p><h1>Wiskunde oefenen op Porta</h1><p class="lead">Kies hoe je wilt beginnen. Je kunt altijd rechtsboven je voortgang bekijken of afsluiten en een code krijgen.</p></div><div class="hero-r"><span class="maker">R. de Ruyter</span><img src="__LOGO__" alt="Porta Mosana College" width="117" height="56"></div></section>
  <div class="startkeuze">
    <section class="skaart sk-code"><h2>Verder met mijn code</h2><p>Heb je eerder geoefend en een <b>voortgangscode</b> gekregen? Vul die hier in. Je gaat dan verder met je eerdere rating en alles wat je al gedaan hebt.</p>
      <label for="vg-inp" class="sr">Voortgangscode</label><input id="vg-inp" class="vginp" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Bijvoorbeeld 4KQ7-M2XA-…">
      <p class="vgfout" id="vg-fout" role="alert" hidden></p>
      <button class="primary" id="btn-vgcode" type="button">Inloggen met code</button></section>
    <section class="skaart sk-vrij"><h2>Vrij oefenen</h2><p>Begin <b>zonder code</b>, met een schone lei: je start met rating 5 en nog geen voortgang. Ook dan wordt bijgehouden wat je doet. Een code krijgen is niet nodig.</p>
      <button class="secondary" id="btn-vgvrij" type="button">Start met vrij oefenen</button></section>
  </div>
  <section class="sk-uitleg"><h2>Hoe werkt de voortgang?</h2><ul>
    <li><b>Rating:</b> iedereen begint met 5 sterren. Door te oefenen en toetsen te maken stijgt je rating tot maximaal 10, of zakt hij tot minimaal 1. Hoe meer opgaven je goed maakt, hoe sneller je stijgt.</li>
    <li><b>Voortgang bekijken:</b> met deze knop rechtsboven zie je je rating en per hoofdstuk wat je al hebt gedaan.</li>
    <li><b>Afsluiten en code krijgen:</b> met deze knop rechtsboven krijg je een code waarin je voortgang is opgeslagen. Schrijf hem op of maak er een foto van. Met de code ga je een volgende keer verder, ook op een ander apparaat.</li></ul></section>`;
}
function vgOverzichtHTML() {
  const idx = vgAlleHoofdstukken(), rij = Object.entries(vg.h).map(([k, e]) => ({ e, x: idx[k] })).filter(r => r.x).sort((a, b) => b.e.n - a.e.n);
  const tot = rij.reduce((a, r) => ({ n: a.n + r.e.n, g: a.g + r.e.g, t: a.t + r.e.t, o: a.o + r.e.o }), { n: 0, g: 0, t: 0, o: 0 });
  return `<div class="vgkop">${vgSterren(vg.rating, true)}<p class="vgrating"><b>${NT(vg.rating, 1)}</b> <span>van 10</span></p></div>
  <div class="vgtot"><div><b>${tot.o}</b><span>oefensessies</span></div><div><b>${tot.t}</b><span>toetsen</span></div><div><b>${tot.n}</b><span>opgaven gemaakt</span></div><div><b>${tot.n ? Math.round(tot.g / tot.n * 100) : 0}%</b><span>goed</span></div></div>
  ${rij.length ? `<h2 class="ovh">Wat je al hebt gedaan</h2><ul class="vglijst">${rij.map(({ e, x }) => `<li><div class="vgl-kop"><span class="pnr">${x.n.toUpperCase()} ${x.k === 'bb' ? 'bovenbouw' : 'klas ' + x.k} · ${VAK[x.v]}</span><span class="vgl-t">${hLabel(x.h)} ${x.h[1]}</span></div>
    <div class="vgl-st"><span>${e.o} ${e.o === 1 ? 'oefensessie' : 'oefensessies'}</span><span>${e.n} opgaven, ${e.n ? Math.round(e.g / e.n * 100) : 0}% goed</span><span>${e.t ? `${e.t} ${e.t === 1 ? 'toets' : 'toetsen'}, beste cijfer ${NT(e.b / 10, 1)}` : 'nog geen toets'}</span></div>
    <div class="vgbalk"><span style="width:${e.n ? Math.round(e.g / e.n * 100) : 0}%"></span></div><button class="secondary klein" data-vgopen="${Object.keys(idx).find(k => idx[k] === x)}" type="button">Open dit hoofdstuk</button></li>`).join('')}</ul>` : (st.view === 'code' ? '<p class="muted">Je hebt deze keer nog geen oefensessie of toets afgerond.</p>' : '<p class="muted">Je hebt nog geen oefensessie of toets afgerond. Kies een hoofdstuk en begin met oefenen: daarna zie je hier je voortgang.</p>')}`;
}
function viewVoortgang() {
  return `<div class="step"><p class="eyebrow">${vg.metCode ? 'Ingelogd met code' : 'Vrij oefenen'}</p><h1>Jouw voortgang</h1><p class="lead">Je rating gaat omhoog als je opgaven goed maakt en omlaag als het minder gaat. Op een hoger niveau en bij toetsen telt het zwaarder.</p></div>
  ${vgOverzichtHTML()}<div class="row"><button class="primary" id="btn-vgterug" type="button">Verder oefenen</button><button class="secondary" id="btn-vgaf" type="button">Afsluiten en code krijgen</button></div>`;
}
function viewAfsluiten() {
  return `<div class="step"><p class="eyebrow">Afsluiten</p><h1>Weet je zeker dat je wilt afsluiten en een code wilt krijgen?</h1></div>
  <div class="row"><button class="primary" id="btn-vgbevestig" type="button">Ja</button><button class="secondary" id="btn-vgterug" type="button">Nee</button></div>`;
}
function viewCode() {
  const code = st.vgCode;
  return `<div class="step"><p class="eyebrow">Afgesloten</p><h1>Je voortgangscode</h1><p class="lead">Schrijf deze code op of maak er een foto van. Vul hem de volgende keer in op het beginscherm bij <b>Verder met mijn code</b>; dan ga je verder waar je gebleven was.</p></div>
  <div class="vgcodebox"><p class="vgcode" id="vg-code">${code}</p><button class="secondary klein" id="btn-vgkopie" type="button">Kopieer de code</button><span class="muted klein-t" id="vg-kopie" aria-live="polite"></span></div>
  <p class="muted">In de code staan je rating (${NT(vg.rating, 1)}) en wat je per hoofdstuk hebt gedaan. Hoe meer hoofdstukken je oefent, hoe langer de code wordt. Hoofdletters, spaties en streepjes maken bij het invullen niet uit.</p>
  ${vgOverzichtHTML()}
  <div class="row"><button class="primary" id="btn-vgklaar" type="button">Naar het beginscherm</button></div>`;
}
function vgKnoppen() {
  return `<div class="vgk"><button class="vgbtn" id="btn-vgzien" type="button" aria-label="Voortgang bekijken (rating ${NT(vg.rating, 1)})"><span class="vgmini" aria-hidden="true">★ ${NT(vg.rating, 1)}</span><span class="vgl">Voortgang bekijken</span><span class="vgs" aria-hidden="true">Voortgang</span></button><button class="vgbtn af" id="btn-vgaf" type="button"><span class="vgl">Afsluiten en code krijgen</span><span class="vgs" aria-hidden="true">Afsluiten</span></button></div>`;
}
