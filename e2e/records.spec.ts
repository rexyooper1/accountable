import { dialog, expect, firstColumn, row, test } from './fixtures.ts'

test('organizations: add, search, sort, edit and delete', async ({ page }) => {
  await page.goto('/organizations')
  await expect(page.getByText('15 organizations')).toBeVisible()

  await page.getByRole('button', { name: 'Add organization' }).click()
  await dialog(page).getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog(page).getByText('Enter a name')).toBeVisible()
  await dialog(page).getByLabel('Name').fill('Aardwell Paper')
  await dialog(page).getByLabel('Industry').fill('Stationery')
  await dialog(page).getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog(page)).toHaveCount(0)

  await page.reload()
  await expect(page.getByText('16 organizations')).toBeVisible()
  await page.getByRole('searchbox').fill('station')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(row(page, 'Aardwell Paper')).toBeVisible()
  await page.getByRole('searchbox').clear()

  await page.getByRole('button', { name: 'Name' }).click()
  await expect.poll(async () => (await firstColumn(page))[0]).toBe('Aardwell Paper')
  await page.getByRole('button', { name: 'Name' }).click()
  await expect.poll(async () => (await firstColumn(page)).at(-1)).toBe('Aardwell Paper')

  await page.getByRole('button', { name: 'Edit Aardwell Paper' }).click()
  await dialog(page).getByLabel('Name').fill('Aardwell Print')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(row(page, 'Aardwell Print')).toBeVisible()

  await page.getByRole('button', { name: 'Delete Kestrel Manufacturing' }).click()
  await expect(dialog(page)).toContainText('Delete Kestrel Manufacturing?')
  await expect(dialog(page)).toContainText('Its 3 contacts and 2 deals will be kept, with no organization.')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, 'Kestrel Manufacturing')).toHaveCount(0)

  await page.reload()
  await expect(row(page, 'Aardwell Print')).toBeVisible()
  await expect(row(page, 'Kestrel Manufacturing')).toHaveCount(0)
  await page.goto('/deals')
  await expect(row(page, 'ERP integration')).toBeVisible()
  await expect(row(page, 'ERP integration')).not.toContainText('Kestrel')
})

test('contacts: add, search, sort, filter by status, edit and delete', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await dialog(page).getByLabel('Name').fill('Abel Aaronson')
  await dialog(page).getByLabel('Email').fill('abel')
  await dialog(page).getByLabel('Organization').selectOption('Lumen Home')
  await dialog(page).getByRole('button', { name: 'Add contact' }).click()
  await expect(dialog(page).getByText('Enter an email address like name@example.com')).toBeVisible()
  await dialog(page).getByLabel('Email').fill('abel@lumenhome.example')
  await dialog(page).getByRole('button', { name: 'Add contact' }).click()
  await expect(dialog(page)).toHaveCount(0)

  await page.reload()
  await expect(row(page, 'Abel Aaronson')).toContainText('Lead')
  await expect(row(page, 'Abel Aaronson')).toContainText('Lumen Home')

  await page.getByRole('button', { name: 'Name' }).click()
  await page.getByRole('button', { name: 'Name' }).click()
  // Past 40 rows, the last ones are drawn when they come near.
  await page.keyboard.press('End')
  await expect.poll(async () => (await firstColumn(page)).at(-1)).toBe('Abel Aaronson')

  await page.getByRole('button', { name: 'Customer', exact: true }).click()
  await expect(row(page, 'Abel Aaronson')).toHaveCount(0)
  await expect(row(page, 'Priya Nair')).toBeVisible()
  expect(await page.locator('tbody [data-status]:not([data-status=customer])').count()).toBe(0)
  await page.getByRole('button', { name: 'Lead', exact: true }).click()
  await page.getByRole('searchbox').fill('abel')
  await expect(page.locator('tbody tr')).toHaveCount(1)

  await page.getByRole('button', { name: 'Edit Abel Aaronson' }).click()
  await dialog(page).getByLabel('Status').selectOption('Qualified')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(0)
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await expect(row(page, 'Abel Aaronson')).toContainText('Qualified')

  await page.getByRole('searchbox').fill('Ana Sousa')
  await page.getByRole('button', { name: 'Delete Ana Sousa' }).click()
  await expect(dialog(page)).toContainText(/logged on them will be deleted\. Their 1 deal will be kept/)
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(row(page, 'Ana Sousa')).toBeVisible()
  await page.getByRole('button', { name: 'Delete Ana Sousa' }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, 'Ana Sousa')).toHaveCount(0)

  await page.goto('/deals')
  await expect(row(page, 'Website rebuild')).toBeVisible()
  await expect(row(page, 'Website rebuild')).not.toContainText('Ana')
})

