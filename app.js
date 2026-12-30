// Schnupper-Kompass. Ohne Framework und ohne Server: alle Eingaben liegen in localStorage auf dem Gerät.
import { BERUFE, INTERESSEN, GRUPPEN, CHANCE, BM } from './daten/berufe.js'
import { SCHRITTE, QUELLEN } from './daten/fahrplan.js'

const SPEICHER = 'schnupper-kompass'
const $ = (s, e = document) => e.querySelector(s)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const beruf = Object.fromEntries(BERUFE.map((b) => [b.id, b]))

// ---------- Daten auf dem Gerät
const LEER = { v: 1, interessen: [], gemerkt: [], weg: [], gesehen: [], kontakte: [], schritte: [], hinweisWeg: false }
let S = laden()
let speichernGeht = true
function laden() {
  try { return pruefen(JSON.parse(localStorage.getItem(SPEICHER))) ?? { ...LEER } } catch { return { ...LEER } }
}
function pruefen(x) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !Array.isArray(x.kontakte)) return null
  const s = { ...LEER }
  for (const k of ['interessen', 'gemerkt', 'weg', 'gesehen', 'schritte']) if (Array.isArray(x[k])) s[k] = x[k].filter((v) => typeof v === 'string')
  s.hinweisWeg = !!x.hinweisWeg
  s.kontakte = x.kontakte.filter((k) => k && k.id && k.betrieb).map((k) => ({ ...k, verlauf: Array.isArray(k.verlauf) ? k.verlauf : [] }))
  return s
}
function sichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(S)); speichernGeht = true }
  catch { speichernGeht = false; toast('Speichern hat nicht geklappt. Ist der private Modus an?') }
}
const umschalten = (liste, wert) => { const i = liste.indexOf(wert); i < 0 ? liste.push(wert) : liste.splice(i, 1); sichern(); return i < 0 }

