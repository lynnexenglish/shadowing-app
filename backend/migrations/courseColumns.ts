import pool from "../db.js";

type AddColumn = (
  table: string,
  column: string,
  definition: string
) => Promise<void>;

/**
 * Course management columns (Milestone 1).
 * Every column is additive with a safe default, so existing courses keep
 * working: they start as private 1-on-1 courses with no price.
 */
export async function initCourseColumns(addColumnIfNotExists: AddColumn) {
  await addColumnIfNotExists(
    "lists",
    "content_type",
    "VARCHAR(20) NOT NULL DEFAULT 'one_on_one' CHECK (content_type IN ('one_on_one', 'self_paced'))"
  );
  await addColumnIfNotExists(
    "lists",
    "package_type",
    "VARCHAR(20) NOT NULL DEFAULT 'course' CHECK (package_type IN ('course', 'module'))"
  );
  await addColumnIfNotExists(
    "lists",
    "visibility",
    "VARCHAR(20) NOT NULL DEFAULT 'private' CHECK (visibility IN ('published', 'private'))"
  );
  await addColumnIfNotExists("lists", "cover_image_url", "TEXT");
  await addColumnIfNotExists(
    "lists",
    "price_usd",
    "NUMERIC(10,2) CHECK (price_usd >= 0)"
  );
  await addColumnIfNotExists(
    "lists",
    "price_krw",
    "INTEGER CHECK (price_krw >= 0)"
  );
  await addColumnIfNotExists(
    "lists",
    "discount_price_usd",
    "NUMERIC(10,2) CHECK (discount_price_usd >= 0)"
  );
  await addColumnIfNotExists(
    "lists",
    "discount_price_krw",
    "INTEGER CHECK (discount_price_krw >= 0)"
  );
  await addColumnIfNotExists("lists", "discount_starts_at", "TIMESTAMPTZ");
  await addColumnIfNotExists("lists", "discount_ends_at", "TIMESTAMPTZ");

  // Lessons the teacher marks as free to watch on the public preview page
  await addColumnIfNotExists(
    "list_lessons",
    "is_free_preview",
    "BOOLEAN NOT NULL DEFAULT FALSE"
  );

  // Link every lesson to its teacher, ready for more teachers later
  await addColumnIfNotExists(
    "lessons",
    "teacher_id",
    "UUID REFERENCES users(id) ON DELETE SET NULL"
  );

  // Existing lessons were all made by the one teacher. Only fill them in
  // while there is exactly one teacher, so nothing is ever guessed.
  await pool.query(`
    UPDATE lessons
    SET teacher_id = (SELECT id FROM users WHERE role = 'teacher')
    WHERE teacher_id IS NULL
      AND (SELECT COUNT(*) FROM users WHERE role = 'teacher') = 1
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_lists_visibility ON lists(visibility)
  `);
}
