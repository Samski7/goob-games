# Goob Games

Scorebord-app voor kaart- en drankspellen, gemaakt voor de gsm. Live op <https://samski7.github.io/goob-games/>.

Gewone HTML, CSS en JavaScript-modules: er is geen build en er zijn geen pakketten nodig. GitHub Pages zet `main`
rechtstreeks online, dus werk op een eigen branch.

## Lokaal draaien

```
npm start     # http://127.0.0.1:8080 (index.html dubbelklikken werkt niet: modules hebben een server nodig)
npm test
```

GitHub draait `npm test` ook bij elke push (`.github/workflows/test.yml`).

**Let op:** ook lokaal werk je na het ingeven van de code met de echte, gedeelde scores.

## Waar staat wat

| Map | Inhoud |
|---|---|
| `src/main.js` | start alles op |
| `src/config.js` | adres van de databank, namen in localStorage |
| `src/games/` | spelregels en puntentelling per speltype, zonder scherm |
| `src/data/` | opslag, synchronisatie, spelers, statistieken |
| `src/ui/screens/` | één functie per scherm, geeft HTML terug |
| `src/ui/games/` | invulscherm, uitleg en instellingen per speltype |
| `src/ui/` | navigatie, tekenen, acties (`data-a`), formulieren (`data-f`) |
| `src/lib/` | kleine hulpfuncties |
| `server/supabase.sql` | de databank, plakken in de SQL Editor van Supabase |
| `sw.js` | werken zonder internet |

`games` kent `data` en `ui` niet, en `data` kent `ui` niet.

## Hoe het werkt

1. Een tik roept een actie op in `src/ui/actions.js`.
2. Die past de gegevens aan via `put()` in `src/data/store.js`: meteen bewaard op het toestel, daarna naar Supabase.
3. `draw()` tekent het hele scherm opnieuw. Wat anderen doen, komt elke 4 seconden binnen en tekent ook opnieuw.

## Games

Via **Games** op het beginscherm speel je dezelfde spellen in rustige kleuren, zonder sporen. Het spel staat enkel op
dat toestel (`src/data/temporary.js`) en wordt na het afronden gewist. Het komt dus niet in de databank, de historiek of
het klassement. Schermen halen hun gegevens via `space()` (`src/ui/space.js`), zodat ze in beide werken.

## Iets toevoegen

- **Nieuw bestand in `src/`:** zet het in de lijsten in `index.html` en `sw.js`. `npm test` zegt het als je er een vergeet.
- **Nieuw speltype:** een bestand in `src/games/` en in `src/ui/games/`, en registreren in beide `index.js`. Daar staat
  ook wat een type moet hebben.
- **Velden in bewaarde gegevens** (`r.c`, `r.who`, `g.v`…) niet hernoemen: oude scores gebruiken ze.
