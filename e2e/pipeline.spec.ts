import type { Page } from '@playwright/test'
import { dialog, expect, row, test } from './fixtures.ts'

const column = (page: Page, stage: string) => page.getByRole('region', { name: stage, exact: true })
const cards = (page: Page, stage: string) => column(page, stage).locator('[data-deal]')
const names = (page: Page, stage: string) =>
  cards(page, stage).evaluateAll((all) => all.map((card) => card.getAttribute('data-deal')))
const card = (page: Page, name: string) => page.locator(`[data-deal="${name}"]`)

/** Drags a card with the mouse, letting go a little inside the top or bottom of the target. */
async function drag(page: Page, name: string, target: ReturnType<typeof card>, edge: 'top' | 'bottom' = 'top') {
  const from = (await card(page, name).boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(from.x + 60, from.y + 30, { steps: 3 })
  // Across columns, aim twice, as a person would: the column makes room, which moves the target.
  const crosses = Math.abs((await target.boundingBox())!.x - from.x) > 40
  for (const steps of crosses ? [12, 4] : [12]) {
    const to = (await target.boundingBox())!
    await page.mouse.move(to.x + 60, edge === 'top' ? to.y + 10 : to.y + to.height - 4, { steps })
  }
  await page.mouse.up()
}

const NEW = ['Fleet tracking pilot', 'Clinic rollout, phase 1', 'Annual support renewal']
const QUALIFIED = ['ERP integration', 'Store refit', 'Data migration']

test.beforeEach(async ({ page }) => {
  await page.goto('/pipeline')
  await expect(card(page, NEW[0]!)).toBeVisible()
  expect(await names(page, 'New')).toEqual(NEW)
  expect(await names(page, 'Qualified')).toEqual(QUALIFIED)
})

test('a card dragged to the middle of another column stays there, with new totals', async ({ page }) => {
  await expect(page.getByText('Open value$852,300')).toBeVisible()
  await drag(page, NEW[0]!, card(page, QUALIFIED[1]!))

  const expected = [QUALIFIED[0], NEW[0], QUALIFIED[1], QUALIFIED[2]]
  await expect.poll(() => names(page, 'Qualified')).toEqual(expected)
  await expect(card(page, NEW[0]!)).toContainText('25%')
  await expect(column(page, 'Qualified')).toContainText('$263,500')
  await expect(column(page, 'New')).toContainText('$104,500')

  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(card(page, NEW[0]!)).toBeVisible()
  expect(await names(page, 'Qualified')).toEqual(expected)
  expect(await names(page, 'New')).toEqual(NEW.slice(1))

  await page.goto('/deals')
  await expect(row(page, NEW[0]!)).toContainText('Qualified')
  await expect(row(page, NEW[0]!)).toContainText('25%')
})

test('a card dragged up or down its own column stays there', async ({ page }) => {
  await drag(page, NEW[0]!, card(page, NEW[2]!), 'bottom')
  await expect.poll(() => names(page, 'New')).toEqual([NEW[1], NEW[2], NEW[0]])
  await page.waitForLoadState('networkidle')
  await drag(page, NEW[2]!, card(page, NEW[1]!))
  await expect.poll(() => names(page, 'New')).toEqual([NEW[2], NEW[1], NEW[0]])
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(card(page, NEW[0]!)).toBeVisible()
  expect(await names(page, 'New')).toEqual([NEW[2], NEW[1], NEW[0]])
})

test('a card can go last in a column, or into an empty one', async ({ page }) => {
  await drag(page, NEW[0]!, card(page, QUALIFIED[2]!), 'bottom')
  await expect.poll(() => names(page, 'Qualified')).toEqual([...QUALIFIED, NEW[0]])
  await drag(page, NEW[1]!, card(page, NEW[0]!), 'bottom')
  await expect.poll(() => names(page, 'New')).toEqual([NEW[2]])
  await drag(page, NEW[2]!, card(page, QUALIFIED[0]!))
  await expect.poll(() => names(page, 'New')).toEqual([])
  await drag(page, QUALIFIED[1]!, column(page, 'New'))
  await expect.poll(() => names(page, 'New')).toEqual([QUALIFIED[1]])
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(card(page, QUALIFIED[1]!)).toBeVisible()
  expect(await names(page, 'New')).toEqual([QUALIFIED[1]])
})

test('a plain click opens the deal', async ({ page }) => {
  await card(page, NEW[0]!).click()
  await expect(page.getByRole('heading', { name: NEW[0]! })).toBeVisible()
})

test('a card can be moved with the keyboard', async ({ page }) => {
  await card(page, NEW[0]!).focus()
  await page.keyboard.press('Space')
  await expect(page.locator('[aria-live]').getByText(`${NEW[0]} is over New, place 1`)).toBeAttached()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => names(page, 'Qualified')).toHaveLength(4)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(100)
  await page.keyboard.press('Space')
  const expected = [QUALIFIED[0], NEW[0], QUALIFIED[1], QUALIFIED[2]]
  await expect.poll(() => names(page, 'Qualified')).toEqual(expected)
  await page.waitForLoadState('networkidle')

  // Escape puts a card back.
  await card(page, NEW[1]!).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => names(page, 'Qualified')).toHaveLength(5)
  await page.keyboard.press('Escape')
  await expect.poll(() => names(page, 'New')).toEqual([NEW[1], NEW[2]])

  // Enter opens the deal.
  await card(page, NEW[1]!).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: NEW[1]! })).toBeVisible()
})

