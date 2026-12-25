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
  await run(db, sql`ALTER TABLE \`albums\` ADD \`sort\` numeric DEFAULT 0 NOT NULL;`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`albums_sort_idx\` ON \`albums\` (\`sort\`);`)
  await db.run(sql`UPDATE \`albums\` SET \`sort\` = 1 WHERE \`slug\` = 'jazz-hands';`)
  await db.run(
    sql`UPDATE \`albums\` SET \`sort\` = 2 WHERE \`slug\` = 'hong-kong-but-mostly-during-daytime';`,
  )
  await db.run(sql`UPDATE \`albums\` SET \`sort\` = 3 WHERE \`slug\` = 'dipping-my-toes-in-ultramax';`)
  await db.run(
    sql`UPDATE \`albums\` SET \`sort\` = 4 WHERE \`slug\` = 'visiting-a-friend-in-milano-2';`,
  )
  await db.run(sql`UPDATE \`albums\` SET \`sort\` = 5 WHERE \`slug\` = 'viajecito-a-tenerife';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX IF EXISTS \`albums_sort_idx\`;`)
  await db.run(sql`ALTER TABLE \`albums\` DROP COLUMN \`sort\`;`)
}
