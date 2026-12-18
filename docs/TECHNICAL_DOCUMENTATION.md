# TECHNICAL DOCUMENTATION

**Ultimo aggiornamento:** 18 dicembre 2026 · **Fase:** 7 – piattaforma sviluppata (codice in `/mnt/project-files/app/`, repository Git locale).

> **Decisione dell'utente (18/12/2026):** la piattaforma funziona **solo offline, senza account né server**. La sincronizzazione automatica tra dispositivi, prevista dal progetto originale, è stata eliminata su scelta esplicita dell'utente. I progressi si spostano tra dispositivi con un file di esportazione.

## 1. Requisiti tecnici

- Web app responsive per MacBook e iPhone, su Safari e Chrome.
- Progressive Web App installabile sulla schermata Home dell'iPhone, **completamente funzionante offline** dopo la prima apertura.
- Nessun account, nessun server, nessun costo.
- Salvataggio persistente dei progressi sul dispositivo, che sopravvive alla chiusura del browser.
- Esportazione e importazione dei progressi su file, per backup e per passare da un dispositivo all'altro.
- Contenuti didattici separati dal codice.

## 2. Scelte principali

### 2.1 Archiviazione: IndexedDB sul dispositivo

- I progressi sono salvati in **IndexedDB**, il database integrato nel browser (più robusto e capiente di localStorage), tramite la libreria Dexie.
- All'avvio l'app chiede al browser la **memoria persistente** (`navigator.storage.persist()`), che protegge i dati dalla pulizia automatica. Il browser decide se concederla; su iPhone è più probabile per le app installate sulla Home.
- I progressi di MacBook e iPhone sono **indipendenti**: ogni dispositivo ha i suoi.

### 2.2 Rischi accettati e contromisure

