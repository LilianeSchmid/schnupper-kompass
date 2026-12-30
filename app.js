// Schnupper-Kompass. Oberfläche: Framework7 (lib/). Kein Server: alle Eingaben liegen in localStorage auf dem Gerät.
import { BERUFE, INTERESSEN, GRUPPEN, CHANCE, BM } from './daten/berufe.js'
import { SCHRITTE, QUELLEN } from './daten/fahrplan.js'

const SPEICHER = 'schnupper-kompass'
const $ = (s, e = document) => e.querySelector(s)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const beruf = Object.fromEntries(BERUFE.map((b) => [b.id, b]))
const kurzName = (id) => beruf[id]?.name.replace(/ \(.*\)$/, '') ?? id ?? ''

// ---------- Daten auf dem Gerät
const leer = () => ({ v: 1, interessen: [], gemerkt: [], weg: [], spaeter: [], kontakte: [], schritte: [], hinweisWeg: false })
let S = laden()
function laden() {
  try { return pruefen(JSON.parse(localStorage.getItem(SPEICHER))) ?? leer() } catch { return leer() }
}
function pruefen(x) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !Array.isArray(x.kontakte)) return null
  const s = leer()
  for (const k of ['interessen', 'gemerkt', 'weg', 'spaeter', 'schritte']) if (Array.isArray(x[k])) s[k] = x[k].filter((v) => typeof v === 'string')
  s.hinweisWeg = !!x.hinweisWeg
  s.kontakte = x.kontakte.filter((k) => k && k.id && k.betrieb).map((k) => ({ ...k, verlauf: Array.isArray(k.verlauf) ? k.verlauf : [] }))
  return s
}
function sichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(S)) } catch { toast('Speichern hat nicht geklappt. Ist der private Modus an?') }
}
const umschalten = (liste, wert) => { const i = liste.indexOf(wert); i < 0 ? liste.push(wert) : liste.splice(i, 1); sichern(); return i < 0 }

