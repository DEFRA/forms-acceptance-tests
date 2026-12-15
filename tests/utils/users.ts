import fs from 'node:fs'
import path from 'node:path'

/**
 * Who each Playwright worker signs in as.
 *
 * The designer keeps the create-form journey (and other in-progress state) in
 * the user's session, so workers that share a sign-in overwrite each other's
 * answers. With more than one worker, each worker signs in as its own
 * acceptance-N user from the mock OIDC server (forms-development-tools
 * users.yml and seed-users.json). With one worker the AUTH_* user from .env is
 * used, as before.
 */

export const AUTH_DIR = 'playwright/.auth'

/** Mock OIDC users set up for parallel workers, password "password" */
export const ACCEPTANCE_USER_COUNT = 5
const ACCEPTANCE_USER_PASSWORD = 'password'

export interface TestUser {
  username: string
  password: string
  displayName: string
}

/** Session file of a worker. Outside a worker (global setup) index 0 */
export function storageStatePath(
  parallelIndex = Number(process.env.TEST_PARALLEL_INDEX ?? 0)
) {
  return path.join(AUTH_DIR, `user-${parallelIndex}.json`)
}

function userFilePath(parallelIndex: number) {
  return path.join(AUTH_DIR, `user-${parallelIndex}.meta.json`)
}

/** The users global setup signs in, one for each worker */
export function usersForWorkers(workers: number): TestUser[] {
  if (workers <= 1) {
    const username = process.env.AUTH_EMAIL
    const password = process.env.AUTH_PASSWORD
    const displayName = process.env.AUTH_DISPLAY_NAME
    if (!username || !password || !displayName) {
      throw new Error(
        'Authentication credentials not found in environment variables.'
      )
    }
    return [{ username, password, displayName }]
  }

  if (workers > ACCEPTANCE_USER_COUNT) {
    throw new Error(
      `${workers} workers need ${workers} acceptance users, but only ${ACCEPTANCE_USER_COUNT} exist. Use --workers ${ACCEPTANCE_USER_COUNT} or fewer, or add users to forms-development-tools (oidc-config users.yml and seed-users.json) and ACCEPTANCE_USER_COUNT.`
    )
  }

  return Array.from({ length: workers }, (_, i) => ({
    username: `acceptance-${i + 1}`,
    password: ACCEPTANCE_USER_PASSWORD,
    displayName: `Acceptance ${i + 1}`
  }))
}

/** The password of a user from usersForWorkers */
export function passwordFor(username: string) {
  if (/^acceptance-\d+$/.test(username)) {
    return ACCEPTANCE_USER_PASSWORD
  }
  if (username === process.env.AUTH_EMAIL && process.env.AUTH_PASSWORD) {
    return process.env.AUTH_PASSWORD
  }
  throw new Error(`No password known for ${username}`)
}

/** Records who a worker's session file belongs to */
export function saveWorkerUser(parallelIndex: number, user: TestUser) {
  const { username, displayName } = user
  fs.writeFileSync(
    userFilePath(parallelIndex),
    JSON.stringify({ username, displayName })
  )
}

/** Who the current worker is signed in as */
export function currentUser(
  parallelIndex = Number(process.env.TEST_PARALLEL_INDEX ?? 0)
): Pick<TestUser, 'username' | 'displayName'> {
  return JSON.parse(
    fs.readFileSync(userFilePath(parallelIndex), 'utf-8')
  ) as Pick<TestUser, 'username' | 'displayName'>
}