test('deals: add, search, sort, edit and delete', async ({ page }) => {
  await page.goto('/deals')
  await expect(page.locator('tbody').getByText('Late', { exact: true })).toHaveCount(4)

  await page.getByRole('button', { name: 'Add deal' }).click()
  await dialog(page).getByLabel('Name').fill('Zebra crossing')
  await dialog(page).getByLabel('Organization').selectOption('Lumen Home')
  await dialog(page).getByLabel('Main contact').selectOption('Greta Holm')
  await dialog(page).getByLabel('Stage').selectOption('Proposal')
  await dialog(page).getByLabel('Value').fill('$999,000.50')
  await dialog(page).getByLabel('Expected close date').fill('2020-01-31')
  await dialog(page).getByRole('button', { name: 'Add deal' }).click()
  await expect(dialog(page)).toHaveCount(0)

  await page.reload()
  const added = row(page, 'Zebra crossing')
  for (const text of ['Lumen Home', 'Greta Holm', 'Proposal', '$999,000.50', '50%', 'Late', '31 Jan 2020']) {
    await expect(added).toContainText(text)
  }

  await page.getByRole('button', { name: 'Value' }).click()
  await expect.poll(async () => (await firstColumn(page)).at(-1)).toBe('Zebra crossing')
  await page.getByRole('button', { name: 'Value' }).click()
  await expect.poll(async () => (await firstColumn(page))[0]).toBe('Zebra crossing')
  await page.getByRole('searchbox').fill('greta')
  await expect(page.locator('tbody tr')).toHaveCount(1)

  await page.getByRole('button', { name: 'Edit Zebra crossing' }).click()
  await dialog(page).getByLabel('Stage').selectOption('Negotiation')
  await expect(dialog(page).getByLabel('Probability')).toHaveValue('75')
  await dialog(page).getByLabel('Probability').fill('85')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(added).toContainText('Negotiation')
  await expect(added).toContainText('85%')

  await page.getByRole('button', { name: 'Delete Zebra crossing' }).click()
  await expect(dialog(page)).toContainText('The 1 activity in its timeline will be deleted.')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Nothing matches "greta".')).toBeVisible()
  await page.reload()
  await expect(page.getByText('30 deals')).toBeVisible()
})

test('record pages link to each other, and can edit and delete their record', async ({ page }) => {
  await page.goto('/organizations')
  await row(page, 'Kestrel Manufacturing').getByText('Manufacturing', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Kestrel Manufacturing' })).toBeVisible()
  await page.getByRole('region', { name: 'Contacts' }).getByRole('link', { name: 'Joel Haddad' }).click()
  await expect(page.getByRole('heading', { name: 'Joel Haddad' })).toBeVisible()
  await page.getByRole('link', { name: 'ERP integration' }).first().click()
  await expect(page.getByRole('heading', { name: 'ERP integration' })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Kestrel Manufacturing' }).click()

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await dialog(page).getByLabel('Name').fill('Kestrel Works')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Kestrel Works' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL('/organizations')
  await expect(page.getByText('14 organizations')).toBeVisible()
})
