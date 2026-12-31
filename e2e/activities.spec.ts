import { dialog, expect, test } from './fixtures.ts'

test('an activity logged on a deal shows on the deal and on its main contact', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'ERP integration' }).click()
  await page.getByRole('button', { name: 'Log activity' }).click()
  await dialog(page).getByLabel('Type').selectOption('Call')
  await dialog(page).getByLabel('Description').fill('Agreed the demo agenda')
  await dialog(page).getByLabel('Follow-up date').fill('2020-02-03')
  await dialog(page).getByRole('button', { name: 'Log activity' }).click()

  const entries = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')
  await expect(entries.first()).toContainText('Agreed the demo agenda')
  await expect(entries.first()).toContainText('Overdue · 3 Feb 2020')

  await page.getByRole('main').getByRole('link', { name: 'Joel Haddad' }).click()
  await expect(page.getByRole('heading', { name: 'Joel Haddad' })).toBeVisible()
  await expect(entries.first()).toContainText('Agreed the demo agenda')
  await expect(entries.first().getByRole('link', { name: 'ERP integration' })).toBeVisible()

  // Tick it done, then undo it.
  const tick = entries.first().getByRole('checkbox')
  await tick.click()
  await expect(entries.first()).toContainText('Done')
  await tick.click()
  await expect(entries.first()).toContainText('Overdue')

  // Edit it, then delete it.
  await entries.first().getByRole('button', { name: /^Edit/ }).click()
  await dialog(page).getByLabel('Description').fill('Agreed the demo date')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(entries.first()).toContainText('Agreed the demo date')
  await page.reload()
  await entries.first().getByRole('button', { name: /^Delete/ }).click()
  await expect(dialog(page)).toContainText('Delete this activity?')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Agreed the demo date')).toHaveCount(0)
})

test('a finished follow-up given a new date is back on the dashboard', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'ERP integration' }).click()
  await page.getByRole('button', { name: 'Log activity' }).click()
  await dialog(page).getByLabel('Description').fill('Ring about renewal')
  await dialog(page).getByLabel('Follow-up date').fill('2020-02-03')
  await dialog(page).getByRole('button', { name: 'Log activity' }).click()
  const entry = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem').first()
  await entry.getByRole('checkbox').click()
  await expect(entry).toContainText('Done · 3 Feb 2020')

  // The year has to be in full.
  await entry.getByRole('button', { name: /^Edit/ }).click()
  await dialog(page).getByLabel('Follow-up date').fill('0020-02-04')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toContainText('Enter the year in full')
  await dialog(page).getByLabel('Follow-up date').fill('2020-02-04')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(entry).toContainText('Overdue · 4 Feb 2020')
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Follow-ups' })).toContainText('Ring about renewal')
})

test('a deal’s activities move to its new main contact, and a stage change is logged', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'ERP integration' }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await dialog(page).getByLabel('Main contact').selectOption('Irene Castellan')
  await dialog(page).getByLabel('Stage').selectOption('Proposal')
  await dialog(page).getByRole('button', { name: 'Save' }).click()

  const entries = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')
  await expect(entries.first()).toContainText('Moved from Qualified to Proposal')
  await expect(entries.first().getByRole('button')).toHaveCount(0)
  await page.getByRole('main').getByRole('link', { name: 'Irene Castellan' }).click()
  await expect(entries.first()).toContainText('Moved from Qualified to Proposal')

  await page.goto('/contacts')
  await page.getByRole('link', { name: 'Joel Haddad' }).click()
  await expect(entries.first()).toBeVisible()
  await expect(entries.getByRole('link', { name: 'ERP integration' })).toHaveCount(0)
})

test('an organization’s timeline has the activities of its contacts and its deals', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'ERP integration' }).click()
  const log = async (description: string, followUp = '') => {
    await page.getByRole('button', { name: 'Log activity' }).click()
    await dialog(page).getByLabel('Description').fill(description)
    await dialog(page).getByLabel('Follow-up date').fill(followUp)
    await dialog(page).getByRole('button', { name: 'Log activity' }).click()
    await expect(dialog(page)).toHaveCount(0)
  }
  await log('Agreed the demo agenda', '2020-02-03')
  const details = page.getByRole('region', { name: 'Details' })
  const organization = await details.locator('a[href^="/organizations/"]').innerText()

  await page.goto('/organizations')
  await page.getByRole('link', { name: organization, exact: true }).click()
  const contactLink = page.getByRole('region', { name: 'Contacts' }).getByRole('link').first()
  const contact = await contactLink.innerText()
  await contactLink.click()
  await expect(page.getByRole('heading', { name: contact })).toBeVisible()
  await log('Sent a thank-you card')
  await page.getByRole('main').getByRole('link', { name: organization }).first().click()

  await expect(page.getByRole('heading', { name: organization })).toBeVisible()
  const entries = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')
  const card = entries.filter({ hasText: 'Sent a thank-you card' })
  await expect(card.getByRole('link', { name: contact })).toBeVisible()
  const agenda = entries.filter({ hasText: 'Agreed the demo agenda' })
  await expect(agenda).toContainText('Overdue · 3 Feb 2020')
  await agenda.getByRole('checkbox').click()
  await expect(agenda).toContainText('Done')
  await agenda.getByRole('link', { name: 'ERP integration' }).click()
  await expect(page.getByRole('heading', { name: 'ERP integration' })).toBeVisible()
  await expect(agenda).toContainText('Done')
})
