import type { Page } from '@playwright/test'
import { dialog, expect, test } from './fixtures.ts'

const panel = (page: Page, name: string) => page.getByRole('region', { name })
const dollars = (value: number) => '$' + value.toLocaleString('en-US', { maximumFractionDigits: 2 })

test('the figures on screen match the API', async ({ page }) => {
  const figures = await (await page.request.get('/api/dashboard')).json()
  await page.goto('/')

  const revenue = panel(page, 'Revenue')
  await expect(revenue).toContainText(dollars(figures.summary.won_this_month))
  await expect(revenue).toContainText(dollars(figures.summary.open_value))
  await expect(revenue).toContainText(dollars(figures.summary.expected_revenue))
  await expect(revenue).toContainText('67%')
  await expect(revenue).toContainText('Overdue follow-ups4')

  const pipeline = panel(page, 'Open pipeline')
  for (const stage of figures.stages) await expect(pipeline).toContainText(dollars(stage.value))
  await expect(panel(page, 'Sales funnel').getByRole('listitem')).toHaveCount(5)
  await expect(panel(page, 'Recent activity').getByRole('listitem')).toHaveCount(10)
  await expect(panel(page, 'Follow-ups').getByRole('checkbox')).toHaveCount(figures.follow_ups.length)

  // Both charts draw all 12 months, and their tooltips have the exact figures.
  await expect(revenue.locator('.recharts-area-dots circle')).toHaveCount(12)
  await expect(panel(page, 'Deals won and lost').locator('.recharts-bar')).toHaveCount(2)
  await page.waitForTimeout(700)
  await revenue.locator('.recharts-area-dots circle').last().hover()
  await expect(revenue.locator('.recharts-tooltip-wrapper')).toContainText(dollars(figures.months[11].revenue))

  await pipeline.getByRole('link', { name: 'Open the board' }).click()
  await expect(page).toHaveURL('/pipeline')
})

test('winning a deal changes the figures the next time the dashboard opens', async ({ page }) => {
  await page.goto('/')
  await expect(panel(page, 'Revenue')).toContainText('$852,300')
  const before = await (await page.request.get('/api/dashboard')).json()

  await page.getByRole('link', { name: 'Deals', exact: true }).click()
  await page.getByRole('button', { name: 'Edit Store refit' }).click()
  await dialog(page).getByLabel('Stage').selectOption('Won')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toHaveCount(0)

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(panel(page, 'Revenue')).toContainText(dollars(before.summary.won_this_month + 64_000))
  await expect(panel(page, 'Revenue')).toContainText('$788,300')
  await expect(panel(page, 'Recent activity').getByRole('listitem').first()).toContainText(
    'Moved from Qualified to Won',
  )
})

test('a follow-up logged from the dashboard can be ticked done there, and undone', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await dialog(page).getByLabel('Deal or contact').selectOption('Loyalty app')
  await dialog(page).getByLabel('Description').fill('Chase the signature')
  await dialog(page).getByLabel('Follow-up date').fill('2020-02-03')
  await dialog(page).getByRole('button', { name: 'Log activity' }).click()

  const followUps = panel(page, 'Follow-ups')
  await expect(followUps.getByRole('heading', { name: 'Overdue · 5' })).toBeVisible()
  const tick = followUps.getByRole('checkbox', { name: 'Mark done: Chase the signature' })
  await tick.click()
  await expect(followUps.getByRole('heading', { name: 'Overdue · 4' })).toBeVisible()
  await expect(panel(page, 'Revenue')).toContainText('Overdue follow-ups4')
  await expect(followUps.locator('s')).toHaveText('Chase the signature')

  await tick.click()
  await expect(followUps.locator('s')).toHaveCount(0)
  await expect(panel(page, 'Revenue')).toContainText('Overdue follow-ups5')
  await tick.click()
  await expect(followUps.locator('s')).toHaveCount(1)
  await expect(panel(page, 'Revenue')).toContainText('Overdue follow-ups4')

  // It's gone the next time the dashboard is opened, but its deal's timeline still has it.
  await page.getByRole('link', { name: 'Deals', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Deals', exact: true, level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Loyalty app' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Chase the signature' })).toContainText('Done')
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(followUps.getByRole('heading', { name: 'Overdue · 4' })).toBeVisible()
  await expect(followUps.getByText('Chase the signature')).toHaveCount(0)
})
