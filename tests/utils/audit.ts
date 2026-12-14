import { expect } from '@playwright/test'
import type { Filter } from 'mongodb'

import { withDatabase } from '~/tests/utils/mongo.js'

/**
 * Audit records of forms-identity events. forms-identity-api publishes each
 * event to SNS, and forms-audit-api reads it from SQS and stores it. An event
 * forms-audit-api does not accept is sent to the dead letter queue instead of
 * being stored, so a stored record shows the event was accepted.
 * forms-audit-api has no API for reading these records, so they are read from
 * its database.
 */

export type AuditRecord = {
  type: string
  source: string
  category: string
  entityId: string
  createdBy: { id: string; displayName: string }
  data: Record<string, unknown>
}

/** The audit event types of forms-identity, as forms-model names them */
export const AUDIT_EVENT = {
  accountRecovered: 'IDENTITY_ACCOUNT_RECOVERED',
  signInSuccessful: 'IDENTITY_SIGN_IN_SUCCESSFUL',
  recoveryDetailsNotMatched: 'IDENTITY_RECOVERY_DETAILS_NOT_MATCHED',
  emailAddressUpdated: 'IDENTITY_EMAIL_ADDRESS_UPDATED'
} as const

/**
 * How long to wait for a record. forms-audit-api polls SQS, so a record
 * usually arrives about 10 seconds after the event, but has taken over 30
 * seconds when several tests run at once.
 */
export const AUDIT_RECORD_TIMEOUT = 60000

function findAuditRecords(filter: Filter<AuditRecord>) {
  return withDatabase('forms-audit-api', (db) =>
    db
      .collection<AuditRecord>('audit-records')
      .find(filter, { projection: { _id: 0 } })
      .toArray()
  )
}

/**
 * Waits for the one audit record that matches the filter, and returns it.
 * Fails if none arrives in time, or if more than one matches.
 */
export async function waitForAuditRecord(
  filter: Filter<AuditRecord>
): Promise<AuditRecord> {
  let records: AuditRecord[] = []
  await expect
    .poll(
      async () => {
        records = await findAuditRecords(filter)
        return records.length
      },
      {
        message: `an audit record matching ${JSON.stringify(filter)}`,
        timeout: AUDIT_RECORD_TIMEOUT
      }
    )
    .toBe(1)
  return records[0]
}