// ---------- Datum
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const alsDatum = (s) => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t) }
const schoen = (s) => (s ? alsDatum(s).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long' }) : '')
const kurzDatum = (s) => alsDatum(s).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' })
const tageSeit = (s) => Math.round((alsDatum(heute()) - alsDatum(s)) / 864e5)
const vorTagen = (s) => { const t = tageSeit(s); return t <= 0 ? 'heute' : t === 1 ? 'gestern' : `vor ${t} Tagen` }

// ---------- Betriebe und Fakten
let FAKTEN = {}
let BETRIEBE = []
async function datenLaden() {
  const [f, b] = await Promise.all([fetch('daten/fakten.json'), fetch('daten/betriebe.json')])
  FAKTEN = await f.json()
  const roh = await b.json()
  BETRIEBE = roh.betriebe.map(([name, strasse, plz, ort, min, tel, web, mail, berufe], i) => ({ i, id: `${plz}-${name}`.toLowerCase().replace(/[^a-z0-9äöü]+/g, '-'), name, strasse, plz, ort, min, tel, web, mail, berufe: berufe.map((n) => roh.berufe[n]) }))
}
const betriebeFuer = (id) => BETRIEBE.filter((b) => b.berufe.includes(id))
const telSchoen = (t) => t.replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
const zeit = (min) => `<span class="zeit">${min === 0 ? 'Thun' : `${min} min`}</span>`
const sucheLink = (art, id) => `https://www.berufsberatung.ch/de/suche/${art}?profession=${FAKTEN[id]?.prof}&mode=city&radius=30&location=thun-be-ch`

// ---------- Icons
const I = {
  zurueck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>',
  zu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  herz: '<svg class="herzli" viewBox="0 0 24 24" role="img" aria-label="Gemerkt"><path d="M12 20.5C5 15.5 2.500 12 2.500 8.500a5 5 0 0 1 9.500-2.200 5 5 0 0 1 9.500 2.200c0 3.500-2.500 7-9.500 12z"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 6h17v12h-17zM4 6.500l8 6.500 8-6.500"/></svg>',
  lupe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/></svg>',
}

// ---------- Seiten
let filter = 'alle'
let vorschlag = null
let bFilter = { beruf: S.gemerkt.length ? 'gemerkt' : '', text: '', min: 30, zeigen: 40 }

const punkte = (b) => b.passt.filter((p) => S.interessen.includes(p)).length
const passtText = (b) => b.passt.filter((p) => S.interessen.includes(p)).map((p) => INTERESSEN[p]).join(', ')
function neuerVorschlag() {
  const offen = BERUFE.filter((b) => !S.weg.includes(b.id) && !S.gemerkt.includes(b.id) && b.id !== vorschlag)
  const neu = offen.filter((b) => !S.gesehen.includes(b.id))
  const topf = (neu.length ? neu : offen.length ? offen : BERUFE).slice().sort((a, b) => punkte(b) - punkte(a)).slice(0, 12)
  vorschlag = topf[Math.floor(Math.random() * topf.length)].id
}

const BERGE = `<svg class="berge" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path fill="var(--berg-fern)" d="M0 206 26 184l18 10 30-34 17 15 24-27 28 33 21-13 34 34 202 40v52H0z"/><path fill="var(--firn)" d="m74 160 17 15 24-27 14 17-10 3-8-6-11 14-10-6-9 6-13-3z"/>
<path fill="var(--berg)" d="M112 262 200 158l34-34 22-30 34-44 26 34 20 18 30 42 34 36v82z"/><path fill="var(--firn)" d="m290 50 26 34 13 12-12 3-8 17-11-15-12 13-9-19-10 8-6-9z"/>
<path fill="var(--berg-nah)" d="M0 250c52-10 96-6 150 2s150-6 250-4v52H0z"/><path fill="none" stroke="var(--berg)" stroke-width="2.5" stroke-linecap="round" d="M150 272h46m16 0h20M262 286h64M196 288h22"/></svg>`

function seiteEntdecken() {
  if (!vorschlag) neuerVorschlag()
  const v = beruf[vorschlag]
  const naechster = betriebeFuer(v.id)[0]
  let liste = BERUFE.filter((b) => (filter === 'gemerkt' ? S.gemerkt.includes(b.id) : filter === 'weg' ? S.weg.includes(b.id) : !S.weg.includes(b.id) && (filter === 'alle' || b.g === filter)))
  liste = liste.map((b, i) => [b, i]).sort((x, y) => punkte(y[0]) - punkte(x[0]) || x[1] - y[1]).map((x) => x[0])
  const chips = [['alle', 'Alle'], ['gemerkt', `Gemerkt${S.gemerkt.length ? ' ' + S.gemerkt.length : ''}`], ...Object.entries(GRUPPEN), ...(S.weg.length ? [['weg', 'Nichts für mich']] : [])]
  return `<header class="panorama">
    <h1>Kennst du diesen Beruf?</h1>${BERGE}
    <div class="wegweiser">
      <a class="schild" href="#beruf/${v.id}"><strong>${esc(v.name)}</strong></a>
      ${naechster ? `<a class="schild klein" href="#beruf/${v.id}">Nächster Betrieb ${naechster.min === 0 ? 'in Thun' : naechster.min + ' min'}</a>` : ''}
      <button class="knopf hell" data-do="vorschlag">Einen anderen zeigen</button>
    </div></header>
  <div class="seite" style="padding-top:22px">
    ${installHinweis()}
    ${S.interessen.length ? '' : `<section class="karte"><h2>Was machst du gern?</h2><p class="lead">Wähl aus, dann stehen passende Berufe zuoberst.</p>${interessenChips()}</section>`}
    <section class="abschnitt">
      <h2>Alle Berufe</h2>
      <div class="chips roll" role="group" aria-label="Berufe filtern">${chips.map(([k, t]) => `<button class="chip" data-do="filter" data-k="${k}" aria-pressed="${filter === k}">${esc(t)}</button>`).join('')}</div>
      ${liste.length ? `<ul class="liste">${liste.map(berufZeile).join('')}</ul>` : `<div class="karte"><p>${filter === 'gemerkt' ? 'Noch nichts gemerkt. Öffne einen Beruf und tippe auf «Merken».' : 'Hier ist nichts.'}</p></div>`}
      ${S.interessen.length ? '<button class="textknopf" data-do="interessen">Meine Interessen ändern</button>' : ''}
    </section></div>`
}
const berufZeile = (b) => {
  const n = betriebeFuer(b.id)[0]
  return `<li><a class="zeile" href="#beruf/${b.id}"><div><h3>${esc(b.name)}</h3><p>${esc(b.kurz)}</p>${punkte(b) ? `<p class="grund">Passt zu: ${esc(passtText(b))}</p>` : ''}</div>
  <span class="rechts">${S.gemerkt.includes(b.id) ? I.herz : ''}${n ? zeit(n.min) : ''}</span></a></li>`
}
const interessenChips = () => `<div class="chips" role="group" aria-label="Interessen">${Object.entries(INTERESSEN).map(([k, t]) => `<button class="chip" data-do="interesse" data-k="${k}" aria-pressed="${S.interessen.includes(k)}">${esc(t)}</button>`).join('')}</div>`

function installHinweis() {
  const installiert = matchMedia('(display-mode: standalone)').matches || navigator.standalone
  if (installiert || S.hinweisWeg) return ''
  return `<section class="karte"><h2>Zuerst auf den Home-Bildschirm</h2>
    <p>Tippe in Safari auf Teilen (Quadrat mit Pfeil, je nach iPhone zuerst auf die drei Punkte) und dann auf «Zum Home-Bildschirm». Öffne die App danach immer dort.</p>
    <p class="klein">Wichtig: Was du hier im Browser einträgst, ist nachher in der App nicht dabei.</p>
    <button class="textknopf" data-do="hinweisweg">Verstanden, ausblenden</button></section>`
}

function seiteBeruf(id) {
  const b = beruf[id]
  if (!b) return seiteEntdecken()
  if (!S.gesehen.includes(id)) { S.gesehen.push(id); sichern() }
  const f = FAKTEN[id] ?? {}
  const lohn = b.lehrlohn ?? f.lohn ?? []
  const zahl = (s) => Math.max(...String(s).match(/\d+/g).map(Number))
  const max = Math.max(...lohn.map(zahl), 1)
  const betriebe = betriebeFuer(id)
  const gemerkt = S.gemerkt.includes(id)
  const weg = S.weg.includes(id)
  return `<header class="berufskopf"><button class="zurueck" data-do="zurueck">${I.zurueck}Zurück</button>
    <h1 lang="de">${esc(b.name)}</h1><p>${esc(b.kurz)}</p>
    <div class="reihe"><button class="knopf" data-do="merken" data-id="${id}" aria-pressed="${gemerkt}">${gemerkt ? 'Gemerkt' : 'Merken'}</button>
    <button class="knopf ruhig" data-do="weg" data-id="${id}" aria-pressed="${weg}">${weg ? 'Doch wieder zeigen' : 'Nichts für mich'}</button></div></header>
  <div class="seite" style="padding-top:22px">
    <section class="karte"><h2>So kann ein Tag aussehen</h2><ol class="tag">${b.tag.map(([z, t]) => `<li><time>${z}</time><span>${esc(t)}</span></li>`).join('')}</ol>
      <p class="klein">Ein Beispiel. In jedem Betrieb ist es etwas anders, das findest du beim Schnuppern heraus.</p></section>
    <section class="karte zwei"><div class="plus"><h2>Schön daran</h2><ul>${b.plus.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div class="minus"><h2>Weniger schön</h2><ul>${b.minus.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div></section>
    <section class="karte"><h2>Betriebe zum Schnuppern</h2>
      ${betriebe.length ? `<ul>${betriebe.slice(0, 4).map((x) => betriebZeile(x, true)).join('')}</ul>
      <button class="knopf breit" data-do="allebetriebe" data-id="${id}">${betriebe.length > 4 ? `Alle ${betriebe.length} Betriebe` : 'Als Liste'} mit Reisezeit</button>` : '<p>In der Nähe von Thun steht gerade kein Betrieb auf der offiziellen Liste.</p>'}
      ${b.link ? `<a href="${esc(b.link[1])}" target="_blank" rel="noopener">${esc(b.link[0])}</a>` : ''}
      <a href="${sucheLink('schnupperadressen', id)}" target="_blank" rel="noopener">Aktuelle Liste auf berufsberatung.ch</a>
      <a href="${sucheLink('lehrstellen', id)}" target="_blank" rel="noopener">Offene Lehrstellen rund um Thun</a></section>
    <section class="karte"><h2>Zahlen</h2><dl class="werte">
      <div><dt>Lehre</dt><dd class="gross">${esc(f.dauer ?? '')}</dd>${f.schule ? `<dd class="klein">Schule: ${esc(f.schule)}</dd>` : ''}</div>
      ${lohn.length ? `<div><dt>Lohn in der Lehre, pro Monat</dt><dd><ol class="lohnbalken">${lohn.map((l, i) => `<li><span>${i + 1}. Jahr</span><i style="width:${Math.round((zahl(l) / max) * 100)}%">${esc(l)}</i></li>`).join('')}</ol></dd><dd class="klein">Franken brutto. ${esc(b.lehrlohnInfo ?? 'Empfehlung der Verbände, der Betrieb kann abweichen')}.</dd></div>` : ''}
      <div><dt>Lohn nach der Lehre, pro Monat</dt>${b.lohn ? `<dd class="gross">${esc(b.lohn[0])} Franken</dd><dd class="klein">${esc(b.lohn[1])}.</dd>` : '<dd>Dazu gibt es keine verlässliche Zahl. Frag beim Schnuppern.</dd>'}</div>
      <div><dt>Arbeitslosigkeit heute</dt>${b.alq ? `<dd class="gross">${b.alq} %, erhöht</dd><dd class="klein">Steht auf der Bundesliste 2027 der Berufe mit 5 % oder mehr.</dd>` : b.alq === null ? '<dd class="gross">unter 5 %</dd><dd class="klein">Steht nicht auf der Bundesliste 2027 der Berufe mit hoher Arbeitslosigkeit. Genauer gibt es die Zahl nicht.</dd>' : '<dd>Zu neu, es gibt noch keine Zahl.</dd>'}</div>
      <div><dt>Aussichten bis etwa 2032</dt><dd class="gross">${CHANCE[b.chance]}</dd><dd><div class="stufe" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i class="${n <= b.chance ? 'an' : ''}"></i>`).join('')}</div></dd><dd>${esc(b.warum)}</dd><dd class="klein">Eine Einschätzung, keine Garantie.</dd></div></dl></section>
    <section class="karte"><h2>Berufsmatur</h2><p><strong>${BM[b.bm][0]}.</strong> ${BM[b.bm][1]}</p></section>
    <section class="karte"><h2>Was danach möglich ist</h2><ul class="punkte">${b.danach.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
    <a href="https://www.berufsberatung.ch/de/berufe/${id}-efz" target="_blank" rel="noopener">Offizielle Beschreibung auf berufsberatung.ch</a></div>`
}

const betriebZeile = (b, ohneBeruf) => {
  const k = S.kontakte.find((k) => k.betriebId === b.id)
  const namen = b.berufe.map((id) => beruf[id].name.replace(/ \(.*\)$/, ''))
  return `<li><a class="zeile" ${ohneBeruf ? 'style="padding-inline:0"' : ''} href="#betrieb/${encodeURIComponent(b.id)}"><div><h3>${esc(b.name)}</h3><p>${esc(b.ort)}${ohneBeruf ? '' : ' · ' + esc(namen.slice(0, 2).join(', ')) + (namen.length > 2 ? ` und ${namen.length - 2} mehr` : '')}</p>${k ? `<p class="grund">${esc(stand(k).text)}</p>` : ''}</div>${zeit(b.min)}</a></li>`
}
function betriebListe() {
  const t = bFilter.text.trim().toLowerCase()
  return BETRIEBE.filter((b) => b.min <= bFilter.min && (!bFilter.beruf || (bFilter.beruf === 'gemerkt' ? b.berufe.some((x) => S.gemerkt.includes(x)) : b.berufe.includes(bFilter.beruf))) && (!t || `${b.name} ${b.ort} ${b.plz}`.toLowerCase().includes(t)))
}
function betriebErgebnis() {
  const l = betriebListe()
  if (!l.length) return '<div class="karte"><p>Nichts gefunden. Nimm eine längere Reisezeit oder einen anderen Beruf.</p></div>'
  return `<p class="klein" role="status">${l.length} ${l.length === 1 ? 'Betrieb' : 'Betriebe'}, die nächsten zuerst</p><ul class="liste">${l.slice(0, bFilter.zeigen).map((b) => betriebZeile(b)).join('')}</ul>${l.length > bFilter.zeigen ? '<button class="knopf ruhig breit" data-do="mehr">Mehr anzeigen</button>' : ''}`
}
function seiteBetriebe() {
  const opt = (v, t) => `<option value="${v}" ${bFilter.beruf === v ? 'selected' : ''}>${esc(t)}</option>`
  return `<div class="seite"><header><h1>Betriebe zum Schnuppern</h1><p class="lead">Der gelbe Pfeil zeigt, wie lange du mit dem ÖV ab Bahnhof Thun hast.</p></header>
    <div class="abschnitt"><div class="feld"><label for="b-beruf">Beruf</label><select id="b-beruf">${opt('', 'Alle Berufe')}${S.gemerkt.length ? opt('gemerkt', 'Meine gemerkten Berufe') : ''}${Object.entries(GRUPPEN).map(([g, t]) => `<optgroup label="${esc(t)}">${BERUFE.filter((b) => b.g === g).map((b) => opt(b.id, b.name)).join('')}</optgroup>`).join('')}</select></div>
    <div class="suche">${I.lupe}<input id="b-text" type="search" placeholder="Name oder Ort" aria-label="Name oder Ort suchen" value="${esc(bFilter.text)}" autocomplete="off"></div>
    <div class="chips" role="group" aria-label="Reisezeit ab Thun">${[[10, 'bis 10 min'], [30, 'bis 30 min'], [45, 'bis 45 min']].map(([m, t]) => `<button class="chip" data-do="min" data-k="${m}" aria-pressed="${bFilter.min === m}">${t}</button>`).join('')}</div></div>
    <section class="abschnitt" id="b-liste">${betriebErgebnis()}</section>
    <p class="klein">Adressen aus der offiziellen Schnupperliste, Stand 30.12.2026. Eine Adresse heisst nicht, dass gerade ein Platz frei ist. Auf der Berufsseite kommst du zur aktuellen Liste.</p></div>`
}

const spick = (name) => `Guten Tag, mein Name ist … Ich bin in der 8. Klasse in …
Ich interessiere mich für den Beruf ${name} und möchte gern bei Ihnen schnuppern. Ist das möglich?

Wenn ja:
· Wann passt es, und wie viele Tage?
· Brauchen Sie eine Bewerbung?
· Wann soll ich wo sein, bei wem melde ich mich?
· Was soll ich anziehen und mitnehmen?

Zum Schluss: Name aufschreiben, danke sagen.`
const mailLink = (b, name) => `mailto:${b.mail}?subject=${encodeURIComponent(`Anfrage für eine Schnupperlehre: ${name}`)}&body=${encodeURIComponent(`Guten Tag\n\nIch bin in der 8. Klasse und interessiere mich für den Beruf ${name}. Gern möchte ich bei Ihnen ein paar Tage schnuppern.\n\nMich interessiert daran besonders …\n\nAm besten passt es mir in den Schulferien, zum Beispiel vom … bis …\n\nIch freue mich auf Ihre Antwort.\n\nFreundliche Grüsse\n[Vorname Name]\n[Telefonnummer]`)}`

function seiteBetrieb(id) {
  const b = BETRIEBE.find((x) => x.id === id)
  if (!b) return `<div class="seite"><button class="zurueck" data-do="zurueck">${I.zurueck}Zurück</button><h1>Diesen Betrieb gibt es in der Liste nicht mehr</h1></div>`
  const k = S.kontakte.find((x) => x.betriebId === b.id)
  const haupt = b.berufe.find((x) => S.gemerkt.includes(x)) ?? b.berufe[0]
  const name = beruf[haupt].name.replace(/ \(.*\)$/, '')
  return `<div class="seite"><button class="zurueck" data-do="zurueck">${I.zurueck}Zurück</button>
    <header><h1>${esc(b.name)}</h1><p class="lead">${esc(b.strasse)}${b.strasse ? ', ' : ''}${esc(b.plz)} ${esc(b.ort)}</p><p>${zeit(b.min)}</p></header>
    <div class="reihe">${b.tel ? `<a class="knopf" href="tel:${esc(b.tel)}" data-do="gemeldet" data-art="Telefon" data-id="${esc(b.id)}">${I.tel}${esc(telSchoen(b.tel))}</a>` : ''}
      ${b.mail ? `<a class="knopf ${b.tel ? 'ruhig' : ''}" href="${esc(mailLink(b, name))}" data-do="gemeldet" data-art="Mail" data-id="${esc(b.id)}">${I.mail}Mail schreiben</a>` : ''}</div>
    ${k ? `<a class="karte" href="#kontakt/${k.id}" style="color:inherit;text-decoration:none"><h2>Dein Kontakt</h2>${statusHtml(k)}<p class="klein">Tippen für den ganzen Verlauf</p></a>` : `<button class="knopf ruhig breit" data-do="neu" data-id="${esc(b.id)}">Kontakt festhalten</button>`}
    <section class="karte"><details><summary>Spickzettel fürs Telefon</summary><p class="spick">${esc(spick(name))}</p></details></section>
    <section class="karte"><h2>Berufe hier</h2><ul class="punkte">${b.berufe.map((x) => `<li><a href="#beruf/${x}">${esc(beruf[x].name)}</a></li>`).join('')}</ul></section>
    <div class="abschnitt">${b.web ? `<a href="${esc(b.web)}" target="_blank" rel="noopener">Website des Betriebs</a>` : ''}
      <a href="https://maps.apple.com/?q=${encodeURIComponent(`${b.name}, ${b.strasse}, ${b.plz} ${b.ort}`)}" target="_blank" rel="noopener">Auf der Karte zeigen</a></div></div>`
}

// ---------- Kontakte
const letzte = (k, wer) => k.verlauf.filter((e) => e.wer === wer).at(-1)
function stand(k) {
  const sie = letzte(k, 'sie'), ich = letzte(k, 'ich')
  const s = k.schnuppern
  if (k.fazit) return { g: 'fertig', c: 'ja', text: `Geschnuppert: ${k.fazit.wie}` }
  if (s?.von) {
    if ((s.bis || s.von) < heute()) return { g: 'dran', c: 'dran', text: 'Wie war es? Halte es fest' }
    return { g: 'termin', c: 'ja', text: `Schnuppern ab ${schoen(s.von)}` }
  }
  if (sie && (!ich || ich.zeit < sie.zeit)) {
    if (sie.ergebnis === 'Absage') return { g: 'fertig', c: 'nein', text: 'Absage' }
    if (sie.ergebnis === 'Zusage') return { g: 'dran', c: 'dran', text: 'Zusage! Termin eintragen' }
    return { g: 'dran', c: 'dran', text: 'Rückfrage: du bist dran' }
  }
  if (!ich) return { g: 'dran', c: '', text: 'Noch nicht gemeldet' }
  if (tageSeit(ich.datum) >= 7) return { g: 'dran', c: 'dran', text: `Keine Antwort seit ${tageSeit(ich.datum)} Tagen, frag nach` }
  return { g: 'wartet', c: '', text: `Wartet auf Antwort, gemeldet ${vorTagen(ich.datum)}` }
}
const statusHtml = (k) => { const s = stand(k); return `<p class="status ${s.c}">${esc(s.text)}</p>` }
const berufName = (k) => beruf[k.beruf]?.name.replace(/ \(.*\)$/, '') ?? k.beruf ?? ''

function seiteKontakte() {
  const gruppen = { dran: 'Du bist dran', wartet: 'Wartet auf Antwort', termin: 'Schnuppern abgemacht', fertig: 'Abgeschlossen' }
  const zeilen = Object.entries(gruppen).map(([g, t]) => {
    const l = S.kontakte.filter((k) => stand(k).g === g)
    return l.length ? `<section class="abschnitt"><h2>${t}</h2><ul class="liste">${l.map((k) => `<li><a class="zeile" href="#kontakt/${k.id}"><div><h3>${esc(k.betrieb)}</h3><p>${esc([berufName(k), k.ort].filter(Boolean).join(' · '))}</p>${statusHtml(k)}</div></a></li>`).join('')}</ul></section>` : ''
  }).join('')
  return `<div class="seite"><header><h1>Meine Kontakte</h1>${S.kontakte.length ? '' : '<p class="lead">Halte fest, bei wem du dich gemeldet hast, wie und wann, und was zurückkam.</p>'}</header>
    <button class="knopf breit" data-do="neu">Kontakt festhalten</button>
    ${zeilen || `<div class="karte"><h2>So geht es am schnellsten</h2><p>Such unter «Betriebe» eine Firma aus und tippe auf die Telefonnummer. Danach fragt dich die App, ob sie den Anruf festhalten soll.</p><a class="knopf ruhig" href="#betriebe">Betriebe anschauen</a></div>`}
    <section class="karte"><details><summary>Meine Daten sichern</summary>
      <p>Alles, was du einträgst, liegt nur auf diesem Gerät. Wenn du die App löschst oder das Handy verlierst, ist es weg. Speichere darum ab und zu eine Kopie, zum Beispiel in «Dateien».</p>
      <div class="reihe" style="margin-top:12px"><button class="knopf" data-do="export">Kopie speichern</button><button class="knopf ruhig" data-do="import">Kopie laden</button></div>
      <input type="file" id="datei" accept="application/json,.json" hidden></details></section></div>`
}

function seiteKontakt(id) {
  const k = S.kontakte.find((x) => x.id === id)
  if (!k) return seiteKontakte()
  const s = stand(k)
  const vorbei = k.schnuppern?.von && (k.schnuppern.bis || k.schnuppern.von) < heute()
  const zusage = k.verlauf.some((e) => e.ergebnis === 'Zusage')
  const haupt = k.schnuppern?.von && (!vorbei || k.fazit) ? [] : vorbei ? ['fazit', 'Wie war es?'] : zusage && !k.schnuppern?.von ? ['termin', 'Termin eintragen'] : letzte(k, 'ich') ? ['antwort', 'Antwort eintragen'] : ['nochmal', 'Ich habe mich gemeldet']
  const b = BETRIEBE.find((x) => x.id === k.betriebId)
  return `<div class="seite"><button class="zurueck" data-do="zurueck">${I.zurueck}Zurück</button>
    <header><h1>${esc(k.betrieb)}</h1><p class="lead">${esc([berufName(k), k.ort].filter(Boolean).join(' · '))}</p>${statusHtml(k)}</header>
    ${haupt[0] ? `<button class="knopf breit" data-do="${haupt[0]}" data-id="${k.id}">${haupt[1]}</button>` : ''}
    <div class="reihe">${[['nochmal', 'Nochmals gemeldet'], ['antwort', 'Antwort eintragen'], ['termin', k.schnuppern?.von ? 'Termin ändern' : 'Schnuppertermin'], ...(vorbei ? [['fazit', k.fazit ? 'Fazit ändern' : 'Wie war es?']] : [])].filter(([d]) => d !== haupt[0]).map(([d, t]) => `<button class="knopf ruhig" data-do="${d}" data-id="${k.id}">${t}</button>`).join('')}</div>
    ${k.schnuppern?.von ? `<section class="karte"><h2>Schnuppern</h2><p>${esc(schoen(k.schnuppern.von))}${k.schnuppern.bis && k.schnuppern.bis !== k.schnuppern.von ? ' bis ' + esc(schoen(k.schnuppern.bis)) : ''}</p>${k.schnuppern.info ? `<p style="white-space:pre-wrap">${esc(k.schnuppern.info)}</p>` : ''}</section>` : ''}
    ${k.fazit ? `<section class="karte"><h2>Mein Fazit: ${esc(k.fazit.wie)}</h2>${k.fazit.gut ? `<div><h3>Hat mir gefallen</h3><p>${esc(k.fazit.gut)}</p></div>` : ''}${k.fazit.schlecht ? `<div><h3>Hat mir nicht gefallen</h3><p>${esc(k.fazit.schlecht)}</p></div>` : ''}</section>` : ''}
    <section class="karte"><h2>Verlauf</h2>${k.verlauf.length ? `<ol class="verlauf">${k.verlauf.slice().reverse().map((e) => `<li><h3>${esc(e.wer === 'ich' ? ({ Telefon: 'Angerufen', Mail: 'Mail geschrieben', Besuch: 'Vorbeigegangen', Formular: 'Online angemeldet', Bekannte: 'Über Bekannte gefragt' })[e.art] ?? 'Gemeldet' : `${e.ergebnis} (${e.art})`)}</h3><time datetime="${esc(e.datum)}">${esc(schoen(e.datum))}</time>${e.text ? `<p>${esc(e.text)}</p>` : ''}</li>`).join('')}</ol>` : '<p>Noch nichts eingetragen.</p>'}</section>
    ${b ? `<a href="#betrieb/${encodeURIComponent(b.id)}">Telefon, Mail und Adresse</a>` : ''}
    <button class="textknopf" data-do="loeschen" data-id="${k.id}" style="color:var(--marke)">Kontakt löschen</button></div>`
}

// ---------- Fahrplan
function seiteFahrplan() {
  const h = heute()
  return `<div class="seite"><header><h1>Dein Fahrplan zur Lehrstelle</h1><p class="lead">Für alle, die jetzt in der 8. Klasse sind und im August 2028 mit der Lehre starten.</p></header>
    <ol class="strecke">${SCHRITTE.map((s) => `<li class="${s.bis < h ? 'vorbei' : ''}"><p class="wann">${esc(s.wann)}</p><h2>${esc(s.titel)}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}
      ${(s.punkte ?? []).map((p) => `<label class="haken"><input type="checkbox" data-schritt="${p.id}" ${S.schritte.includes(p.id) ? 'checked' : ''}><span>${esc(p.t)}</span></label>`).join('')}
      ${(s.links ?? []).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</li>`).join('')}</ol>
    <section class="karte"><h2>Berufsmatur kurz erklärt</h2><ul class="punkte"><li>Mit der Berufsmatur kannst du nach der Lehre an eine Fachhochschule.</li><li>Während der Lehre heisst sie BM1: mehr Schule, rund 2 bis 2½ Tage pro Woche. Der Betrieb muss einverstanden sein.</li><li>Danach heisst sie BM2: 1 Jahr Vollzeit oder 2 Jahre Teilzeit.</li><li>Technik und Wirtschaft gibt es während der Lehre in Thun, Gesundheit und Soziales nur in Bern.</li><li>Du kannst dich auch ohne Lehrstelle anmelden. Mach das, eine Empfehlung im Nachhinein gibt es nicht.</li></ul></section>
    <section class="karte"><h2>Erst nach einer Lehre möglich</h2><p>Polizistin, Rettungssanitäterin, Pflegefachfrau, Physiotherapeutin, Sozialpädagogin, Bergführerin: Für diese Berufe brauchst du zuerst eine Lehre oder eine Matur. Wenn dich so etwas reizt, wähl eine Lehre, die dich dorthin bringt.</p></section>
    <section class="karte"><h2>BIZ Thun</h2><p>Gratis Beratung und Infothek, Scheibenstrasse 11C, 3600 Thun. Offen Montag bis Donnerstag 10–11.30 und 13.30–17 Uhr, Freitag 10–11.30 Uhr.</p>
      <div class="reihe"><a class="knopf" href="tel:+41316355900">${I.tel}031 635 59 00</a><a class="knopf ruhig" href="mailto:biz-thun@be.ch">${I.mail}biz-thun@be.ch</a></div></section>
    <section class="karte"><details><summary>Quellen und Stand</summary><ul class="punkte">${QUELLEN.map(([t, u]) => `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)}</li>`).join('')}</ul></details></section></div>`
}

// ---------- Blatt (Formulare)
const blatt = $('#blatt')
function oeffne(titel, felder, knopf, onSave) {
  blatt.innerHTML = `<form novalidate><div class="blattkopf"><h2 id="blatt-titel">${esc(titel)}</h2><button type="button" data-do="zu" aria-label="Schliessen">${I.zu}</button></div>${felder}<p class="klein" id="fehler" role="alert" style="color:var(--marke);font-weight:700" hidden></p><button class="knopf breit">${esc(knopf)}</button></form>`
  $('form', blatt).onsubmit = (e) => {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.target))
    const fehler = onSave(d)
    if (fehler) { const f = $('#fehler'); f.textContent = fehler; f.hidden = false; return }
    blatt.close(); zeichnen(true)
  }
  if (!blatt.open) blatt.showModal()
}
const wahl = (name, titel, werte, aktiv) => `<fieldset><legend>${esc(titel)}</legend><div class="chips">${werte.map(([v, t]) => `<label class="chip"><input type="radio" name="${name}" value="${esc(v)}" ${v === aktiv ? 'checked' : ''}>${esc(t)}</label>`).join('')}</div></fieldset>`
const feld = (id, titel, attr = '', wert = '') => `<div class="feld"><label for="f-${id}">${esc(titel)}</label><input id="f-${id}" name="${id}" ${attr} value="${esc(wert)}"></div>`
const text = (id, titel, platz = '', wert = '') => `<div class="feld"><label for="f-${id}">${esc(titel)}</label><textarea id="f-${id}" name="${id}" placeholder="${esc(platz)}">${esc(wert)}</textarea></div>`
const WIE = [['Telefon', 'Telefon'], ['Mail', 'Mail'], ['Besuch', 'Vorbeigegangen'], ['Formular', 'Online-Formular'], ['Bekannte', 'Über Bekannte']]
const eintrag = (wer, d) => ({ id: crypto.randomUUID(), zeit: Date.now(), wer, datum: d.datum || heute(), art: d.art, text: (d.text || '').trim(), ...(d.ergebnis ? { ergebnis: d.ergebnis } : {}) })

function formNeu(betriebId, art) {
  const b = BETRIEBE.find((x) => x.id === betriebId)
  const bestehend = b && S.kontakte.find((k) => k.betriebId === b.id)
  if (bestehend) return formNochmal(bestehend, art)
  const auswahl = b ? b.berufe : [...S.gemerkt, ...BERUFE.map((x) => x.id).filter((x) => !S.gemerkt.includes(x))]
  const vor = b ? (b.berufe.find((x) => S.gemerkt.includes(x)) ?? b.berufe[0]) : S.gemerkt[0] ?? ''
  oeffne(b ? b.name : 'Kontakt festhalten', `${b ? '' : `<div class="paar">${feld('betrieb', 'Betrieb', 'autocomplete="off"')}${feld('ort', 'Ort', 'autocomplete="off"')}</div>`}
    <div class="feld"><label for="f-beruf">Beruf</label><select id="f-beruf" name="beruf">${b ? '' : '<option value="">Noch offen</option>'}${auswahl.map((x) => `<option value="${x}" ${x === vor ? 'selected' : ''}>${esc(beruf[x].name)}</option>`).join('')}</select></div>
    ${wahl('art', 'Wie hast du dich gemeldet?', [...WIE, ['', 'Noch gar nicht']], art ?? 'Telefon')}
    ${feld('datum', 'Wann?', `type="date" max="${heute()}"`, heute())}
    ${text('text', 'Notiz', 'Mit wem hast du gesprochen? Was ist abgemacht?')}`, 'Speichern', (d) => {
    const name = b?.name ?? (d.betrieb || '').trim()
    if (!name) return 'Wie heisst der Betrieb?'
    const k = { id: crypto.randomUUID(), betriebId: b?.id ?? null, betrieb: name, ort: b?.ort ?? (d.ort || '').trim(), beruf: d.beruf, verlauf: [] }
    if (d.art) k.verlauf.push(eintrag('ich', d))
    S.kontakte.unshift(k); sichern(); toast('Gespeichert', ['Ansehen', () => (location.hash = `kontakt/${k.id}`)])
  })
}
function formNochmal(k, art) {
  oeffne(`Gemeldet bei ${k.betrieb}`, `${wahl('art', 'Wie?', WIE, art ?? 'Telefon')}${feld('datum', 'Wann?', `type="date" max="${heute()}"`, heute())}${text('text', 'Notiz', 'Mit wem hast du gesprochen? Was ist abgemacht?')}`, 'Speichern', (d) => { k.verlauf.push(eintrag('ich', d)); sichern(); toast('Gespeichert') })
}
function formAntwort(k) {
  oeffne(`Antwort von ${k.betrieb}`, `${wahl('ergebnis', 'Was kam zurück?', [['Zusage', 'Zusage'], ['Absage', 'Absage'], ['Rückfrage', 'Rückfrage oder später']], '')}
    ${wahl('art', 'Wie?', [['Telefon', 'Telefon'], ['Mail', 'Mail'], ['Brief', 'Brief'], ['persönlich', 'Persönlich']], 'Mail')}
    ${feld('datum', 'Wann?', `type="date" max="${heute()}"`, heute())}${text('text', 'Notiz', 'Was haben sie genau gesagt?')}`, 'Speichern', (d) => {
    if (!d.ergebnis) return 'Wähl aus, was zurückkam.'
    k.verlauf.push(eintrag('sie', d)); sichern()
    toast(d.ergebnis === 'Zusage' ? 'Super! Trag gleich den Termin ein.' : d.ergebnis === 'Absage' ? 'Schade. Eine Absage gehört dazu, der nächste Betrieb wartet.' : 'Gespeichert')
  })
}
function formTermin(k) {
  oeffne('Schnuppertermin', `<div class="paar">${feld('von', 'Von', 'type="date"', k.schnuppern?.von)}${feld('bis', 'Bis', 'type="date"', k.schnuppern?.bis)}</div>
    ${text('info', 'Gut zu wissen', 'Wann und wo, bei wem melden, was mitnehmen?', k.schnuppern?.info)}
    <p class="klein">Während der Schulzeit brauchst du eine Dispensation. Frag deine Klassenlehrperson früh genug.</p>`, 'Speichern', (d) => {
    if (!d.von) return 'Ab wann schnupperst du?'
    if (d.bis && d.bis < d.von) return 'Das Ende liegt vor dem Anfang.'
    k.schnuppern = { von: d.von, bis: d.bis || d.von, info: d.info.trim() }; sichern(); toast('Termin gespeichert')
  })
}
function formFazit(k) {
  oeffne('Wie war das Schnuppern?', `${wahl('wie', 'Dein Gefühl', [['Genau meins', 'Genau meins'], ['Hat mir gefallen', 'Hat mir gefallen'], ['Geht so', 'Geht so'], ['Nichts für mich', 'Nichts für mich']], k.fazit?.wie)}
    ${text('gut', 'Was hat dir gefallen?', '', k.fazit?.gut)}${text('schlecht', 'Was hat dir nicht gefallen?', '', k.fazit?.schlecht)}`, 'Speichern', (d) => {
    if (!d.wie) return 'Wähl zuerst dein Gefühl aus.'
    k.fazit = { wie: d.wie, gut: d.gut.trim(), schlecht: d.schlecht.trim() }; sichern(); toast('Gespeichert')
  })
}

// ---------- Sichern
async function exportieren() {
  const datei = new File([JSON.stringify(S, null, 1)], `schnupper-kompass-${heute()}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [datei] })) {
    try { await navigator.share({ files: [datei] }); return toast('Kopie gespeichert') } catch (e) { if (e.name === 'AbortError') return }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(datei), download: datei.name })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
