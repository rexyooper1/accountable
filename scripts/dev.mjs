// `npm run dev`: starts the backend and the frontend together and prints the one address to open.
import net from 'node:net'
import path from 'node:path'
import concurrently from 'concurrently'

const root = path.join(import.meta.dirname, '..')
const webPort = readPort('ACCOUNTABLE_WEB_PORT', 5173)
const apiPort = readPort('ACCOUNTABLE_API_PORT', 8000)

// People open "localhost", which can mean either address, so a program on the other one could answer
// in our place. The backend is only ever reached at 127.0.0.1.
for (const [port, variable, addresses] of [
  [webPort, 'ACCOUNTABLE_WEB_PORT', ['127.0.0.1', '::1']],
  [apiPort, 'ACCOUNTABLE_API_PORT', ['127.0.0.1']],
]) {
  if (await isTaken(port, addresses)) {
    console.error(
      `Accountable can't start: port ${port} is already being used by another program.\n` +
        `Accountable may already be running in another window. If not, close the other program,\n` +
        `or set ${variable} to a free port. docs/STATUS.md says how.`,
    )
    process.exit(1)
  }
}

console.log('Starting Accountable...')

const env = { ACCOUNTABLE_WEB_PORT: String(webPort), ACCOUNTABLE_API_PORT: String(apiPort) }
const { result } = concurrently(
  [
    {
      name: 'backend',
      command: `uv run --directory backend uvicorn app.main:app --port ${apiPort} --log-level warning`,
      env,
    },
    {
      name: 'frontend',
      // Vite would refuse to start beside another copy, but the tests must run while the app is open.
      // Each port has its own cache (see vite.config.ts), so the copies don't get in each other's way.
      command: 'npm run dev --silent --workspace frontend -- --logLevel warn --bypass-lock',
      env,
    },
  ],
  { cwd: root, killOthersOn: ['failure', 'success'], prefixColors: ['blue', 'green'] },
)

let stopped = false
const finished = result.then(
  () => (stopped = true),
  () => {
    stopped = true
    process.exitCode = 1
  },
)

await Promise.race([announceWhenReady(), finished])

async function announceWhenReady() {
  await answers(`http://127.0.0.1:${apiPort}/api/health`)
  await answers(`http://127.0.0.1:${webPort}/`)
  if (stopped) return
  console.log(`\n  Accountable is running. Open http://localhost:${webPort}\n  Press Ctrl+C to stop it.\n`)
}

async function answers(url) {
  while (!stopped) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // Not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
}

function readPort(variable, usual) {
  const port = Number(process.env[variable] || usual)
  if (Number.isInteger(port) && port > 0 && port < 65536) return port
  console.error(`${variable} must be a port number, such as ${usual}.`)
  process.exit(1)
}

async function isTaken(port, addresses) {
  for (const address of addresses) {
    const problem = await problemWith(port, address)
    // Some computers have no ::1 at all, which is fine.
    if (problem && (address !== '::1' || problem === 'EADDRINUSE')) return true
  }
  return false
}

/** Why a port can't be used at an address, if it can't. */
function problemWith(port, address) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', (error) => resolve(error.code))
    server.listen(port, address, () => server.close(() => resolve(undefined)))
  })
}