test('a deal added in a column starts at that stage, at the top', async ({ page }) => {
  await column(page, 'Proposal').getByRole('button', { name: 'Add deal' }).click()
  await dialog(page).getByLabel('Name').fill('Zebra crossing')
  await dialog(page).getByLabel('Organization').selectOption('Lumen Home')
  await dialog(page).getByLabel('Value').fill('5000')
  await dialog(page).getByRole('button', { name: 'Add deal' }).click()
  await expect.poll(async () => (await names(page, 'Proposal'))[0]).toBe('Zebra crossing')
  await expect(card(page, 'Zebra crossing')).toContainText('50%')
})

test.describe('when saving fails', () => {
  test.use({ expectedErrors: [/500/] })

  test('the card goes back, with a message', async ({ page }) => {
    await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: '' }))
    await drag(page, NEW[0]!, card(page, QUALIFIED[0]!))
    await expect(page.getByText(`${NEW[0]} couldn't be moved, so it's back where it was.`)).toBeVisible()
    expect(await names(page, 'New')).toEqual(NEW)
    expect(await names(page, 'Qualified')).toEqual(QUALIFIED)
  })
})

test('winning a deal, then reopening it', async ({ page }) => {
  // Felix is qualified, and Store refit is expected some weeks from now.
  const dateIn = (text: string | null) => /\d{1,2} \w{3} \d{4}/.exec(text ?? '')?.[0]
  const expected = dateIn(await card(page, 'Store refit').textContent())!
  await drag(page, 'Store refit', cards(page, 'Won').first())
  await expect.poll(async () => (await names(page, 'Won'))[0]).toBe('Store refit')
  await page.waitForLoadState('networkidle')

  await page.goto('/deals')
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  await expect(row(page, 'Store refit')).toContainText('Won')
  await expect(row(page, 'Store refit')).toContainText('100%')
  await expect(row(page, 'Store refit')).toContainText(today.replace('Sept', 'Sep'))
  await page.goto('/contacts')
  await expect(row(page, 'Felix Osei')).toContainText('Customer')

  await page.goto('/pipeline')
  await drag(page, 'Store refit', card(page, QUALIFIED[0]!))
  await expect(card(page, 'Store refit')).toContainText(expected)
  await expect(card(page, 'Store refit')).toContainText('25%')
  await page.waitForLoadState('networkidle')
  await page.goto('/contacts')
  await expect(row(page, 'Felix Osei')).toContainText('Customer')
})

test('jumping to the end of long columns shows all of their cards', async ({ page }) => {
  const [{ organization_id }] = await (await page.request.get('/api/deals')).json()
  for (const stage of ['new', 'won']) {
    for (let number = 1; number <= 45; number++) {
      const data = { name: `Extra ${stage} ${number}`, stage, value: 100, organization_id }
      expect((await page.request.post('/api/deals', { data })).status()).toBe(201)
    }
  }
  await page.goto('/pipeline')
  await expect(card(page, 'Extra won 45')).toBeVisible()
  // The Won cards are shorter, so the end of their column is well above the end of the page.
  await expect
    .poll(async () => {
      // In one jump, as when dragging the scrollbar. The End key would scroll past every card.
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      return [(await names(page, 'New')).length, (await names(page, 'Won')).length]
    })
    .toEqual([48, 57])
})
