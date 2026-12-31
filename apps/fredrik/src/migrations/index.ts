import * as migration_20260806_205349_initial_sqlite from './20260806_205349_initial_sqlite';
import * as migration_20261101_115327 from './20261101_115327';
import * as migration_20261218_045436_albums_and_photos from './20261218_045436_albums_and_photos';
import * as migration_20261219_132034_comments from './20261219_132034_comments';
import * as migration_20261219_141500_album_comments_and_likes from './20261219_141500_album_comments_and_likes';
import * as migration_20261225_221000_album_sort from './20261225_221000_album_sort';
import * as migration_20261231_002504_prints from './20261231_002504_prints';
import * as migration_20261231_040000_print_size from './20261231_040000_print_size';

export const migrations = [
  {
    up: migration_20260806_205349_initial_sqlite.up,
    down: migration_20260806_205349_initial_sqlite.down,
    name: '20260806_205349_initial_sqlite',
  },
  {
    up: migration_20261101_115327.up,
    down: migration_20261101_115327.down,
    name: '20261101_115327',
  },
  {
    up: migration_20261218_045436_albums_and_photos.up,
    down: migration_20261218_045436_albums_and_photos.down,
    name: '20261218_045436_albums_and_photos',
  },
  {
    up: migration_20261219_132034_comments.up,
    down: migration_20261219_132034_comments.down,
    name: '20261219_132034_comments',
  },
  {
    up: migration_20261219_141500_album_comments_and_likes.up,
    down: migration_20261219_141500_album_comments_and_likes.down,
    name: '20261219_141500_album_comments_and_likes',
  },
  {
    up: migration_20261225_221000_album_sort.up,
    down: migration_20261225_221000_album_sort.down,
    name: '20261225_221000_album_sort',
  },
  {
    up: migration_20261231_002504_prints.up,
    down: migration_20261231_002504_prints.down,
    name: '20261231_002504_prints',
  },
  {
    up: migration_20261231_040000_print_size.up,
    down: migration_20261231_040000_print_size.down,
    name: '20261231_040000_print_size',
  },
];
