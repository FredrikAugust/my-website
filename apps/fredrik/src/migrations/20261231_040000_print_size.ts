import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// A preview build can start this migration from more than one worker. Statements
// that already landed are skipped so the next boot can finish the empty tables.
async function run(db: MigrateUpArgs['db'], statement: ReturnType<typeof sql>) {
  try {
    await db.run(statement)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const cause = error instanceof Error && error.cause ? String(error.cause) : ''
    if (/already exists|duplicate column name/i.test(`${message} ${cause}`)) return
    throw error
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await run(db, sql`ALTER TABLE \`prints\` ADD \`size\` text DEFAULT '20 × 30 cm';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`prints\` DROP COLUMN \`size\`;`)
}
