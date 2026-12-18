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
  await run(db, sql`CREATE TABLE IF NOT EXISTS \`albums\` (
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`title\` text NOT NULL,
  	\`slug\` text NOT NULL,
  	\`description\` text,
  	\`place\` text,
  	\`year\` numeric NOT NULL,
  	\`year_locked\` integer DEFAULT false,
  	\`published\` integer DEFAULT false,
  	\`cover_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`cover_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await run(db, sql`CREATE UNIQUE INDEX IF NOT EXISTS \`albums_slug_idx\` ON \`albums\` (\`slug\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`albums_year_idx\` ON \`albums\` (\`year\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`albums_published_idx\` ON \`albums\` (\`published\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`albums_cover_idx\` ON \`albums\` (\`cover_id\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`albums_updated_at_idx\` ON \`albums\` (\`updated_at\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`albums_created_at_idx\` ON \`albums\` (\`created_at\`);`)
  await run(db, sql`CREATE TABLE IF NOT EXISTS \`photos\` (
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`alt\` text NOT NULL,
  	\`album_id\` integer NOT NULL,
  	\`sort\` numeric DEFAULT 0 NOT NULL,
  	\`width\` numeric NOT NULL,
  	\`height\` numeric NOT NULL,
  	\`blur_data_u_r_l\` text,
  	\`dominant_color\` text,
  	\`taken_at\` text,
  	\`camera\` text,
  	\`lens\` text,
  	\`original_key\` text,
  	\`original_filename\` text,
  	\`variants\` text,
  	\`published\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`album_id\`) REFERENCES \`albums\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`photos_album_idx\` ON \`photos\` (\`album_id\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`photos_sort_idx\` ON \`photos\` (\`sort\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`photos_published_idx\` ON \`photos\` (\`published\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`photos_updated_at_idx\` ON \`photos\` (\`updated_at\`);`)
  await run(db, sql`CREATE INDEX IF NOT EXISTS \`photos_created_at_idx\` ON \`photos\` (\`created_at\`);`)
  await run(
    db,
    sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`albums_id\` integer REFERENCES albums(id);`,
  )
  await run(
    db,
    sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`photos_id\` integer REFERENCES photos(id);`,
  )
  await run(
    db,
    sql`CREATE INDEX IF NOT EXISTS \`payload_locked_documents_rels_albums_id_idx\` ON \`payload_locked_documents_rels\` (\`albums_id\`);`,
  )
  await run(
    db,
    sql`CREATE INDEX IF NOT EXISTS \`payload_locked_documents_rels_photos_id_idx\` ON \`payload_locked_documents_rels\` (\`photos_id\`);`,
  )
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`albums\`;`)
  await db.run(sql`DROP TABLE \`photos\`;`)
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
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_id\`) REFERENCES \`blog\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_image_id\`) REFERENCES \`blog_image\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`guestbook_entry_id\`) REFERENCES \`guestbook_entry\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "blog_id", "blog_image_id", "guestbook_entry_id") SELECT "id", "order", "parent_id", "path", "users_id", "blog_id", "blog_image_id", "guestbook_entry_id" FROM \`payload_locked_documents_rels\`;`)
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
}
