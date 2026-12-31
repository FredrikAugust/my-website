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
    sql`CREATE TABLE IF NOT EXISTS \`prints\` (
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`title\` text NOT NULL,
  	\`slug\` text NOT NULL,
  	\`photo_id\` integer NOT NULL,
  	\`camera\` text,
  	\`lens\` text,
  	\`film_stock\` text,
  	\`date\` text NOT NULL,
  	\`location\` text NOT NULL,
  	\`backstory\` text,
  	\`edition_size\` numeric DEFAULT 10 NOT NULL,
  	\`remaining\` numeric DEFAULT 10 NOT NULL,
  	\`price\` numeric DEFAULT 50 NOT NULL,
  	\`payment_link_url\` text,
  	\`sort\` numeric DEFAULT 0 NOT NULL,
  	\`published\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `,
  )
  await run(db, sql`CREATE UNIQUE INDEX IF NOT EXISTS \`prints_slug_idx\` ON \`prints\` (\`slug\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`prints_photo_idx\` ON \`prints\` (\`photo_id\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`prints_sort_idx\` ON \`prints\` (\`sort\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`prints_published_idx\` ON \`prints\` (\`published\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`prints_updated_at_idx\` ON \`prints\` (\`updated_at\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`prints_created_at_idx\` ON \`prints\` (\`created_at\`);`)
  await run(
    db,
    sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`prints_id\` integer REFERENCES prints(id);`,
  )
  await run(
    db,
    sql`CREATE INDEX IF NOT EXISTS \`payload_locked_documents_rels_prints_id_idx\` ON \`payload_locked_documents_rels\` (\`prints_id\`);`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX IF EXISTS \`payload_locked_documents_rels_prints_id_idx\`;`)
  await db.run(sql`DROP TABLE IF EXISTS \`prints\`;`)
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
  	\`comments_id\` integer,
  	\`likes_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_id\`) REFERENCES \`blog\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_image_id\`) REFERENCES \`blog_image\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`guestbook_entry_id\`) REFERENCES \`guestbook_entry\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`albums_id\`) REFERENCES \`albums\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`comments_id\`) REFERENCES \`comments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`likes_id\`) REFERENCES \`likes\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(
    sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "blog_id", "blog_image_id", "guestbook_entry_id", "albums_id", "photos_id", "comments_id", "likes_id") SELECT "id", "order", "parent_id", "path", "users_id", "blog_id", "blog_image_id", "guestbook_entry_id", "albums_id", "photos_id", "comments_id", "likes_id" FROM \`payload_locked_documents_rels\`;`,
  )
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_blog_id_idx\` ON \`payload_locked_documents_rels\` (\`blog_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_blog_image_id_idx\` ON \`payload_locked_documents_rels\` (\`blog_image_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_guestbook_entry_id_idx\` ON \`payload_locked_documents_rels\` (\`guestbook_entry_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_albums_id_idx\` ON \`payload_locked_documents_rels\` (\`albums_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_photos_id_idx\` ON \`payload_locked_documents_rels\` (\`photos_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_comments_id_idx\` ON \`payload_locked_documents_rels\` (\`comments_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`payload_locked_documents_rels_likes_id_idx\` ON \`payload_locked_documents_rels\` (\`likes_id\`);`,
  )
}
