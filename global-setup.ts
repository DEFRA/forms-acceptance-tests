import { chromium, FullConfig } from '@playwright/test'
import { LoginPage } from '~/pages/LoginPage.js'
import dotenv from 'dotenv'
import fs from 'node:fs'
import {
  AUTH_DIR,
  TestUser,
  currentUser,
  saveWorkerUser,
  storageStatePath,
  usersForWorkers
} from '~/tests/utils/users.js'

dotenv.config()

const TWENTY_MINUTES = 20 * 60 * 1000

/** A saved session is reused if it is recent and belongs to the same user */
function hasFreshSession(parallelIndex: number, user: TestUser) {
  const authFile = storageStatePath(parallelIndex)
  if (!fs.existsSync(authFile)) {
    return false
  }
  try {
    if (currentUser(parallelIndex).username !== user.username) {
      return false
    }
  } catch {
    return false
  }
  return Date.now() - fs.statSync(authFile).mtime.getTime() < TWENTY_MINUTES
}

async function login(baseURL: string, parallelIndex: number, user: TestUser) {
  const browser = await chromium.launch()
  const page = await browser.newPage({ baseURL })
  const loginPage = new LoginPage(page, user.displayName)
  await page.goto('/library')
  await loginPage.login(user.username, user.password)
  await loginPage.verifyUserLoggedIn()
  await page.context().storageState({ path: storageStatePath(parallelIndex) })
  saveWorkerUser(parallelIndex, user)
  await browser.close()
}

async function globalSetup(config: FullConfig) {
  fs.mkdirSync(AUTH_DIR, { recursive: true })
  const users = usersForWorkers(config.workers)
  // The same designer the tests use (BASE_URL, or localhost:3000)
  const baseURL = config.projects[0].use.baseURL ?? 'http://localhost:3000'

  await Promise.all(
    users.map(async (user, parallelIndex) => {
      if (hasFreshSession(parallelIndex, user)) {
        // eslint-disable-next-line no-console
        console.log(`Using existing authentication state for ${user.username}.`)
        return
      }
      await login(baseURL, parallelIndex, user)
      // eslint-disable-next-line no-console
      console.log(`Logged in as ${user.username} and saved its state.`)
    })
  )
}

export default globalSetup
