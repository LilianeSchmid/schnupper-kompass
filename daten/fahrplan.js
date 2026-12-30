// Schritte nach dem Berufswahlfahrplan der BIZ Kanton Bern, mit den Daten für Lehrbeginn August 2028.
// Wo ein Datum noch nicht publiziert ist, steht das im Text.

export const SCHRITTE = [
  {
    wann: 'Januar bis März 2027', bis: '2027-03-31', titel: 'Entdecken und vergleichen',
    text: 'Schau dir viele Berufe an, auch solche, die du noch nie gehört hast.',
    punkte: [
      { id: 'merken', t: 'Fünf Berufe merken, die mich neugierig machen' },
      { id: 'biz', t: 'Mit Eltern oder allein ins BIZ Thun' },
      { id: 'anfragen', t: 'Erste Betriebe fürs Schnuppern in den Frühlingsferien anfragen' },
    ],
    links: [['Rendez-vous Job, 10. bis 13. März: Berufe im ganzen Kanton ausprobieren', 'https://www.rendez-vous-job.ch']],
  },
  {
    wann: 'April bis Juli 2027', bis: '2027-07-31', titel: 'So viel schnuppern, wie es geht',
    text: 'Eine Schnupperlehre dauert 1 bis 5 Tage, am besten in den Ferien. Während der Schulzeit brauchst du eine Dispensation.',
    punkte: [
      { id: 'schnupper1', t: 'In mindestens drei verschiedenen Berufen schnuppern' },
      { id: 'fazit', t: 'Nach jedem Schnuppern gleich festhalten, wie es war' },
      { id: 'dossier', t: 'Lebenslauf schreiben, Zeugnisse sammeln' },
    ],
    links: [
      ['Merkblätter und Dispensationsgesuch vom BIZ', 'https://www.biz.bkd.be.ch/de/start/themen/berufswahl-und-ausbildungswege/informationen-fuer-schuelerinnen-und-schueler/schnuppern.html'],
      ['Woche der Berufsbildung, 10. bis 14. Mai', 'https://www.biz.bkd.be.ch/de/start/veranstaltungen/weitere-anlaesse.html'],
    ],
  },
  {
    wann: 'August 2027', bis: '2027-08-31', titel: 'Lehrstellen für 2028 werden ausgeschrieben',
    text: 'Ab jetzt lohnt es sich, dort zu schnuppern, wo 2028 eine Lehrstelle frei ist.',
    punkte: [
      { id: 'bam', t: 'Berufsmesse BAM in Bern besuchen, 19. bis 22. August, gratis' },
      { id: 'wahl', t: 'Wunschberuf und Plan B festlegen' },
    ],
    links: [['BAM Bern', 'https://bam.ch/de/oeffnungszeiten-und-tickets']],
  },
  {
    wann: 'September bis November 2027', bis: '2027-11-30', titel: 'Bewerben',
    text: 'Lehrverträge für 2028 werden frühestens ab September genehmigt. Beliebte Stellen sind schnell weg.',
    punkte: [
      { id: 'bewerben', t: 'Bewerbungen schicken' },
      { id: 'check', t: 'Bewerbung im BIZ prüfen lassen' },
      { id: 'bmfragen', t: 'Im Gespräch fragen: Unterstützen Sie die Berufsmatur während der Lehre?' },
    ],
    links: [['Vorlagen und Bewerbungscheck vom BIZ', 'https://www.biz.bkd.be.ch/de/start/themen/berufswahl-und-ausbildungswege/informationen-fuer-schuelerinnen-und-schueler/lehrstelle-finden.html']],
  },
  {
    wann: 'Bis 1. Dezember 2027', bis: '2027-12-01', titel: 'Für die Berufsmatur anmelden',
    text: 'Das Empfehlungsverfahren geht ohne Prüfung. Das Datum stammt aus dem Vorjahr (12. Oktober bis 1. Dezember), das genaue für 2028 ist noch nicht publiziert.',
    punkte: [{ id: 'bm1', t: 'Mit den Eltern fürs Empfehlungsverfahren anmelden, auch ohne Lehrstelle' }],
    links: [['Empfehlungsverfahren Berufsmatur', 'https://www.bkd.be.ch/de/start/themen/bildung-im-kanton-bern/berufsbildung/berufsmaturitaet/aufnahme-in-die-berufsmaturitaet/empfehlungsverfahren-bm.html']],
  },
  {
    wann: 'Januar bis März 2028', bis: '2028-03-31', titel: 'Plan B für die Berufsmatur',
    text: 'Keine Empfehlung bekommen? Bis Mitte Februar kannst du dich für die Prüfung im März anmelden.',
    punkte: [{ id: 'vertrag', t: 'Lehrvertrag unterschreiben' }],
  },
  { wann: 'August 2028', bis: '2028-08-31', titel: 'Die Lehre beginnt' },
]

export const QUELLEN = [
  ['Stand aller Angaben: 30. Dezember 2026'],
  ['Dauer, Lehrlingslöhne, Schule und Adressen: berufsberatung.ch', 'https://www.berufsberatung.ch/de'],
  ['Fahrplan: BIZ Kanton Bern', 'https://www.biz.bkd.be.ch/de/start/themen/berufswahl-und-ausbildungswege/informationen-fuer-schuelerinnen-und-schueler/berufswahlfahrplan.html'],
  ['Berufsmatur: Kanton Bern', 'https://www.bkd.be.ch/de/start/themen/bildung-im-kanton-bern/berufsbildung/berufsmaturitaet/bm-waehrend-der-lehre-bm1.html'],
  ['Arbeitslosigkeit: Liste der meldepflichtigen Berufsarten 2027 (SECO). Die Quote gilt für die ganze Berufsart, auch für Ungelernte.', 'https://www.arbeit.swiss/de/arbeitgebende/stellenmeldepflicht-checkup-2027'],
  ['Löhne nach der Lehre: Gesamtarbeitsverträge, Verbände, sonst Lohnportale. Mindestlohn heisst Untergrenze, viele verdienen mehr.'],
  ['Aussichten: eigene Einschätzung, gestützt auf den Fachkräftemangel-Index 2026 (Adecco und Universität Zürich), Obsan und KOF'],
  ['Reisezeit: schnellste Verbindung ab Bahnhof Thun an einem Werktagmorgen, bis zum Ort, ohne Fussweg', 'https://transport.opendata.ch'],
  ['Beispiel-Tage, Vor- und Nachteile: für diese App geschrieben, mit Hilfe von KI'],
  ['Noch mehr Lehrstellen: Yousty', 'https://www.yousty.ch/de-CH/schnupperlehren/BE/Thun'],
]