// ---------- Datum
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const alsDatum = (s) => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t) }
const schoen = (s) => (s ? alsDatum(s).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long' }) : '')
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
const sucheLink = (art, id) => `https://www.berufsberatung.ch/de/suche/${art}?profession=${FAKTEN[id]?.prof}&mode=city&radius=30&location=thun-be-ch`

// ---------- Bausteine (Markup nach Framework7)
const icon = (n, k = '') => `<i class="icon f7-icons ${k}" aria-hidden="true">${n}</i>`
const zeit = (min) => `<span class="zeit">${min === 0 ? 'Thun' : `${min} min`}</span>`
const titel = (t) => `<div class="block-title" role="heading" aria-level="2">${esc(t)}</div>`
const liste = (z, k = '') => `<div class="list list-strong inset list-dividers-ios ${k}"><ul>${z}</ul></div>`
const fuss = (t) => `<div class="block-footer">${t}</div>`
// Zeile mit Titel, Wert rechts, kleinem Text darunter
const zeile = (t, { wert = '', unten = '', media = '' } = {}) => `<li><div class="item-content">${media ? `<div class="item-media">${media}</div>` : ''}<div class="item-inner"><div class="item-title">${esc(t)}</div>${wert ? `<div class="item-after">${esc(wert)}</div>` : ''}${unten ? `<div class="item-footer">${esc(unten)}</div>` : ''}</div></div></li>`
const linkZeile = (t, href, { wert = '', media = '', attr = '', k = '' } = {}) => `<li><a class="item-link item-content ${k}" href="${esc(href)}" ${attr}>${media ? `<div class="item-media">${icon(media)}</div>` : ''}<div class="item-inner"><div class="item-title">${esc(t)}</div>${wert ? `<div class="item-after">${esc(wert)}</div>` : ''}</div></a></li>`
const aussen = (t, href, media = '') => `<li class="no-chevron"><a class="item-link item-content external" href="${esc(href)}" target="_blank" rel="noopener">${media ? `<div class="item-media">${icon(media)}</div>` : ''}<div class="item-inner"><div class="item-title">${esc(t)}</div><div class="item-after">${icon('arrow_up_right', 'aussen')}</div></div></a></li>`
const tun = (t, was, id = '', { media = '', k = '' } = {}) => `<li class="no-chevron"><a class="item-link item-content ${k}" href="#" role="button" data-do="${was}" data-id="${esc(id)}">${media ? `<div class="item-media">${icon(media)}</div>` : ''}<div class="item-inner"><div class="item-title tun">${esc(t)}</div></div></a></li>`
const mediaZeile = ({ href, t, rechts = '', sub = '', text = '', k = '' }) => `<li><a class="item-link item-content" href="${esc(href)}"><div class="item-inner"><div class="item-title-row"><div class="item-title">${esc(t)}</div><div class="item-after">${rechts}</div></div>${sub ? `<div class="item-subtitle">${esc(sub)}</div>` : ''}${text ? `<div class="item-text ${k}">${esc(text)}</div>` : ''}</div></a></li>`
const klapp = (t, inhalt) => `<li class="accordion-item"><a class="item-link item-content" href="#"><div class="item-inner"><div class="item-title">${esc(t)}</div></div></a><div class="accordion-item-content"><div class="block">${inhalt}</div></div></li>`
const knopf = (t, was, id = '') => `<div class="block"><button type="button" class="button button-fill button-round button-large" data-do="${was}" data-id="${esc(id)}">${esc(t)}</button></div>`
const kopf = (t, unten = '') => `<div class="block kopf"><h1>${esc(t)}</h1>${unten}</div>`
const segment = (was, werte, aktiv) => `<div class="block segmentblock"><div class="segmented segmented-strong" role="group">${werte.map(([v, t]) => `<button type="button" class="button ${v === aktiv ? 'button-active' : ''}" aria-pressed="${v === aktiv}" data-do="${was}" data-k="${v}">${esc(t)}</button>`).join('')}<span class="segmented-highlight"></span></div></div>`
const nichts = (t) => `<div class="block block-strong inset"><p>${esc(t)}</p></div>`

// ---------- Entdecken
let ansicht = 'fuer'
const treffer = (b) => b.passt.filter((p) => S.interessen.includes(p))
const passtZu = (b) => (treffer(b).length ? `Passt zu: ${treffer(b).map((p) => INTERESSEN[p]).join(', ')}` : '')
// Ein Beruf liegt auf genau einem Stapel oder ist noch offen. Gibt zurück, wie man den Schritt rückgängig macht.
const STAPEL = ['gemerkt', 'weg', 'spaeter']
function ablegen(id, wo) {
  const war = STAPEL.find((l) => S[l].includes(id)), stelle = war ? S[war].indexOf(id) : 0
  const raus = () => { for (const l of STAPEL) S[l] = S[l].filter((x) => x !== id) }
  raus(); if (wo) S[wo].push(id); sichern()
  return () => { raus(); if (war) S[war].splice(stelle, 0, id); sichern() }
}
const wahlKnopf = (b, was) => {
  const an = S[was].includes(b.id), herz = was === 'gemerkt'
  return `<button type="button" class="wahl ${herz ? 'ja' : ''}" data-do="${herz ? 'merken' : 'weg'}" data-id="${b.id}" aria-pressed="${an}" aria-label="${esc(kurzName(b.id))}: ${herz ? 'merken' : 'nichts für mich'}">${icon(herz ? (an ? 'heart_fill' : 'heart') : an ? 'xmark_circle_fill' : 'xmark')}</button>`
}
const berufZeile = (b, mitGrund) => `<li class="berufzeile no-chevron"><a class="item-link item-content" href="/beruf/${b.id}/"><div class="item-inner"><div class="item-title-row"><div class="item-title">${esc(b.name)}</div></div><div class="item-subtitle">${esc(b.kurz)}</div>${mitGrund && passtZu(b) ? `<div class="item-text grund">${esc(passtZu(b))}</div>` : ''}</div></a>${wahlKnopf(b, 'weg')}${wahlKnopf(b, 'gemerkt')}</li>`
const BERGE = `<svg class="berge" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path fill="var(--berg-fern)" d="M0 206 26 184l18 10 30-34 17 15 24-27 28 33 21-13 34 34 202 40v52H0z"/><path fill="var(--firn)" d="m74 160 17 15 24-27 14 17-10 3-8-6-11 14-10-6-9 6-13-3z"/>
<path fill="var(--berg)" d="M112 262 200 158l34-34 22-30 34-44 26 34 20 18 30 42 34 36v82z"/><path fill="var(--firn)" d="m290 50 26 34 13 12-12 3-8 17-11-15-12 13-9-19-10 8-6-9z"/>
<path fill="var(--berg-nah)" d="M0 250c52-10 96-6 150 2s150-6 250-4v52H0z"/><path fill="none" stroke="var(--berg)" stroke-width="2.5" stroke-linecap="round" d="M150 272h46m16 0h20M262 286h64M196 288h22"/></svg>`

// Kartenstapel: was am besten passt zuerst, sonst abwechselnd aus allen Gruppen; «Später» kommt am Schluss nochmals
const MISCHUNG = BERUFE.map((b) => [b, BERUFE.filter((x) => x.g === b.g).indexOf(b)]).sort((x, y) => x[1] - y[1]).map(([b]) => b)
const offene = () => [...MISCHUNG.filter((b) => !STAPEL.some((l) => S[l].includes(b.id))).sort((x, y) => treffer(y).length - treffer(x).length), ...S.spaeter.map((id) => beruf[id]).filter(Boolean)]
const lehrlohn = (b) => { const l = b.lehrlohn ?? FAKTEN[b.id]?.lohn ?? []; return l.length ? `${String(l[0]).split('–')[0]} bis ${String(l.at(-1)).split('–').at(-1)} Fr.` : 'keine Angabe' }
const arbeitslos = (b) => (b.alq ? `${b.alq} %, erhöht` : b.alq === null ? 'unter 5 %' : 'noch offen')
const karte = (b, oben) => `<article class="karte ${oben ? 'oben' : 'unten'}" data-id="${b.id}" ${oben ? '' : 'inert aria-hidden="true"'}>
    <div class="panorama">${BERGE}<h2 class="schild">${esc(kurzName(b.id))}</h2></div>
    <div class="karteninhalt"><dl>${[['Lohn in der Lehre', lehrlohn(b)], ['Lohn danach', b.lohn ? `${b.lohn[0]} Fr.` : 'keine Angabe'], ['Aussichten bis 2032', CHANCE[b.chance]], ['Arbeitslosigkeit', arbeitslos(b)]].map(([t, w]) => `<div><dt>${t}</dt><dd>${esc(w)}</dd></div>`).join('')}</dl>
      <p>${esc(b.kurz)}</p>
      <ul><li>${icon('hand_thumbsup_fill', 'gruen')}<span>${esc(b.plus[0])}</span></li><li>${icon('hand_thumbsdown_fill', 'rot')}<span>${esc(b.minus[0])}</span></li></ul>
      <a class="mehr" href="/beruf/${b.id}/" draggable="false">Mehr zum Beruf ${icon('chevron_right')}</a></div>
    <span class="stempel ja" aria-hidden="true">${ansicht === 'gemerkt' ? 'Behalten' : 'Merken'}</span><span class="stempel nein" aria-hidden="true">Nichts für mich</span></article>`
// Drei Stapel mit denselben Gesten: offene, gemerkte und aussortierte Berufe. Was auf seinem Stapel bleibt, wandert nach hinten.
const zuletzt = { fuer: [], gemerkt: [], weg: [] } // letzte Karten je Stapel, für «Zurück»
const runde = { gemerkt: [], weg: [] }
const kartenVon = (a) => (a === 'fuer' ? offene() : [...S[a].filter((x) => !runde[a].includes(x)), ...runde[a].filter((x) => S[a].includes(x))].map((x) => beruf[x]).filter(Boolean))
function stapel(leer) {
  const [a, b] = kartenVon(ansicht), da = zuletzt[ansicht].length
  const k = (was, name, zeichen, klasse = '', attr = '') => `<button type="button" class="${klasse}" data-do="${was === 'zurueck' ? was : 'karte'}" data-k="${was}" ${attr}>${icon(zeichen)}<span>${name}</span></button>`
  return `<section class="stapelbereich" aria-label="Berufe als Karten">${a ? `<div class="stapel">${b ? karte(b) : ''}${karte(a, true)}</div>` : leer}
    ${a || da ? `<div class="wahlleiste">${k('zurueck', 'Zurück', 'arrow_uturn_left', '', da ? '' : 'disabled')}${a ? k('weg', 'Nein', 'xmark', 'gross nein') + k('gemerkt', ansicht === 'gemerkt' ? 'Behalten' : 'Merken', 'heart_fill', 'gross ja') : ''}${a && ansicht === 'fuer' ? k('spaeter', 'Später', 'arrow_2_circlepath') : ''}</div>` : ''}</section>`
}
const ALLES_SORTIERT = `<div class="block block-strong inset"><p>Du hast alle Berufe sortiert. Schau dir jetzt die gemerkten in Ruhe an und such dir Betriebe zum Schnuppern.</p><button type="button" class="button button-fill button-round button-large" data-do="ansicht" data-k="gemerkt">Gemerkte anschauen</button></div>`
function entdecken() {
  return { titel: 'Entdecken', gross: true, inhalt: `${installHinweis()}
    ${segment('ansicht', [['fuer', 'Für dich'], ['alle', 'Alle'], ['gemerkt', 'Gemerkt'], ['weg', 'Nein']], ansicht)}
    ${{ fuer: fuerDich, alle: alleBerufe, gemerkt: () => sortierte('gemerkt', 'Deine gemerkten Berufe', 'Noch nichts gemerkt. Tippe bei einem Beruf auf das Herz oder wisch seine Karte nach rechts.'), weg: () => sortierte('weg', 'Nichts für mich', 'Noch nichts aussortiert. Was du nach links wischst oder mit dem Kreuz entfernst, findest du hier wieder.') }[ansicht]()}` }
}
function fuerDich() {
  if (!S.interessen.length) return `<div class="block block-strong inset"><p>Sag, was du gern machst. Dann kommen passende Berufe zuerst.</p><button type="button" class="button button-fill button-round button-large" data-do="interessen">Interessen wählen</button></div>${stapel(ALLES_SORTIERT)}`
  const l = BERUFE.map((b, i) => [b, i]).filter(([b]) => treffer(b).length && !S.weg.includes(b.id)).sort((x, y) => treffer(y[0]).length - treffer(x[0]).length || x[1] - y[1])
  return stapel(ALLES_SORTIERT) + (l.length ? titel('Passt zu dir') + liste(l.map(([b]) => berufZeile(b, true)).join(''), 'media-list') : '') + liste(tun('Interessen ändern', 'interessen'))
}
const alleBerufe = () => Object.entries(GRUPPEN).map(([g, t]) => titel(t) + liste(BERUFE.filter((b) => b.g === g && !S.weg.includes(b.id)).map((b) => berufZeile(b)).join(''), 'media-list')).join('')
function sortierte(wo, name, leer) {
  const l = S[wo].filter((x) => beruf[x])
  return stapel(nichts(leer)) + (l.length ? titel(name) + liste(l.map((id) => berufZeile(beruf[id])).join(''), 'media-list') : '')
}
function installHinweis() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone || S.hinweisWeg) return ''
  return titel('Zuerst auf den Home-Bildschirm') + liste(`${zeile('In Safari auf Teilen tippen', { media: icon('square_arrow_up'), unten: 'Je nach iPhone zuerst auf die drei Punkte' })}${zeile('«Zum Home-Bildschirm» wählen', { media: icon('plus_app') })}${zeile('Die App ab jetzt dort öffnen', { media: icon('compass'), unten: 'Was du hier im Browser einträgst, ist in der App nicht dabei' })}${tun('Verstanden', 'hinweisweg')}`)
}

