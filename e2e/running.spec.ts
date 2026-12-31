import { spawnSync } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { App } from './app.ts'
import { dialog, expect, row, test } from './fixtures.ts'

test('changes survive a restart, and the reset command restores the sample data', async ({ page }, info) => {
  test.setTimeout(60_000)
  // A copy of its own, as this test stops and starts it.
  const app = new App(20 + info.parallelIndex)
  app.deleteDatabase()
  await app.start()
  try {
    // A new database is filled on first start.
    const organizations = async () => (await page.request.get(`${app.url}/api/organizations`)).json()
    expect(await organizations()).toHaveLength(15)
    const added = await page.request.post(`${app.url}/api/organizations`, { data: { name: 'Aardwell Paper' } })
    expect(added.status()).toBe(201)

    await app.stop()
    await app.start()
    expect(await organizations()).toHaveLength(16)

    app.resetData()
    expect(await organizations()).toHaveLength(15)
  } finally {
    await app.stop()
  }
})

test('starting when a port is taken stops with a clear message', async ({ app }, info) => {
  const taken = 5480 + info.parallelIndex
  const other = net.createServer().listen(taken, '127.0.0.1')
  await new Promise((resolve) => other.once('listening', resolve))
  const result = spawnSync(process.execPath, ['scripts/dev.mjs'], {
    cwd: path.join(import.meta.dirname, '..'),
    env: { ...app.env, ACCOUNTABLE_WEB_PORT: String(taken), ACCOUNTABLE_API_PORT: String(8480 + info.parallelIndex) },
    encoding: 'utf8',
    timeout: 10_000,
  })
  other.close()
  expect(result.status).toBe(1)
  expect(result.stderr).toContain(`port ${taken} is already being used by another program`)
})

test('deleting a deal from its page goes back to the list', async ({ page }) => {
  await page.goto('/deals')
  await row(page, 'ERP integration').getByRole('link').click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL('/deals')
  await expect(page.getByText('29 deals')).toBeVisible()
})
