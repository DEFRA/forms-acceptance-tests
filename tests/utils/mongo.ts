import { MongoClient, type Db } from 'mongodb'

/**
 * Direct access to the test harness's MongoDB, for what the services offer no
 * API for: reading audit records and ending a sign-in early. The harness runs
 * MongoDB as a one-member replica set, so a client outside Docker has to
 * connect to it directly.
 */
const mongoUri =
  process.env.MONGO_URI ?? 'mongodb://localhost:27017/?directConnection=true'

/** Connects, runs the work against the named database, and disconnects */
export async function withDatabase<T>(
  name: string,
  work: (db: Db) => Promise<T>
): Promise<T> {
  const client = new MongoClient(mongoUri)
  try {
    return await work(client.db(name))
  } finally {
    await client.close()
  }
}