// ---------- Beruf
function berufSeite(id) {
  const b = beruf[id]
  if (!b) return { titel: 'Beruf', inhalt: nichts('Diesen Beruf gibt es hier nicht.') }
  const f = FAKTEN[id] ?? {}
  const lohn = b.lehrlohn ?? f.lohn ?? []
  const nah = betriebeFuer(id)
  const gemerkt = S.gemerkt.includes(id), weg = S.weg.includes(id)
  const alq = b.alq ? [`${b.alq} %, erhöht`, 'Steht auf der Bundesliste 2027 der Berufe ab 5 %'] : b.alq === null ? ['unter 5 %', 'Nicht auf der Bundesliste der Berufe ab 5 %. Genauer gibt es die Zahl nicht'] : ['noch offen', 'Der Beruf ist zu neu für eine Zahl']
  return { titel: kurzName(id), rechts: `<a href="#" role="button" class="link icon-only" data-do="merken" data-id="${id}" aria-pressed="${gemerkt}" aria-label="Merken">${icon(gemerkt ? 'heart_fill' : 'heart', gemerkt ? 'rot' : '')}</a>`,
    inhalt: `${kopf(b.name, `<p>${esc(b.kurz)}</p>`)}
    ${titel('So kann ein Tag aussehen')}${liste(b.tag.map(([z, t]) => zeile(t, { media: `<time>${z}</time>` })).join(''))}
    ${fuss('Ein Beispiel. Beim Schnuppern findest du heraus, wie es wirklich ist.')}
    ${titel('Schön daran')}${liste(b.plus.map((t) => zeile(t, { media: icon('hand_thumbsup_fill', 'gruen') })).join(''))}
    ${titel('Weniger schön')}${liste(b.minus.map((t) => zeile(t, { media: icon('hand_thumbsdown_fill', 'rot') })).join(''))}
    ${titel('Betriebe zum Schnuppern')}${nah.length ? liste(nah.slice(0, 3).map((x) => betriebZeile(x, true)).join('') + (nah.length > 3 ? mediaZeile({ href: `/beruf/${id}/betriebe/`, t: `Alle ${nah.length} Betriebe` }) : ''), 'media-list') : nichts('In der Nähe von Thun steht gerade kein Betrieb auf der offiziellen Liste.')}
    ${liste(`${b.link ? aussen(...b.link) : ''}${aussen('Neuste Schnupperadressen', sucheLink('schnupperadressen', id))}${aussen('Offene Lehrstellen', sucheLink('lehrstellen', id))}`)}
    ${titel('Lohn in der Lehre')}${liste(lohn.map((l, i) => zeile(`${i + 1}. Lehrjahr`, { wert: `${l} Fr.` })).join(''))}
    ${fuss(`Pro Monat, brutto. ${esc(b.lehrlohnInfo ?? 'Empfehlung der Verbände, der Betrieb kann abweichen')}.`)}
    ${titel('Zahlen')}${liste(`${zeile('Dauer der Lehre', { wert: f.dauer, unten: f.schule ? `Schule: ${f.schule}` : '' })}
      ${zeile('Lohn nach der Lehre', { wert: b.lohn ? `${b.lohn[0]} Fr.` : 'keine Angabe', unten: b.lohn ? b.lohn[1] : 'Keine verlässliche Zahl gefunden. Frag beim Schnuppern' })}
      ${zeile('Arbeitslosigkeit', { wert: alq[0], unten: alq[1] })}
      ${zeile('Aussichten bis 2032', { wert: CHANCE[b.chance], unten: b.warum })}`)}
    ${fuss('Die Aussichten sind eine Einschätzung, keine Garantie.')}
    ${titel('Berufsmatur')}<div class="block block-strong inset"><p><b>${BM[b.bm][0]}.</b> ${BM[b.bm][1]}</p></div>
    ${titel('Was danach möglich ist')}${liste(b.danach.map((t) => zeile(t)).join(''))}
    ${liste(`${aussen('Offizielle Beschreibung', `https://www.berufsberatung.ch/de/berufe/${id}-efz`)}${tun(weg ? 'Doch wieder vorschlagen' : 'Nichts für mich', 'weg', id)}`)}` }
}

