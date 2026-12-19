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
  await run(
    db,
    sql`CREATE TABLE IF NOT EXISTS \`comments\` (
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`name\` text NOT NULL,
  	\`message\` text NOT NULL,
  	\`target\` text NOT NULL,
  	\`photo_id\` integer,
  	\`post_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`post_id\`) REFERENCES \`blog\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `,
  )
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`comments_target_idx\` ON \`comments\` (\`target\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`comments_photo_idx\` ON \`comments\` (\`photo_id\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`comments_post_idx\` ON \`comments\` (\`post_id\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`comments_updated_at_idx\` ON \`comments\` (\`updated_at\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`comments_created_at_idx\` ON \`comments\` (\`created_at\`);`)
  await run(
    db,
    sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`comments_id\` integer REFERENCES comments(id);`,
  )
  await run(
    db,
    sql`CREATE INDEX IF NOT EXISTS \`payload_locked_documents_rels_comments_id_idx\` ON \`payload_locked_documents_rels\` (\`comments_id\`);`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`comments\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`blog_id\` integer,
  	\`blog_image_id\` integer,
  	\`guestbook_entry_id\` integer,
  	\`albums_id\` integer,
  	\`photos_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_id\`) REFERENCES \`blog\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_image_id\`) REFERENCES \`blog_image\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`guestbook_entry_id\`) REFERENCES \`guestbook_entry\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`albums_id\`) REFERENCES \`albums\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "blog_id", "blog_image_id", "guestbook_entry_id", "albums_id", "photos_id") SELECT "id", "order", "parent_id", "path", "users_id", "blog_id", "blog_image_id", "guestbook_entry_id", "albums_id", "photos_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_blog_id_idx\` ON \`payload_locked_documents_rels\` (\`blog_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_blog_image_id_idx\` ON \`payload_locked_documents_rels\` (\`blog_image_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_guestbook_entry_id_idx\` ON \`payload_locked_documents_rels\` (\`guestbook_entry_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_albums_id_idx\` ON \`payload_locked_documents_rels\` (\`albums_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_photos_id_idx\` ON \`payload_locked_documents_rels\` (\`photos_id\`);`)
}