| Rischio | Contromisura |
|---|---|
| Safari può cancellare i dati di un sito non usato per un certo periodo o in caso di poco spazio ([WebKit, Updates to Storage Policy](https://webkit.org/?p=14403)) | Richiesta di memoria persistente; promemoria di backup; esportazione su file in un clic |
| Cancellazione dei dati del browser da parte dell'utente | Avviso nelle impostazioni; ripristino dall'ultimo file di backup |
| Cambio o perdita del dispositivo | Ripristino importando il file di backup (es. salvato in iCloud Drive) |
| Progressi diversi su MacBook e iPhone | Importazione con **unione** dei dati, non sostituzione (vedi sezione 6) |

### 2.3 Pubblicazione del sito

Anche senza server per i dati, l'app deve essere raggiungibile a un indirizzo **HTTPS** per poter essere installata sull'iPhone e funzionare offline. Serve quindi un hosting statico gratuito: dopo la prima apertura l'app non ha più bisogno di internet. L'hosting scelto è **GitHub Pages**: indirizzo https://lucaresci22.github.io/grammatica-inglese/. Il workflow `.github/workflows/deploy.yml` a ogni push su `main` esegue `npm ci`, `npm test` e `npm run build` con `BASE_PATH=/grammatica-inglese/`, poi pubblica `dist/`. Nessun dato personale passa dall'hosting: i progressi restano sul dispositivo.

## 3. Tecnologie

| Livello | Tecnologia | Motivo |
|---|---|---|
| Linguaggio | TypeScript | Controllo dei tipi su contenuti, esercizi e dati salvati |
| Interfaccia | React + Vite | Diffuso, veloce, adatto a una PWA |
| PWA e offline | vite-plugin-pwa (Workbox) | Manifest, service worker, cache delle lezioni |
| Navigazione | React Router (HashRouter) | Le 8 sezioni dell'app; indirizzi con `#/` compatibili con qualsiasi hosting statico |
| Testo delle lezioni | Markdown convertito in fase di build | I file `lesson.md` restano leggibili e modificabili |
| Stili | CSS moderno con variabili (tema chiaro/scuro) | Design sobrio, nessuna dipendenza pesante |
| Archiviazione | IndexedDB tramite Dexie | Database del browser, persistente e offline |
| Hosting | GitHub Pages (gratuito) | Solo per scaricare e installare l'app |
| Audio esempi | Web Speech API del browser (voce britannica) | Gratuita, nessun file audio |
| Test automatici | Vitest (logica e correzione) + Playwright (WebKit/Safari e Chromium, anche in formato iPhone) | Verifica su entrambi i browser richiesti |
| Codice sorgente | Cartella del progetto (e repository Git se scelto in Fase 7) | Storico delle modifiche e backup del codice |

## 4. Architettura

```
┌──────────────────── Dispositivo (MacBook / iPhone) ────────────────────┐
│  PWA (React)                                                           │
│   ├─ Contenuti: JSON statici generati da content/ (in cache offline)   │
│   ├─ Motore di correzione (funzioni pure, testate)                     │
│   ├─ Motore di ripasso (calcolo scadenze e padronanza)                 │
│   ├─ Archivio progressi: IndexedDB (memoria persistente)              │
│   └─ Esportazione / importazione su file (.json)                      │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ solo alla prima apertura e agli aggiornamenti
┌───────────────────────────────▼────────────────────────────────────────┐
│  Hosting statico HTTPS: file dell'app e dei contenuti, nessun dato     │
└────────────────────────────────────────────────────────────────────────┘
```

**Separazione contenuti/codice.** I contenuti (`content/…/lesson.md`, `exercises.json`, verifiche, esami) vengono convertiti durante la build in file JSON statici, uno per lezione, più un indice generale e un indice di ricerca per l'archivio grammaticale. L'archivio locale contiene **solo i dati dello studente**, mai i contenuti. Per correggere una lezione si modifica il suo file e si ripubblica il sito.

**Controlli in fase di build** (la pubblicazione si blocca se uno fallisce): ogni lezione pubblicata ha il suo file; tutte le 9 sezioni presenti; numero di esercizi conforme; ID univoci; risposta corretta inclusa nelle risposte accettate; rimandi ad altre lezioni validi; nessun testo segnaposto.

**Sezioni dell'app**

| Sezione | Percorso | Contenuto |
|---|---|---|
| Dashboard | `/` | Livello attuale, % di completamento, moduli completati, prossima lezione, ultime attività, risultati dei test, argomenti da ripassare, tempo di studio |
| Percorso didattico | `/percorso` | Livelli e moduli con stato e prerequisiti |
| Lezioni | `/lezioni/:id` | Lezione con indice delle sezioni e ascolto degli esempi |
| Esercizi | `/esercizi/:id` | Esercizi della lezione, ripetibili |
| Test e verifiche | `/test` | Verifiche di modulo, test cumulativi, esami, storico |
| Il mio ripasso | `/ripasso` | Sessione di ripasso del giorno, argomenti per stato |
| Progressi | `/progressi` | Statistiche, storico, analisi degli errori, esportazione e importazione dei dati |
| Archivio grammaticale | `/archivio` | Ricerca per parola chiave e consultazione dei riepiloghi |

**Accesso alle lezioni.** Il percorso suggerisce l'ordine e segnala i prerequisiti mancanti, ma ogni lezione resta consultabile; le verifiche di modulo si sbloccano completando le lezioni del modulo; l'esame di livello si sblocca superando tutte le verifiche del livello.

## 5. Archivio locale (IndexedDB)

Un database locale con queste tabelle:

| Tabella | Contenuto principale |
|---|---|
| `profile` | Data di creazione, impostazioni (tema, voce, dimensione testo, obiettivo giornaliero di ripasso), livello attuale, versione dello schema, data dell'ultimo backup |
| `lessonProgress` (chiave: ID lezione) | Stato (non iniziata, in corso, completata), sezioni lette, ultima posizione, data di inizio e completamento, tempo dedicato, miglior punteggio esercizi, numero di tentativi |
| `attempts` (chiave: ID univoco) | Ogni risposta data: esercizio, lezione, sotto-argomenti, risposta, esito, tipo di errore riconosciuto, contesto (lezione, ripasso, test), data e ora, ID dispositivo |
| `exerciseState` (chiave: ID esercizio) | Stato di ripasso: facilità, intervallo, prossima scadenza, ripetizioni, errori, ultimo esito, data dell'ultima revisione |
| `topicStats` (chiave: ID lezione) | Risposte, errori, tasso di errore recente, padronanza (0-100), stato di ripasso; ricalcolabile dalle risposte |
| `testResults` (chiave: ID univoco) | Verifica/esame: ID, punteggio %, superato, durata, punteggio per sezione e per lezione, risposte date |
| `studyDays` (chiave: data) | Secondi di studio attivo del giorno per sezione |

**Scelte di progetto**
- Le risposte si aggiungono e non si modificano mai: sono la fonte da cui si possono ricalcolare statistiche e padronanza.
- Ogni salvataggio avviene subito, nel momento della risposta: chiudere l'app o il browser non fa perdere nulla.
- Lo schema ha un numero di versione; gli aggiornamenti dell'app migrano i dati senza perderli.

## 6. Backup, spostamento tra dispositivi ed errori

**Esportazione.** In "Progressi" il pulsante *Esporta i miei progressi* crea un file `progressi-inglese-AAAA-MM-GG.json` con tutti i dati. Su iPhone si salva con il menu di condivisione (ad esempio in File → iCloud Drive); su MacBook va nella cartella Download.

**Promemoria di backup.** Se l'ultimo backup ha più di 7 giorni e ci sono progressi nuovi, la dashboard mostra un avviso discreto con il pulsante per esportare.

**Importazione con unione.** Importando un file su un altro dispositivo i dati vengono **uniti**, non sostituiti:
- Risposte e risultati dei test: aggiunti, senza duplicati (ogni voce ha un ID univoco).
- Tempo di studio: per ogni giorno si conserva il valore di ciascun dispositivo e si sommano quelli di dispositivi diversi.
- Stato delle lezioni: vince lo stato più avanzato e il miglior punteggio.
- Stato di ripasso degli esercizi: vince la revisione più recente; statistiche e padronanza vengono ricalcolate dalle risposte unite.

In questo modo chi studia su entrambi i dispositivi può riallinearli esportando da uno e importando sull'altro.

**Controlli e gestione degli errori**
- Prima di importare, il file viene controllato (formato, versione, integrità); un file non valido viene rifiutato con un messaggio chiaro e senza modificare i dati esistenti.
- Prima di ogni importazione l'app crea automaticamente una copia di sicurezza dei dati attuali, ripristinabile.
- Se il browser nega la memoria persistente o lo spazio è insufficiente, l'app lo segnala in "Progressi" e consiglia di esportare un backup.
- Gli errori di salvataggio vengono mostrati subito e registrati in un registro consultabile.

## 7. Ripasso intelligente

**Unità di ripasso**: il singolo esercizio (per la pianificazione) e la lezione con i suoi sotto-argomenti (per la padronanza).

**Pianificazione** (algoritmo derivato da SM-2):
- Dopo la prima risposta corretta l'esercizio torna dopo 1 giorno, poi dopo 3, poi l'intervallo cresce moltiplicandosi per un fattore di facilità (partenza 2,5; minimo 1,3).
- Risposta sbagliata: l'esercizio torna nella stessa sessione e poi dopo 1 giorno; il fattore di facilità scende.
- Argomenti con errori frequenti: intervalli dimezzati finché la padronanza non risale.
- Esercizi padroneggiati: intervalli sempre più lunghi, fino a un massimo di 180 giorni.

**Padronanza per lezione** (0-100): media ponderata delle ultime 20 risposte, con più peso alle più recenti e alle risposte date in ripasso a distanza di giorni.

**Stati richiesti dal progetto**

| Stato | Regola |
|---|---|
| Mai studiato | Nessuna risposta registrata |
| Studiato ma non consolidato | Padronanza sotto 80, oppure meno di 2 ripassi riusciti a distanza di almeno 3 giorni |
| Errori frequenti | Almeno il 40% di errori nelle ultime 10 risposte, oppure lezione segnalata come debole in una verifica non superata |
| Padroneggiato | Padronanza almeno 90 e almeno 2 ripassi riusciti a distanza di almeno 7 giorni |

**Sessione "Il mio ripasso"**: 15-25 esercizi al giorno (personalizzabile). Prima quelli scaduti degli argomenti con errori frequenti, poi gli altri scaduti, poi un piccolo numero di esercizi mai visti degli argomenti deboli. L'ordine delle opzioni a scelta multipla viene rimescolato. Dopo una verifica sotto l'80% vengono proposti i ripassi delle lezioni con più errori.

**Esercizi aggiuntivi**: il ripasso usa gli esercizi delle lezioni. Gli item delle verifiche e degli esami non vengono usati nel ripasso, così i test restano una misura reale.

## 8. Tempo di studio

Conta solo il tempo attivo: l'app è visibile e c'è stata un'interazione negli ultimi 2 minuti. Il tempo è registrato per giorno e per sezione.

## 9. Design

Minimalista e professionale: tipografia leggibile (testo 17-18 px), larghezza di lettura limitata, tema chiaro e scuro, contrasto conforme alle linee guida WCAG AA, nessun elemento infantile o gamificato. Su iPhone barra di navigazione in basso; su MacBook barra laterale.

## 10. Configurazione dei servizi (cosa servirà da parte tua)

Non servono account per usare l'app. Per **pubblicarla** a un indirizzo HTTPS (necessario per installarla sull'iPhone) si usa GitHub Pages sul repository pubblico `Lucaresci22/grammatica-inglese` (impostazione Pages: Source = GitHub Actions). Tutto il resto (codice, build, test, pubblicazione) lo preparo io e lo documento qui.

## 11. Stato dell'implementazione (Fase 7, 18-19 dicembre 2026)

| Componente | File | Stato |
|---|---|---|
| Conversione e controllo dei contenuti | `scripts/build-content.mjs` | Fatto: 9 sezioni, numero e ID degli esercizi, risposte accettate, feedback di ogni opzione, rimandi tra lezioni, testo segnaposto vietato |
| Archivio locale | `src/lib/db.ts` (Dexie) | Fatto; `topicStats` è calcolato al volo dalle risposte invece che salvato |
| Correzione automatica | `src/lib/grading.ts` | Fatto: normalizzazione, contrazioni, numeri in lettere, errori previsti, refusi distinti dagli errori grammaticali, controlli per la produzione libera |
| Ripasso dilazionato e stati | `src/lib/srs.ts` | Fatto |
| Backup, importazione con unione | `src/lib/backup.ts` | Fatto (copia di sicurezza automatica prima di ogni importazione) |
| Tempo di studio | `src/lib/studyTime.ts` | Fatto |
| 8 sezioni dell'interfaccia | `src/pages/` | Fatto. Test e verifiche: elenco e storico pronti; le verifiche verranno attivate quando i loro contenuti saranno scritti (Fase 8) |
| PWA (installazione, offline, avviso di aggiornamento) | `vite.config.ts`, `src/components/UpdatePrompt.tsx` | Fatto |

**Test eseguiti**
- 30 test automatici (Vitest): tutte le risposte accettate di tutti gli esercizi risultano corrette, tutti gli errori previsti risultano sbagliati, algoritmo di ripasso, stati, backup e unione.
- 13 test dell'interfaccia (Playwright) superati su Chrome desktop e Chrome in formato iPhone: apertura delle 8 sezioni senza errori, 228 lezioni nel percorso, lezione pilota completa con 20 esercizi svolti e progressi conservati dopo il ricaricamento, feedback degli errori, archivio, esportazione del backup.
- **Non ancora verificato su Safari/WebKit**: il motore WebKit non è scaricabile in questo ambiente. La prova su Safari (MacBook e iPhone) si farà sul sito pubblicato.

## 12. Piano di test (Fase 11)

- Test automatici del motore di correzione con tutte le risposte accettate ed errate di ogni esercizio.
- Test automatici dei contenuti: completezza, ID, rimandi, assenza di segnaposto.
- Test dell'interfaccia su WebKit (Safari) e Chromium, in formato desktop e iPhone.
- Test di persistenza: chiusura e riapertura del browser, funzionamento senza rete, aggiornamento dell'app senza perdita di dati.
- Test di esportazione e importazione: file valido, file non valido, unione di progressi di due dispositivi.
- Prova manuale su MacBook (Safari e Chrome) e iPhone (Safari e app installata sulla Home).
