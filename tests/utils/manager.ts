import fs from 'node:fs'
import path from 'node:path'

import {
  createAccessToken,
  createAdminAccessToken
} from '~/tests/utils/auth.js'
import { currentUser, passwordFor } from '~/tests/utils/users.js'

export const managerBaseUrl =
  process.env.MANAGER_BASE_URL ?? 'http://localhost:3001'

/** Where workers list the forms they create, for global teardown to delete */
export const CREATED_FORMS_DIR = 'playwright/.forms'

export type CreatedForm = { id: string; slug: string }

let workerToken: Promise<string> | undefined

/**
 * A forms-manager token for the user this worker signs in as, so forms made
 * through the API show the same author as forms made in the designer.
 * Fetched once per worker.
 */
function getWorkerToken() {
  workerToken ??= (async () => {
    const { username } = currentUser()
    const token = await createAccessToken({
      clientId: requiredEnv('MOCK_OIDC_CLIENT_ID'),
      clientSecret: requiredEnv('MOCK_OIDC_CLIENT_SECRET'),
      tokenUrl: requiredEnv('MOCK_OIDC_TOKEN_URL'),
      username,
      password: passwordFor(username)
    })
    if (!token) {
      throw new Error(`No access token returned for ${username}`)
    }
    return token
  })()
  return workerToken
}

function requiredEnv(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required configuration for ${name}`)
  }
  return value
}

/**
 * Creates a form in forms-manager with the default organisation and team, as
 * the designer's create-form journey does, and records it for clean-up.
 */
export async function createFormViaApi(title: string): Promise<CreatedForm> {
  const response = await fetch(`${managerBaseUrl}/forms`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await getWorkerToken()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      title,
      organisation: 'Environment Agency',
      teamName: 'Team A',
      teamEmail: 'test@test.gov.uk'
    })
  })
  if (!response.ok) {
    throw new Error(
      `Creating form '${title}' failed: ${response.status} ${await response.text()}`
    )
  }

  const { id, slug } = (await response.json()) as CreatedForm
  recordForCleanUp(id)
  return { id, slug }
}

function recordForCleanUp(id: string) {
  fs.mkdirSync(CREATED_FORMS_DIR, { recursive: true })
  fs.appendFileSync(
    path.join(CREATED_FORMS_DIR, `worker-${process.pid}.txt`),
    `${id}\n`
  )
}

/**
 * Deletes the forms tests created through the API. Live forms can't be
 * deleted, so forms-manager refuses those and they are left. Set
 * KEEP_TEST_FORMS=1 to keep every form, for example to look at one after a
 * failure.
 */
export async function deleteCreatedForms() {
  if (!fs.existsSync(CREATED_FORMS_DIR)) {
    return
  }
  const files = fs
    .readdirSync(CREATED_FORMS_DIR)
    .map((file) => path.join(CREATED_FORMS_DIR, file))

  if (process.env.KEEP_TEST_FORMS) {
    files.forEach((file) => fs.rmSync(file))
    return
  }

  const ids = files.flatMap((file) =>
    fs.readFileSync(file, 'utf-8').split('\n').filter(Boolean)
  )
  if (!ids.length) {
    return
  }

  const token = await createAdminAccessToken()
  const results = await Promise.all(
    ids.map(async (id) => {
      const response = await fetch(`${managerBaseUrl}/forms/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.status
    })
  )

  // 404: the test deleted the form itself
  const deleted = results.filter(
    (status) => status === 200 || status === 404
  ).length
  // 400 is a live form, which can't be deleted
  const failed = results.filter((status) => ![200, 400, 404].includes(status))
  // eslint-disable-next-line no-console
  console.log(
    `Deleted ${deleted} of ${ids.length} test forms (live forms are kept)` +
      (failed.length ? `. ${failed.length} failed: ${failed.join(', ')}` : '')
  )
  files.forEach((file) => fs.rmSync(file))
}
