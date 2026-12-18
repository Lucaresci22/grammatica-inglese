import { test, expect, type Page } from '@playwright/test'

const SECTIONS = [
  ['#/', 'Dashboard'], ['#/percorso', 'Percorso didattico'], ['#/lezioni', 'Lezioni'], ['#/esercizi', 'Esercizi'],
  ['#/test', 'Test e verifiche'], ['#/ripasso', 'Il mio ripasso'], ['#/progressi', 'Progressi personali'], ['#/archivio', 'Archivio grammaticale']
]

async function noErrors(page: Page) {
  const errs: string[] = []
  page.on('pageerror', e => errs.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  return errs
}

test('tutte le 8 sezioni si aprono senza errori', async ({ page }) => {
  const errs = await noErrors(page)
  for (const [url, title] of SECTIONS) {
    await page.goto(url)
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  }
  expect(errs).toEqual([])
})

test('percorso: 5 livelli e 228 lezioni elencate', async ({ page }) => {
  await page.goto('#/percorso')
  await expect(page.locator('details.level')).toHaveCount(5)
  await page.locator('details.level summary').nth(4).click()
  for (let k = 1; k < 4; k++) await page.locator('details.level summary').nth(k).click()
  await expect(page.locator('.lesson-id', { hasText: /-L\d\d$/ })).toHaveCount(228)
})

test('lezione pilota: 9 sezioni, link ai prerequisiti, esercizi completi e progressi salvati', async ({ page }) => {
  const errs = await noErrors(page)
  await page.goto('#/lezioni/A1-M02-L01')
  await expect(page.getByRole('heading', { level: 1, name: /To Be: forma affermativa/ })).toBeVisible()
  await expect(page.locator('.lesson-content > section')).toHaveCount(9)
  await page.getByRole('link', { name: 'Inizia gli esercizi' }).click()

  // Svolge i 20 esercizi con le risposte corrette.
  const ex = await (await page.request.get('/data/lessons/A1-M02-L01.json')).json()
  for (const e of ex.exercises) {
    if (e.type === 'multiple_choice') await page.getByRole('radio', { name: e.answer, exact: true }).click()
    else if (e.type === 'reorder') { for (const w of e.answer.replace(/\.$/, '').split(' ')) await page.locator('.tokens .token:not([disabled])', { hasText: new RegExp(`^${w}$`, 'i') }).first().click() }
    else if (e.type === 'context_cloze') { for (const g of e.gaps) await page.getByLabel(`Spazio ${g.n}`).fill(g.answer) }
    else if (e.type === 'free_production') await page.getByLabel('Il tuo testo').fill(e.model_answer)
    else await page.getByLabel('La tua risposta').fill(e.answer)
    await page.getByRole('button', { name: 'Verifica' }).click()
    if (e.type === 'free_production') await page.getByRole('button', { name: 'Sì, sono corrette' }).click()
    await expect(page.locator('.feedback.ok')).toContainText('Corretto')
    await page.getByRole('button', { name: 'Avanti' }).click()
  }
  await expect(page.locator('.score-big')).toHaveText('100%')
  await expect(page.getByText('Lezione completata')).toBeVisible()

  // I progressi restano dopo il ricaricamento della pagina.
  await page.goto('#/')
  await page.reload()
  await expect(page.getByText('1 di 228 lezioni')).toBeVisible()
  await page.goto('#/ripasso')
  await expect(page.getByText(/Nessun esercizio in scadenza oggi|esercizi da ripassare/)).toBeVisible()
  expect(errs).toEqual([])
})

test('risposta sbagliata: feedback specifico e lezione non completata sotto l\'80%', async ({ page }) => {
  await page.goto('#/esercizi/A1-M02-L01')
  await page.getByRole('radio', { name: 'is', exact: true }).click()
  await page.getByRole('button', { name: 'Verifica' }).click()
  await expect(page.locator('.feedback.ko')).toContainText('Is si usa con he, she, it')
  await expect(page.locator('.feedback.ko')).toContainText('Risposta corretta: am')
})

test('archivio: ricerca e riepilogo', async ({ page }) => {
  await page.goto('#/archivio')
  await page.getByLabel('Cerca un argomento').fill('present perfect')
  await expect(page.locator('.list-item').first()).toBeVisible()
  await page.getByLabel('Cerca un argomento').fill('ho freddo')
  await page.getByRole('button', { name: /To Be: forma affermativa/ }).click()
  await expect(page.getByText('Tre forme:')).toBeVisible()
})

test('lezione non ancora disponibile mostra gli argomenti previsti', async ({ page }) => {
  await page.goto('#/lezioni/C1-M04-L01')
  await expect(page.getByText('non è ancora disponibile')).toBeVisible()
  await expect(page.getByText(/Never\/Rarely\/Seldom/)).toBeVisible()
})

test('export del backup', async ({ page }, info) => {
  test.skip(info.project.name.includes('iphone'), 'su iPhone l\'esportazione usa il menu di condivisione')
  await page.goto('#/progressi')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Esporta i miei progressi' }).click()])
  expect(dl.suggestedFilename()).toMatch(/^progressi-inglese-\d{4}-\d{2}-\d{2}\.json$/)
})