// ---------- Betriebe
const suchen = { alle: { beruf: S.gemerkt.length ? 'gemerkt' : '', text: '', min: 30, zeigen: 40 } }
const betriebZeile = (b, ohneBeruf) => {
  const k = S.kontakte.find((x) => x.betriebId === b.id)
  const namen = b.berufe.map(kurzName)
  return mediaZeile({ href: `/betrieb/${b.i}/`, t: b.name, rechts: zeit(b.min), sub: ohneBeruf ? b.ort : `${b.ort} · ${namen.slice(0, 2).join(', ')}${namen.length > 2 ? ` und ${namen.length - 2} mehr` : ''}`, text: k ? stand(k).text : '', k: k ? stand(k).c : '' })
}
function ergebnis(key) {
  const f = suchen[key]
  const t = f.text.trim().toLowerCase()
  const l = BETRIEBE.filter((b) => b.min <= f.min && (!f.beruf || (f.beruf === 'gemerkt' ? b.berufe.some((x) => S.gemerkt.includes(x)) : b.berufe.includes(f.beruf))) && (!t || `${b.name} ${b.ort} ${b.plz}`.toLowerCase().includes(t)))
  if (!l.length) return nichts(f.beruf === 'gemerkt' && !S.gemerkt.length ? 'Du hast noch keinen Beruf gemerkt.' : 'Nichts gefunden. Nimm eine längere Reisezeit oder einen anderen Beruf.')
  return titel(`${l.length} ${l.length === 1 ? 'Betrieb' : 'Betriebe'}, die nächsten zuerst`) + liste(l.slice(0, f.zeigen).map((b) => betriebZeile(b, key !== 'alle')).join(''), 'media-list') + (l.length > f.zeigen ? liste(tun('Mehr anzeigen', 'mehr', key)) : '')
}
const reisezeit = (key) => segment('min', [[10, '10 min'], [30, '30 min'], [45, '45 min']], suchen[key].min)
const listeNeu = (el, key) => { $('[data-ergebnis]', el).innerHTML = ergebnis(key) }
function betriebeSeite() {
  const f = suchen.alle
  const opt = (v, t) => `<option value="${v}" ${f.beruf === v ? 'selected' : ''}>${esc(t)}</option>`
  return { titel: 'Betriebe', gross: true, inhalt: `
    <form class="searchbar searchbar-inline" role="search"><div class="searchbar-input-wrap"><input type="search" placeholder="Name oder Ort" aria-label="Name oder Ort" autocomplete="off" value="${esc(f.text)}"><i class="searchbar-icon"></i><span class="input-clear-button"></span></div></form>
    <div data-key="alle">${reisezeit('alle')}</div>
    ${liste(`<li><a class="item-link smart-select smart-select-init" data-open-in="page" data-close-on-select="true" data-searchbar="true" data-searchbar-placeholder="Beruf suchen" data-page-title="Beruf"><select name="beruf" id="b-beruf">${opt('', 'Alle Berufe')}${opt('gemerkt', 'Gemerkte Berufe')}${Object.entries(GRUPPEN).map(([g, t]) => `<optgroup label="${esc(t)}">${BERUFE.filter((b) => b.g === g).map((b) => opt(b.id, kurzName(b.id))).join('')}</optgroup>`).join('')}</select><div class="item-content"><div class="item-inner"><div class="item-title">Beruf</div><div class="item-after"></div></div></div></a></li>`)}
    <div data-ergebnis="alle">${ergebnis('alle')}</div>
    ${fuss('Der gelbe Pfeil zeigt die ÖV-Zeit ab Bahnhof Thun bis zum Ort. Adressen aus der offiziellen Schnupperliste, Stand 30.12.2026. Ob gerade ein Platz frei ist, erfährst du beim Betrieb.')}`,
  neu: (el) => listeNeu(el, 'alle') }
}
function berufBetriebe(id) {
  suchen[id] ??= { beruf: id, text: '', min: 45, zeigen: 40 }
  return { titel: 'Betriebe', inhalt: `${kopf(kurzName(id))}<div data-key="${id}">${reisezeit(id)}</div><div data-ergebnis="${id}">${ergebnis(id)}</div>`, neu: (el) => listeNeu(el, id) }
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

function betriebSeite(i) {
  const b = BETRIEBE[+i]
  if (!b) return { titel: 'Betrieb', inhalt: nichts('Diesen Betrieb gibt es in der Liste nicht mehr.') }
  const k = S.kontakte.find((x) => x.betriebId === b.id)
  const name = kurzName(b.berufe.find((x) => S.gemerkt.includes(x)) ?? b.berufe[0])
  const melden = (t, art, href, media, wert) => linkZeile(t, href, { media, wert, k: 'external', attr: `data-do="gemeldet" data-art="${art}" data-id="${b.i}"` })
  return { titel: b.name, inhalt: `${kopf(b.name, `<p>${esc([b.strasse, `${b.plz} ${b.ort}`].filter(Boolean).join(', '))}</p><p>${zeit(b.min)}</p>`)}
    ${k ? titel('Dein Kontakt') + liste(kontaktZeile(k), 'media-list') : ''}
    ${liste(`${b.tel ? melden('Anrufen', 'Telefon', `tel:${b.tel}`, 'phone_fill', telSchoen(b.tel)) : ''}${b.mail ? melden('Mail schreiben', 'Mail', mailLink(b, name), 'envelope_fill') : ''}
      ${b.web ? aussen('Website', b.web, 'globe') : ''}${aussen('Auf der Karte zeigen', `https://maps.apple.com/?q=${encodeURIComponent(`${b.name}, ${b.strasse}, ${b.plz} ${b.ort}`)}`, 'map_pin_ellipse')}`)}
    ${liste(klapp('Spickzettel fürs Telefon', `<p class="spick">${esc(spick(name))}</p>`), 'accordion-list')}
    ${k ? '' : knopf('Kontakt festhalten', 'neu', b.i)}
    ${titel('Berufe hier')}${liste(b.berufe.map((x) => linkZeile(beruf[x].name, `/beruf/${x}/`)).join(''))}` }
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
  if (!ich) return { g: 'dran', c: 'dran', text: 'Noch nicht gemeldet' }
  if (tageSeit(ich.datum) >= 7) return { g: 'dran', c: 'dran', text: `Keine Antwort seit ${tageSeit(ich.datum)} Tagen, frag nach` }
  return { g: 'wartet', c: '', text: `Gemeldet ${vorTagen(ich.datum)}, wartet auf Antwort` }
}
const kontaktZeile = (k) => mediaZeile({ href: `/kontakt/${k.id}/`, t: k.betrieb, sub: [kurzName(k.beruf), k.ort].filter(Boolean).join(' · '), text: stand(k).text, k: `status ${stand(k).c}` })

function kontakteSeite() {
  const gruppen = { dran: 'Du bist dran', wartet: 'Wartet auf Antwort', termin: 'Schnuppern abgemacht', fertig: 'Abgeschlossen' }
  return { titel: 'Kontakte', gross: true, rechts: `<a href="#" role="button" class="link icon-only" data-do="neu" aria-label="Kontakt festhalten">${icon('plus')}</a>`, inhalt: `${S.kontakte.length
    ? Object.entries(gruppen).map(([g, t]) => { const l = S.kontakte.filter((k) => stand(k).g === g); return l.length ? titel(t) + liste(l.map(kontaktZeile).join(''), 'media-list') : '' }).join('')
    : `<div class="block block-strong inset"><p>Hier siehst du, bei wem du dich gemeldet hast und was zurückkam.</p><p>Such einen Betrieb aus und tippe auf «Anrufen». Danach kannst du den Anruf gleich festhalten.</p><a href="#view-betriebe" class="tab-link button button-fill button-round button-large">Betriebe anschauen</a></div>`}
    ${liste(linkZeile('Meine Daten sichern', '/daten/', { media: 'tray_arrow_down' }))}` }
}
function kontaktSeite(id) {
  const k = S.kontakte.find((x) => x.id === id)
  if (!k) return { titel: 'Kontakt', inhalt: nichts('Dieser Kontakt ist gelöscht.') }
  const s = k.schnuppern
  const vorbei = s?.von && (s.bis || s.von) < heute()
  const zusage = k.verlauf.some((e) => e.ergebnis === 'Zusage')
  const haupt = s?.von && (!vorbei || k.fazit) ? '' : vorbei ? 'fazit' : zusage ? 'termin' : letzte(k, 'ich') ? 'antwort' : 'nochmal'
  const aktionen = { antwort: ['Antwort eintragen', 'tray_arrow_down'], nochmal: [letzte(k, 'ich') ? 'Nochmals gemeldet' : 'Ich habe mich gemeldet', 'paperplane'], termin: [s?.von ? 'Termin ändern' : 'Schnuppertermin eintragen', 'calendar'], ...(vorbei ? { fazit: [k.fazit ? 'Fazit ändern' : 'Wie war es?', 'star'] } : {}) }
  const b = BETRIEBE.find((x) => x.id === k.betriebId)
  const was = { Telefon: 'Angerufen', Mail: 'Mail geschrieben', Besuch: 'Vorbeigegangen', Formular: 'Online angemeldet', Bekannte: 'Über Bekannte gefragt' }
  return { titel: k.betrieb, inhalt: `${kopf(k.betrieb, `<p>${esc([kurzName(k.beruf), k.ort].filter(Boolean).join(' · '))}</p><p class="status ${stand(k).c}">${esc(stand(k).text)}</p>`)}
    ${haupt ? knopf(aktionen[haupt][0], haupt, id) : ''}
    ${s?.von ? titel('Schnuppern') + liste(`${zeile('Von', { wert: schoen(s.von) })}${s.bis && s.bis !== s.von ? zeile('Bis', { wert: schoen(s.bis) }) : ''}${s.info ? zeile('Gut zu wissen', { unten: s.info }) : ''}`) : ''}
    ${k.fazit ? titel('Mein Fazit') + liste(`${zeile(k.fazit.wie)}${k.fazit.gut ? zeile('Hat mir gefallen', { unten: k.fazit.gut }) : ''}${k.fazit.schlecht ? zeile('Hat mir nicht gefallen', { unten: k.fazit.schlecht }) : ''}`) : ''}
    ${titel('Verlauf')}${k.verlauf.length ? liste(k.verlauf.slice().reverse().map((e) => zeile(e.wer === 'ich' ? was[e.art] ?? 'Gemeldet' : `${e.ergebnis} (${e.art})`, { wert: schoen(e.datum), unten: e.text })).join(''), 'verlauf') : nichts('Noch nichts eingetragen.')}
    ${liste(Object.entries(aktionen).filter(([a]) => a !== haupt).map(([a, [t, i]]) => tun(t, a, id, { media: i })).join('') + (b ? linkZeile('Telefon, Mail und Adresse', `/betrieb/${b.i}/`, { media: 'building_2' }) : ''))}
    ${liste(tun('Kontakt löschen', 'loeschen', id, { k: 'gefahr' }))}` }
}
const datenSeite = () => ({ titel: 'Meine Daten', inhalt: `${kopf('Meine Daten sichern', '<p>Alles, was du einträgst, liegt nur auf diesem Gerät. Wenn du die App löschst oder das Handy verlierst, ist es weg. Speichere darum ab und zu eine Kopie, zum Beispiel in «Dateien».</p>')}
  ${liste(tun('Kopie speichern', 'export', '', { media: 'square_arrow_up' }) + tun('Kopie laden', 'import', '', { media: 'square_arrow_down' }))}<input type="file" id="datei" accept="application/json,.json" hidden>` })

// ---------- Fahrplan
const punkteListe = (l) => `<ul class="punkte">${l.map((t) => `<li>${t}</li>`).join('')}</ul>`
const fahrplanSeite = () => ({ titel: 'Fahrplan', gross: true, neu: (el) => el.querySelectorAll('[data-schritt]').forEach((c) => { c.checked = S.schritte.includes(c.dataset.schritt) }), inhalt: `<div class="block"><p>Für alle, die jetzt in der 8. Klasse sind und im August 2028 mit der Lehre starten.</p></div>
  ${SCHRITTE.map((s) => `${titel(s.wann)}${liste(`<li><div class="item-content"><div class="item-inner"><div class="item-title"><b>${esc(s.titel)}</b>${s.text ? `<div class="item-footer">${esc(s.text)}</div>` : ''}</div></div></div></li>
    ${(s.punkte ?? []).map((p) => `<li><label class="item-checkbox item-checkbox-icon-start item-content"><input type="checkbox" data-schritt="${p.id}" ${S.schritte.includes(p.id) ? 'checked' : ''}><i class="icon icon-checkbox"></i><div class="item-inner"><div class="item-title">${esc(p.t)}</div></div></label></li>`).join('')}
    ${(s.links ?? []).map(([t, u]) => aussen(t, u)).join('')}`)}`).join('')}
  ${titel('Gut zu wissen')}${liste(`${klapp('Berufsmatur kurz erklärt', punkteListe(['Mit der Berufsmatur kannst du nach der Lehre an eine Fachhochschule.', 'Während der Lehre heisst sie BM1: mehr Schule, rund 2 bis 2½ Tage pro Woche. Der Betrieb muss einverstanden sein.', 'Danach heisst sie BM2: 1 Jahr Vollzeit oder 2 Jahre Teilzeit.', 'Technik und Wirtschaft gibt es während der Lehre in Thun, Gesundheit und Soziales nur in Bern.', 'Du kannst dich auch ohne Lehrstelle anmelden. Mach das, eine Empfehlung im Nachhinein gibt es nicht.']))}
    ${klapp('Erst nach einer Lehre möglich', '<p>Polizistin, Rettungssanitäterin, Pflegefachfrau, Physiotherapeutin, Sozialpädagogin, Bergführerin: Für diese Berufe brauchst du zuerst eine Lehre oder eine Matur. Wenn dich so etwas reizt, wähl eine Lehre, die dich dorthin bringt.</p>')}
    ${klapp('Quellen und Stand', punkteListe(QUELLEN.map(([t, u]) => (u ? `<a class="external" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)))))}`, 'accordion-list')}
  ${titel('BIZ Thun')}${liste(`${zeile('Gratis Beratung und Infothek', { unten: 'Scheibenstrasse 11C, 3600 Thun\nMo bis Do 10–11.30 und 13.30–17 Uhr\nFr 10–11.30 Uhr' })}${linkZeile('Anrufen', 'tel:+41316355900', { media: 'phone_fill', wert: '031 635 59 00', k: 'external' })}${linkZeile('Mail schreiben', 'mailto:biz-thun@be.ch', { media: 'envelope_fill', k: 'external' })}`)}` })

// ---------- Seiten zeichnen
const SEITEN = { entdecken, beruf: berufSeite, berufbetriebe: berufBetriebe, betriebe: betriebeSeite, betrieb: betriebSeite, kontakte: kontakteSeite, kontakt: kontaktSeite, daten: datenSeite, fahrplan: fahrplanSeite }
function seite(name, id = '') {
  const x = SEITEN[name](id)
  return `<div class="page ${x.gross ? 'page-with-navbar-large' : ''}" data-seite="${name}" data-id="${esc(id)}">
    <div class="navbar ${x.gross ? 'navbar-large' : ''}"><div class="navbar-bg"></div><div class="navbar-inner">
      ${x.gross ? '' : '<div class="left"><a class="link back" href="#" aria-label="Zurück"><i class="icon icon-back"></i></a></div>'}
      <div class="title ${x.gross ? '' : 'spaeter'}">${esc(x.titel)}</div>${x.rechts ? `<div class="right">${x.rechts}</div>` : ''}
      ${x.gross ? `<div class="title-large"><h1 class="title-large-text">${esc(x.titel)}</h1></div>` : ''}</div></div>
    <div class="page-content">${x.inhalt}</div></div>`
}
// Nach jeder Änderung alle Seiten auffrischen, die gerade offen sind. Der Scrollstand bleibt.
function neu() {
  const f = document.activeElement?.closest('[data-do]')?.dataset
  for (const p of document.querySelectorAll('.page[data-seite]')) {
    const x = SEITEN[p.dataset.seite](p.dataset.id)
    if (x.neu) { x.neu(p); continue }
    $('.page-content', p).innerHTML = x.inhalt
    if (x.rechts) $('.navbar .right', p).innerHTML = x.rechts
  }
  if (f) [...document.querySelectorAll('.tab-active .page-current [data-do]')].find((e) => e.dataset.do === f.do && e.dataset.k === f.k && e.dataset.id === f.id)?.focus({ preventScroll: true })
}

// ---------- Formulare
let nr = 0
function formular(name, vorspann, felder, onSave, knopfText = 'Sichern') {
  const kennung = `formular-${++nr}`
  const p = app.popup.create({
    closeByBackdropClick: false,
    content: `<div class="popup"><div class="page"><div class="navbar"><div class="navbar-bg"></div><div class="navbar-inner"><div class="left"><a class="link popup-close" href="#" role="button">Abbrechen</a></div><div class="title">${esc(name)}</div><div class="right"><button type="submit" form="${kennung}" class="link sichern">${esc(knopfText)}</button></div></div></div>
      <div class="page-content"><form id="${kennung}" novalidate>${vorspann ? `<div class="block kopf"><h1>${esc(vorspann)}</h1></div>` : ''}<div class="block fehler" role="alert" hidden></div>${felder}</form></div></div></div>`,
    on: { closed: (x) => { const { el } = x; setTimeout(() => { p.destroy(); el.remove() }) } },
  })
  p.open()
  const f = $('form', p.el)
  f.onsubmit = (e) => {
    e.preventDefault()
    const daten = new FormData(f)
    const fehler = onSave(Object.fromEntries(daten), daten)
    if (fehler) { const x = $('.fehler', f); x.textContent = fehler; x.hidden = false; $('.page-content', p.el).scrollTo({ top: 0 }); return }
    document.activeElement?.blur?.()
    p.close(); neu()
  }
}
const wahl = (name, t, werte, aktiv) => `<fieldset><legend class="block-title">${esc(t)}</legend>${liste(werte.map(([v, x]) => `<li><label class="item-radio item-radio-icon-end item-content"><input type="radio" name="${name}" value="${esc(v)}" ${v === aktiv ? 'checked' : ''}><i class="icon icon-radio"></i><div class="item-inner"><div class="item-title">${esc(x)}</div></div></label></li>`).join(''))}</fieldset>`
const eingabe = (id, t, innen) => `<li class="item-content item-input"><div class="item-inner"><label class="item-title item-label" for="f-${id}">${esc(t)}</label><div class="item-input-wrap ${innen.startsWith('<select') ? 'input-dropdown-wrap' : ''}">${innen}</div></div></li>`
const feld = (id, t, attr = 'type="text"', wert = '') => eingabe(id, t, `<input id="f-${id}" name="${id}" ${attr} value="${esc(wert)}">`)
const text = (id, t, platz = '', wert = '') => eingabe(id, t, `<textarea id="f-${id}" name="${id}" placeholder="${esc(platz)}">${esc(wert)}</textarea>`)
const bisHeute = () => `type="date" max="${heute()}"`
const WIE = [['Telefon', 'Telefon'], ['Mail', 'Mail'], ['Besuch', 'Vorbeigegangen'], ['Formular', 'Online-Formular'], ['Bekannte', 'Über Bekannte']]
const NOTIZ = 'Mit wem hast du gesprochen? Was ist abgemacht?'
const eintrag = (wer, d) => ({ id: crypto.randomUUID(), zeit: Date.now(), wer, datum: d.datum || heute(), art: d.art, text: (d.text || '').trim(), ...(d.ergebnis ? { ergebnis: d.ergebnis } : {}) })

function formInteressen() {
  formular('Interessen', 'Was machst du gern?', liste(Object.entries(INTERESSEN).map(([k, t]) => `<li><label class="item-checkbox item-checkbox-icon-start item-content"><input type="checkbox" name="i" value="${k}" ${S.interessen.includes(k) ? 'checked' : ''}><i class="icon icon-checkbox"></i><div class="item-inner"><div class="item-title">${esc(t)}</div></div></label></li>`).join('')), (_, d) => { S.interessen = d.getAll('i'); sichern() }, 'Fertig')
}
function formNeu(i, art) {
  const b = i === '' || i === undefined ? null : BETRIEBE[+i]
  const schonDa = b && S.kontakte.find((k) => k.betriebId === b.id)
  if (schonDa) return formNochmal(schonDa, art)
  const auswahl = b ? b.berufe : [...S.gemerkt, ...BERUFE.map((x) => x.id).filter((x) => !S.gemerkt.includes(x))]
  const vor = b ? (b.berufe.find((x) => S.gemerkt.includes(x)) ?? b.berufe[0]) : (S.gemerkt[0] ?? '')
  formular('Kontakt', b?.name, `${liste(`${b ? '' : feld('betrieb', 'Betrieb', 'type="text" autocomplete="off"') + feld('ort', 'Ort', 'type="text" autocomplete="off"')}
    ${eingabe('beruf', 'Beruf', `<select id="f-beruf" name="beruf">${b ? '' : '<option value="">Noch offen</option>'}${auswahl.map((x) => `<option value="${x}" ${x === vor ? 'selected' : ''}>${esc(beruf[x].name)}</option>`).join('')}</select>`)}`)}
    ${wahl('art', 'Wie hast du dich gemeldet?', [...WIE, ['', 'Noch gar nicht']], art ?? 'Telefon')}${liste(feld('datum', 'Wann?', bisHeute(), heute()) + text('text', 'Notiz', NOTIZ))}`, (d) => {
    const name = b?.name ?? (d.betrieb || '').trim()
    if (!name) return 'Wie heisst der Betrieb?'
    const k = { id: crypto.randomUUID(), betriebId: b?.id ?? null, betrieb: name, ort: b?.ort ?? (d.ort || '').trim(), beruf: d.beruf, verlauf: d.art ? [eintrag('ich', d)] : [] }
    S.kontakte.unshift(k); sichern(); toast('Gespeichert', ['Ansehen', () => app.views.current.router.navigate(`/kontakt/${k.id}/`)])
  })
}
const formNochmal = (k, art) => formular('Gemeldet', k.betrieb, `${wahl('art', 'Wie hast du dich gemeldet?', WIE, art ?? 'Telefon')}${liste(feld('datum', 'Wann?', bisHeute(), heute()) + text('text', 'Notiz', NOTIZ))}`, (d) => { k.verlauf.push(eintrag('ich', d)); sichern(); toast('Gespeichert') })
const formAntwort = (k) => formular('Antwort', k.betrieb, `${wahl('ergebnis', 'Was kam zurück?', [['Zusage', 'Zusage'], ['Absage', 'Absage'], ['Rückfrage', 'Rückfrage oder später']], '')}${wahl('art', 'Wie?', [['Telefon', 'Telefon'], ['Mail', 'Mail'], ['Brief', 'Brief'], ['persönlich', 'Persönlich']], 'Mail')}${liste(feld('datum', 'Wann?', bisHeute(), heute()) + text('text', 'Notiz', 'Was haben sie genau gesagt?'))}`, (d) => {
  if (!d.ergebnis) return 'Wähl aus, was zurückkam.'
  k.verlauf.push(eintrag('sie', d)); sichern()
  toast(d.ergebnis === 'Zusage' ? 'Super! Trag gleich den Termin ein.' : d.ergebnis === 'Absage' ? 'Schade. Eine Absage gehört dazu, der nächste Betrieb wartet.' : 'Gespeichert')
})
const formTermin = (k) => formular('Termin', k.betrieb, `${liste(feld('von', 'Von', 'type="date"', k.schnuppern?.von) + feld('bis', 'Bis', 'type="date"', k.schnuppern?.bis) + text('info', 'Gut zu wissen', 'Wann und wo, bei wem melden, was mitnehmen?', k.schnuppern?.info))}${fuss('Während der Schulzeit brauchst du eine Dispensation. Frag deine Klassenlehrperson früh genug.')}`, (d) => {
  if (!d.von) return 'Ab wann schnupperst du?'
  if (d.bis && d.bis < d.von) return 'Das Ende liegt vor dem Anfang.'
  k.schnuppern = { von: d.von, bis: d.bis || d.von, info: d.info.trim() }; sichern(); toast('Termin gespeichert')
})
const formFazit = (k) => formular('Fazit', 'Wie war das Schnuppern?', `${wahl('wie', 'Dein Gefühl', ['Genau meins', 'Hat mir gefallen', 'Geht so', 'Nichts für mich'].map((x) => [x, x]), k.fazit?.wie)}${liste(text('gut', 'Was hat dir gefallen?', '', k.fazit?.gut) + text('schlecht', 'Was hat dir nicht gefallen?', '', k.fazit?.schlecht))}`, (d) => {
  if (!d.wie) return 'Wähl zuerst dein Gefühl aus.'
  k.fazit = { wie: d.wie, gut: d.gut.trim(), schlecht: d.schlecht.trim() }; sichern(); toast('Gespeichert')
})

// ---------- Sicherung
async function exportieren() {
  const datei = new File([JSON.stringify(S, null, 1)], `schnupper-kompass-${heute()}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [datei] })) {
    try { await navigator.share({ files: [datei] }); return toast('Kopie gespeichert') } catch (e) { if (e.name === 'AbortError') return }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(datei), download: datei.name, className: 'external' })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
async function importieren(datei) {
  let x = null
  try { x = pruefen(JSON.parse(await datei.text())) } catch { /* unten gemeldet */ }
  if (!x) return toast('Das ist keine Kopie aus dieser App.')
  const vorher = S
  S = x; for (const l of [...Object.values(zuletzt), ...Object.values(runde)]) l.length = 0
  sichern(); neu()
  toast(`Geladen: ${x.kontakte.length} ${x.kontakte.length === 1 ? 'Kontakt' : 'Kontakte'}`, ['Rückgängig', () => { S = vorher; sichern(); neu() }])
}
function toast(t, aktion) {
  app.toast.close()
  app.toast.create({ text: esc(t), closeTimeout: aktion ? 8000 : 4000, closeButton: !!aktion, closeButtonText: aktion?.[0], destroyOnClose: true, on: { closeButtonClick: () => aktion?.[1]() } }).open()
}

// ---------- Was die Knöpfe tun
const finde = (e) => S.kontakte.find((k) => k.id === e.dataset.id)
const TUN = {
  karte: (e) => wischen(e.dataset.k),
  zurueck,
  ansicht(e) { ansicht = e.dataset.k; neu() },
  interessen: formInteressen,
  hinweisweg() { S.hinweisWeg = true; sichern(); neu() },
  // Das Herz füllt sich, das reicht als Antwort. Was aus einer Liste verschwindet, lässt sich zurückholen.
  merken(e) { const { id } = e.dataset, an = !S.gemerkt.includes(id), z = ablegen(id, an && 'gemerkt'); neu(); an ? app.toast.close() : toast('Nicht mehr gemerkt', ['Rückgängig', () => { z(); neu() }]) },
  weg(e) { const { id } = e.dataset, an = !S.weg.includes(id), z = ablegen(id, an && 'weg'); neu(); toast(an ? `${kurzName(id)}: nichts für dich` : 'Wieder dabei', ['Rückgängig', () => { z(); neu() }]) },
  min(e) {
    const box = e.closest('[data-key]'), key = box.dataset.key
    Object.assign(suchen[key], { min: +e.dataset.k, zeigen: 40 })
    for (const x of box.querySelectorAll('[data-do=min]')) { x.classList.toggle('button-active', x === e); x.setAttribute('aria-pressed', x === e) }
    listeNeu(e.closest('.page'), key)
  },
  mehr(e) { const p = e.closest('.page'); suchen[e.dataset.id].zeigen += 40; listeNeu(p, e.dataset.id) },
  neu(e) { formNeu(e.dataset.id) },
  // Anruf oder Mail startet der Link selbst, danach steht das Formular bereit
  gemeldet(e) { const { id, art } = e.dataset; setTimeout(() => formNeu(id, art), 700) },
  nochmal: (e) => formNochmal(finde(e)), antwort: (e) => formAntwort(finde(e)), termin: (e) => formTermin(finde(e)), fazit: (e) => formFazit(finde(e)),
  loeschen(e) {
    const i = S.kontakte.findIndex((k) => k.id === e.dataset.id), k = S.kontakte[i]
    S.kontakte.splice(i, 1); sichern(); app.views.current.router.back(); neu()
    toast('Kontakt gelöscht', ['Rückgängig', () => { S.kontakte.splice(i, 0, k); sichern(); neu() }])
  },
  export: exportieren, import: () => $('#datei').click(),
}
document.addEventListener('click', (ev) => { const e = ev.target.closest('[data-do]'); if (e) TUN[e.dataset.do]?.(e) })
document.addEventListener('change', (ev) => {
  const t = ev.target
  if (t.id === 'b-beruf') { Object.assign(suchen.alle, { beruf: t.value, zeigen: 40 }); listeNeu($('[data-seite=betriebe]'), 'alle') }
  if (t.id === 'datei' && t.files[0]) { importieren(t.files[0]); t.value = '' }
  if (t.dataset?.schritt) umschalten(S.schritte, t.dataset.schritt)
})
// Der Name rückt in die obere Leiste, sobald die Überschrift weggescrollt ist
document.addEventListener('scroll', (ev) => {
  const p = ev.target.closest?.('.page'), h = p && $('.kopf h1', p)
  if (h) $('.title', p)?.classList.toggle('da', ev.target.scrollTop > h.offsetTop + h.offsetHeight - 50)
}, { capture: true, passive: true })

// ---------- Karten wischen: rechts merken, links nichts für mich. Alles geht auch mit den Knöpfen darunter.
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)')
const lage = (dx) => `translateX(${dx}px) rotate(${dx / 22}deg)`
const ansagen = (t) => { $('#ansage').textContent = t }
function wischen(wo, dx = 0) {
  const alt = $('.karte.oben'), { id } = alt.dataset
  const flug = alt.cloneNode(true)
  const bleibt = wo === ansicht, vorher = runde[wo]
  if (bleibt) runde[wo] = [...vorher.filter((x) => x !== id), id]
  zuletzt[ansicht].push({ wo, undo: bleibt ? () => { runde[wo] = vorher } : ablegen(id, wo) }); neu()
  const s = $('.stapel'), naechste = $('.karte.oben')
  ansagen(`${bleibt ? 'Bleibt' : { gemerkt: 'Gemerkt', weg: 'Nichts für mich', spaeter: 'Kommt später nochmals' }[wo]}. ${naechste ? `Nächster Beruf: ${kurzName(naechste.dataset.id)}` : 'Keine Karten mehr'}`)
  if (!s || RUHIG.matches) return
  flug.className = 'karte flug'; flug.inert = true; s.append(flug)
  const ziel = wo === 'spaeter' ? 'translateY(40px) scale(.92)' : lage(wo === 'gemerkt' ? innerWidth * 1.2 : -innerWidth * 1.2)
  flug.animate([{ transform: lage(dx), opacity: 1 }, { transform: ziel, opacity: wo === 'spaeter' ? 0 : 1 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }).onfinish = () => flug.remove()
}
function zurueck() {
  const z = zuletzt[ansicht].pop()
  if (!z) return
  z.undo(); neu()
  const k = $('.karte.oben')
  if (!k) return
  ansagen(`Zurückgeholt: ${kurzName(k.dataset.id)}`)
  if (!RUHIG.matches) k.animate([{ transform: z.wo === 'spaeter' ? 'translateY(40px) scale(.92)' : lage(z.wo === 'gemerkt' ? innerWidth : -innerWidth) }, { transform: 'none' }], { duration: 260, easing: 'ease-out' })
}
let zug = null, geradeGewischt = false
document.addEventListener('pointerdown', (e) => { const k = e.target.closest?.('.karte.oben'); if (k && e.isPrimary && e.button === 0) zug = { k, x: e.clientX, y: e.clientY, spur: [], dx: 0 } })
document.addEventListener('pointermove', (e) => {
  if (!zug || !e.isPrimary) return
  const dx = e.clientX - zug.x
  if (!zug.aktiv) {
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - zug.y)) return
    zug.aktiv = true; zug.k.setPointerCapture(e.pointerId)
  }
  zug.dx = dx; zug.k.style.transform = lage(dx)
  zug.spur = [...zug.spur.filter((s) => e.timeStamp - s.t < 100), { t: e.timeStamp, dx }]
  $('.stempel.ja', zug.k).style.opacity = Math.min(1, Math.max(0, dx / 90)); $('.stempel.nein', zug.k).style.opacity = Math.min(1, Math.max(0, -dx / 90))
})
function losgelassen(e) {
  if (!zug || !e.isPrimary) return
  const { k, dx, aktiv, spur } = zug
  zug = null
  if (!aktiv) return
  geradeGewischt = true; setTimeout(() => { geradeGewischt = false }, 60)
  // Tempo der letzten 100 ms, damit auch ein kurzer Stups zählt
  const v = e.timeStamp - spur.at(-1).t < 100 ? (dx - spur[0].dx) / Math.max(16, e.timeStamp - spur[0].t) : 0
  const schwung = Math.abs(dx) > 40 && v * Math.sign(dx) > 0.4
  if (e.type === 'pointerup' && (Math.abs(dx) > 100 || schwung)) return wischen(dx > 0 ? 'gemerkt' : 'weg', dx)
  k.animate([{ transform: lage(dx) }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); k.style.transform = ''
  for (const s of k.querySelectorAll('.stempel')) s.style.opacity = ''
}
// Die Karte beansprucht die Geste: Sonst hält der Browser das Wischen für ein Scrollen und verschluckt den nächsten Tipp
$('#view-entdecken').addEventListener('touchmove', (e) => { if (zug?.aktiv && e.cancelable) e.preventDefault() }, { passive: false })
document.addEventListener('pointerup', losgelassen); document.addEventListener('pointercancel', losgelassen)
// Ein Wischen darf nicht noch als Tippen auf die Karte gelten
document.addEventListener('click', (e) => { if (geradeGewischt) { e.preventDefault(); e.stopImmediatePropagation() } }, true)

// ---------- Start
// Schriftgrösse vom iPhone übernehmen: Framework7 rechnet in px, iOS kann den ganzen Text skalieren
if (CSS.supports('font', '-apple-system-body')) {
  const probe = Object.assign(document.createElement('span'), { style: 'font:-apple-system-body;position:absolute' })
  document.body.append(probe)
  const faktor = Math.min(1.6, parseFloat(getComputedStyle(probe).fontSize) / 17)
  probe.remove()
  if (faktor > 1.02) document.documentElement.style.webkitTextSizeAdjust = `${Math.round(faktor * 100)}%`
}
let ladefehler = false
try { await datenLaden() } catch { ladefehler = true }

const weg = (path, name) => ({ path, async: ({ to, resolve }) => resolve({ content: seite(name, to.params.id) }) })
const app = new Framework7({
  el: '#app', name: 'Schnupper-Kompass', theme: 'ios', darkMode: 'auto', colors: { primary: '#0b4a6f' },
  routes: [weg('/entdecken/', 'entdecken'), weg('/betriebe/', 'betriebe'), weg('/kontakte/', 'kontakte'), weg('/fahrplan/', 'fahrplan'), weg('/daten/', 'daten'), weg('/beruf/:id/betriebe/', 'berufbetriebe'), weg('/beruf/:id/', 'beruf'), weg('/betrieb/:id/', 'betrieb'), weg('/kontakt/:id/', 'kontakt')],
  smartSelect: { searchbarDisableText: 'Abbrechen', pageBackLinkText: '' },
  on: {
    pageInit(p) {
      const s = $('form.searchbar[role=search]', p.el)
      if (s) app.searchbar.create({ el: s, customSearch: true, disableButton: false, on: { search(_, q) { Object.assign(suchen.alle, { text: q, zeigen: 40 }); listeNeu(p.el, 'alle') } } })
    },
  },
})
for (const t of ['entdecken', 'betriebe', 'kontakte', 'fahrplan']) app.views.create(`#view-${t}`, { url: `/${t}/`, main: t === 'entdecken', browserHistory: false })
if (ladefehler) toast('Betriebe konnten nicht geladen werden. Bist du offline?')
navigator.storage?.persist?.()
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {}) // ohne Offline-Speicher läuft die App normal weiter
