// Starts and stops copies of the app for the tests, on spare ports and databases of their own.
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const dataFolder = path.join(import.meta.dirname, '.data')

export class App {
  readonly webPort: number
  readonly database: string
  readonly env: NodeJS.ProcessEnv
  private stopRunning?: () => Promise<void>

  /** Apps with different numbers have nothing in common. */
  constructor(number: number) {
    this.webPort = 5440 + number
    this.database = path.join(dataFolder, `test-${number}.db`)
    this.env = {
      ...process.env,
      ACCOUNTABLE_DB_PATH: this.database,
      ACCOUNTABLE_WEB_PORT: String(this.webPort),
      ACCOUNTABLE_API_PORT: String(8440 + number),
    }
  }

  get url() {
    return `http://localhost:${this.webPort}`
  }

  deleteDatabase() {
    for (const suffix of ['', '-journal']) rmSync(this.database + suffix, { force: true })
  }

  /** Runs what `npm run dev` runs, and waits until it says the app is ready. */
  async start() {
    const windows = process.platform === 'win32'
    const child = spawn(process.execPath, ['scripts/dev.mjs'], {
      cwd: root,
      env: this.env,
      detached: !windows,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const exited = new Promise<void>((resolve) => child.once('exit', () => resolve()))
    this.stopRunning = async () => {
      // The backend and the frontend are the child's own children, so stop the whole family.
      if (windows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'])
      else if (child.exitCode === null) process.kill(-child.pid!, 'SIGTERM')
      await exited
    }

    let output = ''
    await new Promise<void>((resolve, reject) => {
      const listen = (chunk: Buffer) => {
        output += chunk
        if (output.includes('Accountable is running')) resolve()
      }
      child.stdout.on('data', listen)
      child.stderr.on('data', listen)
      void exited.then(() => reject(new Error(`The app didn't start:\n${output}`)))
    })
  }

  async stop() {
    await this.stopRunning?.()
    this.stopRunning = undefined
  }

  /** What `npm run seed` runs. */
  resetData() {
    execFileSync('uv', ['run', '--directory', 'backend', 'python', '-m', 'app.seed'], {
      cwd: root,
      env: this.env,
    })
  }
}
