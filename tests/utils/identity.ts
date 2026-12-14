import { randomInt, randomUUID } from 'node:crypto'

import { withDatabase } from '~/tests/utils/mongo.js'

/**
 * Test sign-ins for forms-identity-ui and forms-identity-api.
 *
 * An email address on the test domain is a test address. identity-api sends
 * no email or text message for a test address. It keeps each security code
 * instead, and a test reads the code back from GET /test/otp/{email}/{purpose}
 * using the shared secret OTP_TEST_READ_SECRET. A test sign-in must use an
 * Ofcom test mobile number (07700 900000 to 07700 900999). A text message
 * code is kept under the sign-in's email address. See docs/test-sign-in.md in
 * forms-identity-api.
 */

const identityApiBaseUrl =
  process.env.IDENTITY_API_BASE_URL ?? 'http://localhost:3010'

export const TEST_EMAIL_DOMAIN = 'example.forms.defra.gov.uk'

/** What a security code is for, as identity-api stores it */
export const OTP_PURPOSE = {
  signInVerifyEmail: 'SIGNIN_VERIFY_EMAIL',
  recoveryVerifyPhone: 'RECOVERY_VERIFY_PHONE',
  recoveryVerifyEmail: 'RECOVERY_VERIFY_EMAIL',
  changeEmailVerifyPhone: 'ACCOUNT_CHANGE_EMAIL_VERIFY_PHONE',
  changeEmailVerifyEmail: 'ACCOUNT_CHANGE_EMAIL_VERIFY_EMAIL',
  changePhoneVerifyEmail: 'ACCOUNT_CHANGE_PHONE_VERIFY_EMAIL',
  deleteAccountVerifyEmail: 'ACCOUNT_DELETE_ACCOUNT_VERIFY_EMAIL'
} as const

export type OtpPurpose = (typeof OTP_PURPOSE)[keyof typeof OTP_PURPOSE]

export type TestAccount = {
  email: string
  phoneNumber: string
}

/**
 * A new test address. Each test uses its own, because identity-api limits
 * how many codes an address can be sent.
 */
export function newTestEmail(prefix = 'acceptance') {
  return `${prefix}-${randomUUID()}@${TEST_EMAIL_DOMAIN}`
}

/** A random Ofcom test mobile number, written as 07700900nnn */
export function newTestPhoneNumber() {
  return `07700900${String(randomInt(1000)).padStart(3, '0')}`
}

/**
 * A new test address and test mobile number, for a sign-in that does not
 * exist yet
 */
export function newTestAccount(prefix = 'acceptance'): TestAccount {
  return { email: newTestEmail(prefix), phoneNumber: newTestPhoneNumber() }
}

/** A test mobile number that is not the given one */
export function otherTestPhoneNumber(phoneNumber: string) {
  let other = newTestPhoneNumber()
  while (other === phoneNumber) {
    other = newTestPhoneNumber()
  }
  return other
}

/** A UK mobile number, written as 07700900nnn, in the form +447700900nnn */
export function toE164(phoneNumber: string) {
  return `+44${phoneNumber.replace(/\D/g, '').slice(1)}`
}

function otpTestReadSecret() {
  const secret = process.env.OTP_TEST_READ_SECRET
  if (!secret) {
    throw new Error(
      'OTP_TEST_READ_SECRET environment variable is required to read security codes'
    )
  }
  return secret
}

/**
 * Returns the newest security code identity-api kept for a test address.
 * identity-api keeps the code before it responds, so call this once the page
 * that asks for the code is shown.
 * @param email - the address the code was sent to or, for a text message
 * code, the sign-in's email address
 */
export async function getTestOtp(
  email: string,
  purpose: OtpPurpose
): Promise<string> {
  const response = await fetch(
    `${identityApiBaseUrl}/test/otp/${encodeURIComponent(email)}/${purpose}`,
    { headers: { Authorization: `Bearer ${otpTestReadSecret()}` } }
  )

  if (response.status === 404) {
    throw new Error(`No ${purpose} security code is held for ${email}`)
  }
  if (!response.ok) {
    throw new Error(
      `Reading the ${purpose} security code failed with status ${response.status}`
    )
  }

  const { code } = (await response.json()) as { code: string }
  return code
}

/** A well-formed security code that is not the given one */
export function wrongCode(code: string) {
  return code === '000000' ? '111111' : '000000'
}

/**
 * Removes the limits on how many codes can be sent to these mobile numbers
 * and email addresses. A test that reaches a limit calls this afterwards, so
 * that a later test given the same random mobile number is not locked out.
 */
export async function clearCodeRequestLimits(
  account: TestAccount,
  ...emails: string[]
) {
  const targets = [
    toE164(account.phoneNumber),
    ...[account.email, ...emails].map((email) => email.toLowerCase())
  ]
  await withDatabase('forms-identity-api', (db) =>
    db.collection('otp-lockouts').deleteMany({ target: { $in: targets } })
  )
}
