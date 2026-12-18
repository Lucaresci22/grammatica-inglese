# CONTENT FORMAT – Formato dei file di lezioni, esercizi e verifiche

**Ultimo aggiornamento:** 18 dicembre 2026 · **Fase:** 5 · **Esempio di riferimento:** lezione pilota `content/A1/A1-M02/A1-M02-L01/`.

I contenuti didattici sono file di dati separati dal codice della piattaforma. Si possono correggere o ampliare senza toccare l'applicazione.

## 1. Struttura delle cartelle

```
content/
  A1/
    A1-M02/
      A1-M02-L01/
        lesson.md        ← testo della lezione (sezioni 1-8 + rimando agli esercizi)
        exercises.json   ← esercizi della lezione con soluzioni e feedback
      A1-M02-VER.json    ← verifica di modulo
    A1-CUM.json          ← test cumulativo intermedio
    A1-EXAM.json         ← esame finale
```

## 2. File `lesson.md`

**Intestazione (front matter)** obbligatoria:

| Campo | Esempio | Note |
|---|---|---|
| id | A1-M02-L01 | Identico al programma e alla checklist |
| title | To Be: forma affermativa e usi | |
| level, module, module_title | A1, A1-M02, Il verbo To Be | |
| prerequisites | [A1-M01-L04] | ID dal programma |
| exercises | 20 | Numero previsto dal programma |
| version | 1 | Aumenta a ogni modifica sostanziale |
| status_development | Sviluppato | Stati della checklist |
| status_verification | Verifica didattica superata | Stati della checklist |

**Sezioni obbligatorie, con questi titoli esatti** (la piattaforma le usa per la navigazione e per l'archivio grammaticale):
`## 1. Introduzione` · `## 2. Spiegazione teorica` · `## 3. Formule grammaticali` · `## 4. Esempi` · `## 5. Confronti` · `## 6. Errori comuni degli italiani` · `## 7. Eccezioni e casi particolari` · `## 8. Riepilogo` · `## 9. Esercizi`

**Convenzioni di scrittura**
- Formule in blocchi di codice (` ``` `), visualizzate come schemi.
- Esempi in tabella a due colonne *Inglese | Italiano*; la colonna inglese ha l'ascolto con sintesi vocale.
- Errori in tabella *Errore | Forma corretta | Perché*; le forme errate barrate (`~~…~~`).
- Rimandi ad altre lezioni sempre con l'ID (es. A1-M03-L01): la piattaforma li trasforma in collegamenti.
- La sezione 8 (Riepilogo) è la scheda mostrata nell'archivio grammaticale.

## 3. File `exercises.json`

### 3.1 Campi comuni a tutti gli esercizi

| Campo | Obbligatorio | Descrizione |
|---|---|---|
| id | sì | `ID-LEZIONE-Enn` |
| type | sì | Una delle tipologie del punto 3.2 |
| difficulty | sì | 1 riconoscimento · 2 applicazione guidata · 3 produzione e contesto |
| topics | sì | Sotto-argomenti (es. `be-age`): usati per l'analisi degli errori e il ripasso |
| instructions | sì | Consegna in italiano |
| prompt / text / tokens | sì | Contenuto dell'esercizio |
| answer | sì | Risposta di riferimento |
| accepted | sì (risposte aperte) | Tutte le risposte corrette accettate |
| explanation | sì | Perché la risposta è corretta |
| option_feedback | sì (scelta multipla) | Spiegazione di ogni opzione sbagliata |
| common_errors | consigliato | Risposte sbagliate prevedibili con feedback specifico |

### 3.2 Tipologie e campi specifici

| type | Tipologia | Campi specifici |
|---|---|---|
| multiple_choice | Scelta multipla | options, answer, option_feedback |
| gap_fill | Completamento | prompt con `___`, accepted |
| verb_form | Forma verbale corretta | prompt con `___ (verbo)`, accepted |
| transformation | Trasformazione | prompt, accepted, eventuali vincoli (es. require_contraction) |
| translation_it_en | Traduzione italiano-inglese | prompt, accepted (tutte le rese corrette) |
| translation_en_it | Traduzione inglese-italiano | prompt, accepted |
| error_correction | Correzione degli errori | prompt errato, accepted |
| reorder | Riordino delle parole | tokens, accepted |
| free_production | Costruzione autonoma | model_answer, checks, self_assessment |
| context_cloze | Esercizio contestualizzato | text con `[n]`, gaps (answer, accepted, explanation per spazio) |

## 4. Regole di correzione automatica

1. **Normalizzazione** di risposta e soluzioni: maiuscole/minuscole ignorate; spazi iniziali, finali e multipli rimossi; punto, punto esclamativo e interrogativo finali facoltativi; apostrofi tipografici (’) trattati come apostrofi semplici.
2. **Equivalenza delle contrazioni**: forme piene e contratte equivalenti (I'm = I am, you're = you are, isn't = is not, don't = do not, can't = cannot, won't = will not…), salvo esercizi che chiedono espressamente una delle due (`require_contraction`).
3. **Numeri**: cifre e parole equivalenti dove indicato (30 = thirty).
4. **Confronto** con `answer` e con tutte le voci di `accepted`: corrispondenza = risposta corretta.
5. **Errori previsti**: se la risposta corrisponde a una voce di `common_errors`, la piattaforma mostra quel feedback specifico.
6. **Refusi**: una differenza di una sola lettera in una parola lunga rispetto a una risposta accettata viene segnalata come "possibile errore di battitura" e non conta come errore grammaticale; lo studente la corregge e riprova.
7. **Produzione libera**: controlli automatici (`checks`: strutture obbligatorie e vietate) + confronto con la soluzione modello + autovalutazione. Una risposta che supera i controlli ma non è riconosciuta può essere segnalata come corretta dallo studente; la segnalazione viene registrata per la revisione e la risposta, se corretta, viene aggiunta ad `accepted`.
8. **Ripetizione**: ogni esercizio si può ripetere; vengono registrati tutti i tentativi.

## 5. Dati per il ripasso

Ogni risposta registra: ID esercizio, lezione, `topics`, esito, risposta data, data e ora. Il sistema di ripasso calcola la padronanza per lezione e per sotto-argomento e ripropone esercizi degli argomenti con errori frequenti.

## 6. Verifiche ed esami

Stesso formato degli esercizi, in un file con: id, titolo, lezioni coperte, soglia (80), durata indicativa e, per gli esami, sezioni con soglia minima (65%). Ogni item ha il campo `source_lesson` per l'analisi degli errori. Gli item non duplicano gli esercizi delle lezioni.
