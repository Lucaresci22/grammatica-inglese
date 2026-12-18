# PROJECT MASTER PLAN – Piattaforma di grammatica inglese A1-C1

**Ultimo aggiornamento:** 19 dicembre 2026 · **Fase attuale:** Fase 7 completata, app pubblicata su https://lucaresci22.github.io/grammatica-inglese/. Prossima: Fase 8 – scrittura dei contenuti.

**Modifica decisa dall'utente il 18/12/2026:** la piattaforma funziona solo offline, senza account né sincronizzazione; i progressi si salvano sul dispositivo e si spostano con un file di esportazione. Programma approvato dall'utente il 18 dicembre 2026.

## 1. Visione

Una scuola digitale personale di grammatica inglese per uno studente italiano, dal principiante assoluto al livello C1 del QCER. Spiegazioni in italiano, confronto sistematico con la grammatica italiana, esercizi con correzione automatica e spiegazioni, ripasso dilazionato, verifiche di modulo ed esami di livello, progressi salvati sul dispositivo (MacBook e iPhone) con esportazione su file.

Priorità assoluta: completezza e correttezza dei contenuti. La velocità di sviluppo è secondaria.

## 2. Perimetro

| Elemento | Quantità prevista (curriculum v1.0) |
|---|---|
| Livelli | 5 (A1, A2, B1, B2, C1) |
| Moduli | 49 |
| Lezioni | 228 |
| Esercizi nelle lezioni | 4.297 |
| Verifiche di modulo | 49 |
| Test cumulativi intermedi | 5 |
| Esami finali di livello | 5 |
| Item di verifica (modulo, cumulativi, esami) | 1.920 |

## 3. Documenti di progetto

| File | Contenuto |
|---|---|
| `PROJECT_MASTER_PLAN.md` | Visione, perimetro, fasi, regole di lavoro (questo file) |
| `MASTER_CURRICULUM.md` | Programma completo A1-C1 con lezioni, competenze, prerequisiti, verifiche e verifica di completezza |
| `CURRICULUM_CHECKLIST.md` | Registro centrale di tutte le lezioni e verifiche con stato di sviluppo e di verifica |
| `CONTENT_STANDARDS.md` | Standard obbligatori per lezioni, esempi, esercizi, verifiche e controllo qualità |
| `DEVELOPMENT_PROGRESS.md` | Diario di avanzamento: fatto, verificato, da fare |
| `CONTENT_FORMAT.md` | Formato dei file di lezioni, esercizi e verifiche; regole di correzione automatica |
| `TECHNICAL_DOCUMENTATION.md` | Architettura, database, tecnologie, sincronizzazione, ripasso, configurazione |
| `curriculum.json` | Struttura del curriculum in formato dati (livelli, moduli, lezioni, prerequisiti), base per la separazione contenuti/codice |

## 4. Fasi (ordine obbligatorio)

| Fase | Attività | Stato |
|---|---|---|
| 1 | Analisi e progettazione didattica completa A1-C1 | Completata |
| 2 | Verifica della completezza del programma e creazione della checklist | Completata |
| 3 | Presentazione del programma all'utente e revisione | Completata |
| 4 | Attesa dell'approvazione esplicita dell'utente | Completata (approvato il 18/12/2026) |
| 5 | Progettazione dettagliata di lezioni ed esercizi (modelli e schema dei contenuti) | Completata (formato + lezione pilota approvata) |
| 6 | Architettura tecnica e database | Completata (React PWA offline, IndexedDB) |
| 7 | Sviluppo dell'interfaccia e della piattaforma | Completata su Chrome; manca la prova su Safari dopo la pubblicazione |
| 8 | Inserimento di tutti i contenuti didattici | Non iniziata |
| 9 | Esercizi, correzione automatica e ripasso intelligente | Non iniziata |
| 10 | Salvataggio locale, esportazione e importazione (la sincronizzazione è stata eliminata su decisione dell'utente) | Non iniziata |
| 11 | Test tecnici e didattici | Non iniziata |
| 12 | Verifica finale della checklist e rilascio | Non iniziata |

Nessuna fase inizia prima che la precedente sia completata e verificata. Lo sviluppo tecnico (fasi 6-12) inizia solo dopo l'approvazione esplicita del programma.

## 5. Piano di produzione dei contenuti (dopo l'approvazione)

I contenuti saranno prodotti modulo per modulo, nell'ordine del curriculum, in più sessioni. Per ogni modulo:

1. Stesura delle lezioni secondo `CONTENT_STANDARDS.md` (stato: In sviluppo → Sviluppato).
2. Stesura degli esercizi con soluzioni, alternative accettate e spiegazioni.
3. Revisione didattica: correttezza delle regole, degli esempi, delle traduzioni e delle soluzioni (stato di verifica: Verifica didattica superata).
4. Stesura della verifica di modulo con item nuovi.
5. Inserimento nella piattaforma e verifica tecnica (stato: Verificato → Pubblicato).
6. Aggiornamento di `CURRICULUM_CHECKLIST.md` e `DEVELOPMENT_PROGRESS.md`.

## 6. Regole di lavoro

- Leggere sempre questi documenti all'inizio di ogni sessione e verificare lo stato reale dei file prima di proseguire.
- Non dichiarare completato nulla che non sia stato sviluppato e verificato. Nessun testo segnaposto.
- Non sovrascrivere contenuti verificati senza motivo documentato; non eliminare lezioni per semplificare.
- Identificativi univoci e stabili per moduli, lezioni ed esercizi; un ID non viene mai riutilizzato.
- Contenuti didattici separati dal codice dell'interfaccia.
- Ogni modifica significativa va registrata in `DEVELOPMENT_PROGRESS.md`.
- Se una sessione si interrompe, salvare lo stato effettivo e riprendere dal punto esatto.
