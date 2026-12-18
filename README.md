# Grammatica Inglese A1-C1

Piattaforma personale per imparare la grammatica inglese dal livello A1 al C1, pensata per studenti italiani. Funziona offline come web app installabile (PWA); i progressi restano sul dispositivo e si spostano con un file di backup.

## Struttura

| Cartella | Contenuto |
|---|---|
| `docs/` | Documenti di progetto (programma, checklist, standard, formato, documentazione tecnica, avanzamento) e `curriculum.json` |
| `content/` | Contenuti didattici: `LIVELLO/MODULO/ID-LEZIONE/lesson.md` + `exercises.json` |
| `scripts/build-content.mjs` | Converte i contenuti in JSON per l'app e blocca la build se non rispettano gli standard |
| `src/` | Applicazione React + TypeScript |
| `tests/` | Test automatici di correzione, ripasso e backup (Vitest) |
| `e2e/` | Test dell'interfaccia (Playwright) |

## Comandi

```
npm install
npm run dev        # sviluppo locale
npm run build      # controlli dei contenuti + controllo dei tipi + build in dist/
npm test           # test automatici (incluse tutte le soluzioni di tutti gli esercizi)
npm run e2e        # test dell'interfaccia (desktop e iPhone)
```

Per pubblicare in una sottocartella (es. GitHub Pages): `BASE_PATH=/nome-repo/ npm run build`.
