# DEVELOPMENT PROGRESS – Diario di avanzamento

## Stato attuale (18 dicembre 2026)

**Fase:** 6 completata; Fase 7 (sviluppo) pronta a partire. Nessun codice scritto finora.

| Indicatore | Valore |
|---|---|
| Moduli progettati | 49 |
| Lezioni progettate | 228 |
| Verifiche e test progettati | 59 (49 verifiche di modulo, 5 test cumulativi, 5 esami) |
| Lezioni sviluppate | 1 (lezione pilota A1-M02-L01) |
| Lezioni verificate | 0 |
| Lezioni pubblicate | 0 |
| Esercizi scritti | 20 di 4.297 previsti |

## Registro delle attività

### 18 dicembre 2026 – Fasi 1, 2 e 3
- Analizzato il documento di progetto e definiti i principi didattici.
- Progettato il curriculum completo A1-C1: 5 livelli, 49 moduli, 228 lezioni, ciascuna con argomenti, competenze, prerequisiti, errori tipici degli italiani e numero di esercizi.
- Progettato il sistema di verifiche: verifiche di modulo, test cumulativi intermedi, esami di livello.
- Verifica di completezza: tutti gli argomenti dell'elenco minimo del progetto (sezioni A-G) collegati alle lezioni; 33 lezioni aggiunte oltre l'elenco minimo; controllo automatico di prerequisiti e identificativi superato.
- Creati: `MASTER_CURRICULUM.md`, `CURRICULUM_CHECKLIST.md`, `PROJECT_MASTER_PLAN.md`, `CONTENT_STANDARDS.md`, `TECHNICAL_DOCUMENTATION.md` (preliminare), `DEVELOPMENT_PROGRESS.md`, `data/curriculum.json`.

### 18 dicembre 2026 – Approvazione
- L'utente ha approvato esplicitamente il programma v1.0. Confermate le proposte: inglese britannico, audio con sintesi vocale del browser, nessun test di posizionamento.

### 18 dicembre 2026 – Fase 5
- Creato `CONTENT_FORMAT.md`: struttura delle cartelle, formato di lezioni (Markdown con intestazione) ed esercizi (JSON), 10 tipologie di esercizio, regole di correzione automatica, dati per il ripasso.
- Scritta la lezione pilota A1-M02-L01 (To Be: forma affermativa e usi): 9 sezioni, 18 esempi, 9 errori tipici, 20 esercizi di 9 tipologie con soluzioni, alternative accettate e feedback.
- Verifica didattica della lezione pilota superata (controllo delle sezioni, degli esempi, delle soluzioni e delle alternative; controllo automatico della coerenza del file esercizi). Verifica tecnica: da fare quando esisterà la piattaforma.

- L'utente ha approvato la lezione pilota (tono, profondità, lunghezza).

### 18 dicembre 2026 – Fase 6
- Verificati i piani gratuiti attuali di Firebase e Supabase. Scelto Firebase (Auth + Firestore + Hosting): nessuna sospensione per inattività, offline integrato. Supabase scartato perché sospende i progetti gratuiti dopo circa una settimana di inattività.
- Definiti tecnologie (React + Vite + TypeScript, PWA), architettura, schema del database, sincronizzazione e conflitti, gestione degli errori, backup, algoritmo di ripasso, tempo di studio, design, piano di test. Tutto in `TECHNICAL_DOCUMENTATION.md`.
- Accesso con email e password (il link via email non funziona bene con l'app installata su iPhone).

### 18 dicembre 2026 – Modifica dei requisiti
- L'utente ha scelto esplicitamente la versione **solo offline**, senza account, server né sincronizzazione. Aggiornato `TECHNICAL_DOCUMENTATION.md`: archivio IndexedDB con memoria persistente, esportazione/importazione con unione dei dati, promemoria di backup. Firebase non è più usato.

## Prossimi passi
1. Fase 7: sviluppo dell'interfaccia e della piattaforma.
2. Scelta dell'hosting statico gratuito per pubblicare l'app (necessario per installarla sull'iPhone).

## Problemi aperti
- Nessuno.