async function importieren(datei) {
  let neu = null
  try { neu = pruefen(JSON.parse(await datei.text())) } catch { /* unten gemeldet */ }
  if (!neu) return toast('Das ist keine Kopie aus dieser App.')
  const vorher = S
  S = neu; sichern(); zeichnen(true)
  toast(`Geladen: ${neu.kontakte.length} Kontakte`, ['Rückgängig', () => { S = vorher; sichern(); zeichnen(true) }])
}

// ---------- Toast
let toastUhr
function toast(t, aktion) {
  const box = $('#toast')
  box.innerHTML = `<div><span>${esc(t)}</span>${aktion ? `<button>${esc(aktion[0])}</button>` : ''}</div>`
  if (aktion) $('button', box).onclick = () => { box.innerHTML = ''; aktion[1]() }
  clearTimeout(toastUhr); toastUhr = setTimeout(() => (box.innerHTML = ''), aktion ? 8000 : 4000)
}

// ---------- Navigation
const TAB = { entdecken: 'entdecken', beruf: 'entdecken', betriebe: 'betriebe', betrieb: 'betriebe', kontakte: 'kontakte', kontakt: 'kontakte', fahrplan: 'fahrplan' }
const rollen = {}
let jetzt = ''
let tiefe = 0
function zeichnen(bleiben) {
  const h = location.hash.slice(1) || 'entdecken'
  const cut = h.indexOf('/')
  const seite = cut < 0 ? h : h.slice(0, cut)
  const id = cut < 0 ? '' : decodeURIComponent(h.slice(cut + 1))
  const html = { entdecken: seiteEntdecken, beruf: () => seiteBeruf(id), betriebe: seiteBetriebe, betrieb: () => seiteBetrieb(id), kontakte: seiteKontakte, kontakt: () => seiteKontakt(id), fahrplan: seiteFahrplan }[seite] ?? seiteEntdecken
  const y = scrollY
  $('#inhalt').innerHTML = html()
  document.querySelectorAll('.tabs a').forEach((a) => (a.dataset.tab === (TAB[seite] ?? 'entdecken') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')))
  document.title = `${$('#inhalt h1')?.textContent ?? 'Start'} – Schnupper-Kompass`
  if (bleiben) scrollTo(0, y)
  else { scrollTo(0, rollen[h] && !cut ? 0 : cut < 0 ? (rollen[h] ?? 0) : 0); $('#inhalt').focus({ preventScroll: true }) }
  jetzt = h
}
addEventListener('hashchange', () => { tiefe++; blatt.open && blatt.close(); zeichnen() })
addEventListener('scroll', () => { if (jetzt) rollen[jetzt] = scrollY }, { passive: true })

const TUN = {
  vorschlag() { neuerVorschlag(); zeichnen(true) },
  filter(e) { filter = e.dataset.k; const x = $('.chips.roll').scrollLeft; zeichnen(true); $('.chips.roll').scrollLeft = x },
  interesse(e) {
    const an = umschalten(S.interessen, e.dataset.k)
    e.setAttribute('aria-pressed', an)
    // Beim ersten Wählen bleibt die Karte stehen, damit man mehrere antippen kann
    if (!blatt.open && !$('#fertig')) e.closest('.karte').insertAdjacentHTML('beforeend', '<button class="knopf breit" id="fertig" data-do="fertig">Passende Berufe zeigen</button>')
  },
  fertig() { filter = 'alle'; neuerVorschlag(); zeichnen(true) },
  interessen() { oeffne('Was machst du gern?', interessenChips(), 'Fertig', () => { neuerVorschlag() }) },
  hinweisweg() { S.hinweisWeg = true; sichern(); zeichnen(true) },
  zurueck() { tiefe > 0 ? history.back() : (location.hash = TAB[jetzt.split('/')[0]] ?? 'entdecken') },
  merken(e) { const an = umschalten(S.gemerkt, e.dataset.id); if (an) S.weg = S.weg.filter((x) => x !== e.dataset.id); if (bFilter.beruf === 'gemerkt' || !bFilter.beruf) bFilter.beruf = S.gemerkt.length ? 'gemerkt' : ''; sichern(); zeichnen(true); toast(an ? 'Gemerkt' : 'Nicht mehr gemerkt') },
  weg(e) { const an = umschalten(S.weg, e.dataset.id); if (an) S.gemerkt = S.gemerkt.filter((x) => x !== e.dataset.id); sichern(); zeichnen(true); toast(an ? 'Wird nicht mehr vorgeschlagen' : 'Wieder dabei') },
  allebetriebe(e) { bFilter = { beruf: e.dataset.id, text: '', min: 45, zeigen: 40 }; location.hash = 'betriebe'; rollen.betriebe = 0 },
  min(e) { bFilter.min = +e.dataset.k; bFilter.zeigen = 40; zeichnen(true) },
  mehr() { bFilter.zeigen += 40; $('#b-liste').innerHTML = betriebErgebnis() },
  neu(e) { formNeu(e.dataset.id) },
  // Anruf oder Mail startet der Link selbst, danach steht das Formular bereit
  gemeldet(e) { setTimeout(() => formNeu(e.dataset.id, e.dataset.art), 700) },
  nochmal(e) { formNochmal(finde(e)) }, antwort(e) { formAntwort(finde(e)) }, termin(e) { formTermin(finde(e)) }, fazit(e) { formFazit(finde(e)) },
  loeschen(e) {
    const i = S.kontakte.findIndex((k) => k.id === e.dataset.id), k = S.kontakte[i]
    S.kontakte.splice(i, 1); sichern(); location.hash = 'kontakte'
    toast('Gelöscht', ['Rückgängig', () => { S.kontakte.splice(i, 0, k); sichern(); zeichnen(true) }])
  },
  export: exportieren, import() { $('#datei').click() }, zu() { blatt.close() },
}
const finde = (e) => S.kontakte.find((k) => k.id === e.dataset.id)
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-do]')
  if (e) return TUN[e.dataset.do]?.(e)
  if (ev.target === blatt) blatt.close()
})
document.addEventListener('input', (ev) => { if (ev.target.id === 'b-text') { bFilter.text = ev.target.value; bFilter.zeigen = 40; $('#b-liste').innerHTML = betriebErgebnis() } })
document.addEventListener('change', (ev) => {
  const t = ev.target
  if (t.id === 'b-beruf') { bFilter.beruf = t.value; bFilter.zeigen = 40; $('#b-liste').innerHTML = betriebErgebnis() }
  if (t.id === 'datei' && t.files[0]) { importieren(t.files[0]); t.value = '' }
  if (t.dataset.schritt) umschalten(S.schritte, t.dataset.schritt)
})

// ---------- Start
try { await datenLaden() } catch { toast('Betriebe konnten nicht geladen werden. Bist du offline?') }
zeichnen()
navigator.storage?.persist?.()
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js')
