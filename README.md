# Schnupper-Kompass

Eine kleine App fürs iPhone: Berufe entdecken, Betriebe für eine Schnupperlehre rund um Thun und Bern finden, Kontakte und Antworten festhalten.

**App öffnen:** https://lilianeschmid.github.io/schnupper-kompass/ → Teilen → «Zum Home-Bildschirm».

## Wo die Eingaben liegen

Nur auf dem Gerät (`localStorage`). Es gibt kein Konto, keinen eigenen Server und keine Statistik. Die Content-Security-Policy in `index.html` lässt nur Verbindungen zur eigenen Adresse zu, dort liegen nur die Dateien der App. Eine Sicherungskopie entsteht nur, wenn man sie selbst speichert.

## Aufbau

Kein Build-Schritt: Die Dateien laufen so, wie sie hier liegen. Oberfläche mit [Framework7](https://framework7.io) 9.4.0 und Framework7 Icons 5.0.5 (beide MIT-Lizenz), mitgeliefert in `lib/`, damit nichts von fremden Servern geladen wird.

| Datei | Inhalt |
| --- | --- |
| `app.js`, `app.css`, `index.html` | die App |
| `lib/` | Framework7, Symbole und ihre Lizenzen |
| `daten/berufe.js` | Texte zu den Berufen: Alltag, Vor- und Nachteile, Lohn, Aussichten |
| `daten/fakten.json` | Dauer, Schule und Lehrlingslöhne von berufsberatung.ch |
| `daten/betriebe.json` | Adressen für Schnupperanfragen von berufsberatung.ch, mit ÖV-Reisezeit ab Bahnhof Thun |
| `daten/fahrplan.js` | Schritte bis Lehrbeginn August 2028 und Quellen |
| `sw.js` | macht die App ohne Empfang nutzbar |

## Stand und Grenzen

Alle Angaben: 30. Dezember 2026. Die Adressen sind eine Momentaufnahme; eine Adresse heisst nicht, dass ein Platz frei ist. Die Aussichten bis 2032 sind eine Einschätzung und keine Statistik. Die Beispiel-Tage sind mit Hilfe von KI geschrieben.
