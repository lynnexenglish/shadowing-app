import { QueryResult } from "pg";
import { db } from "../server.js";
import {
  List,
  ListWithLessonCount,
  ListWithLessons,
  CourseLesson,
  CreateListBody,
  UpdateListBody,
  CourseSettingsInput,
} from "../types.js";

/** Course columns the teacher can set. Fixed list, so safe to put in SQL. */
const SETTINGS_COLUMNS: (keyof CourseSettingsInput)[] = [
  "name",
  "description",
  "content_type",
  "package_type",
  "visibility",
  "cover_image_url",
  "price_usd",
  "price_krw",
  "discount_price_usd",
  "discount_price_krw",
  "discount_starts_at",
  "discount_ends_at",
];

/** Course fields that are safe to show to anyone on the public website. */
const PUBLIC_COURSE_FIELDS = `
  l.id, l.name, l.description, l.content_type, l.package_type,
  l.cover_image_url, l.price_usd, l.price_krw,
  l.discount_price_usd, l.discount_price_krw,
  l.discount_starts_at, l.discount_ends_at, l.created_at`;

/** Lesson fields that free preview lessons share publicly, so they can be played. */
const PREVIEW_CONTENT_FIELDS = [
  "image",
  "script_text",
  "script_type",
  "video_id",
  "video_type",
  "cloudinary_public_id",
  "cloudinary_url",
  "lesson_start_time",
  "lesson_end_time",
] as const;

export interface PublicCourse {
  id: string;
  name: string;
  description: string | null;
  content_type: string;
  package_type: string;
  cover_image_url: string | null;
  price_usd: number | null;
  price_krw: number | null;
  discount_price_usd: number | null;
  discount_price_krw: number | null;
  discount_starts_at: Date | null;
  discount_ends_at: Date | null;
  created_at: Date;
  lesson_count: number;
  preview_count: number;
}

type PreviewContent = Partial<
  Record<(typeof PREVIEW_CONTENT_FIELDS)[number], unknown>
>;

export interface PublicCourseLesson extends PreviewContent {
  id: string;
  title: string;
  category: string | null;
  position: number;
  is_free_preview: boolean;
}

export interface StudentCourse {
  id: string;
  name: string;
  description: string | null;
  content_type: string;
  package_type: string;
  cover_image_url: string | null;
  total_lessons: number;
  completed_lessons: number;
}

/** Postgres returns NUMERIC columns as strings; the API sends numbers. */
function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return Number(value);
}

export function normalizeCourse<
  T extends { price_usd: unknown; discount_price_usd: unknown },
>(row: T): T {
  return {
    ...row,
    price_usd: toNumberOrNull(row.price_usd),
    discount_price_usd: toNumberOrNull(row.discount_price_usd),
  };
}

function settingsEntries(data: CourseSettingsInput) {
  return SETTINGS_COLUMNS.filter((column) => data[column] !== undefined).map(
    (column) => [column, data[column]] as const
  );
}

export const listRepository = {
  findByTeacherId: async (teacherId: string) => {
    const result: QueryResult<ListWithLessonCount> = await db.query(
      `SELECT l.*,
              COUNT(ll.lesson_id)::int as lesson_count,
              COUNT(ll.lesson_id) FILTER (WHERE ll.is_free_preview)::int as preview_count
       FROM lists l
       LEFT JOIN list_lessons ll ON l.id = ll.list_id
       WHERE l.teacher_id = $1
       GROUP BY l.id
       ORDER BY l.created_at DESC`,
      [teacherId]
    );
    return result.rows.map(normalizeCourse);
  },

  findById: async (listId: string) => {
    const result: QueryResult<List> = await db.query(
      "SELECT * FROM lists WHERE id = $1",
      [listId]
    );
    return result.rows[0] ? normalizeCourse(result.rows[0]) : null;
  },

  findByIdWithLessons: async (listId: string) => {
    const list = await listRepository.findById(listId);
    if (!list) {
      return null;
    }

    const lessonsResult: QueryResult<CourseLesson> = await db.query(
      `SELECT l.*, ll.position, ll.is_free_preview
       FROM lessons l
       JOIN list_lessons ll ON l.id = ll.lesson_id
       WHERE ll.list_id = $1
       ORDER BY ll.position ASC, ll.added_at DESC`,
      [listId]
    );

    const listWithLessons: ListWithLessons = {
      ...list,
      lessons: lessonsResult.rows,
    };

    return listWithLessons;
  },

  create: async (teacherId: string, data: CreateListBody) => {
    const entries = settingsEntries(data);
    const columns = ["teacher_id", ...entries.map(([column]) => column)];
    const values = [teacherId, ...entries.map(([, value]) => value)];
    const placeholders = values.map((_, i) => `$${i + 1}`);

    const result: QueryResult<List> = await db.query(
      `INSERT INTO lists (${columns.join(", ")})
       VALUES (${placeholders.join(", ")})
       RETURNING *`,
      values
    );
    return normalizeCourse(result.rows[0]);
  },

  /** Changes only the fields that are set; null clears a field. */
  update: async (listId: string, data: UpdateListBody) => {
    const entries = settingsEntries(data);
    if (entries.length === 0) {
      return listRepository.findById(listId);
    }

    const assignments = entries.map(([column], i) => `${column} = $${i + 1}`);
    const values = entries.map(([, value]) => value);

    const result: QueryResult<List> = await db.query(
      `UPDATE lists
       SET ${assignments.join(", ")}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${values.length + 1}
       RETURNING *`,
      [...values, listId]
    );
    return result.rows[0] ? normalizeCourse(result.rows[0]) : null;
  },

  delete: async (listId: string) => {
    await db.query("DELETE FROM lists WHERE id = $1", [listId]);
  },

  /**
   * Add lessons to the end of a course. Students who already have the course
   * get the new lessons too, inside the course. If a student already had one
   * of them on its own, it moves into the course.
   */
  addLessons: async (
    listId: string,
    lessonIds: string[],
    assignedBy: string
  ) => {
    if (lessonIds.length === 0) return;

    // Get current max position
    const maxResult = await db.query(
      `SELECT COALESCE(MAX(position), -1) as max_pos FROM list_lessons WHERE list_id = $1`,
      [listId]
    );
    let nextPos = parseInt(maxResult.rows[0].max_pos, 10) + 1;

    // Build a query to insert multiple rows with incrementing positions
    const values = lessonIds
      .map((_, i) => `($1, $${i + 2}, ${nextPos + i})`)
      .join(", ");
    const assignedByParam = `$${lessonIds.length + 2}`;

    // One statement, so the course and the students' lessons stay in step.
    await db.query(
      `WITH added AS (
         INSERT INTO list_lessons (list_id, lesson_id, position)
         VALUES ${values}
         ON CONFLICT (list_id, lesson_id) DO NOTHING
         RETURNING lesson_id
       ),
       course_students AS (
         SELECT DISTINCT student_id FROM assignments WHERE list_id = $1
       )
       INSERT INTO assignments (student_id, lesson_id, assigned_by, status, list_id)
       SELECT cs.student_id, added.lesson_id, ${assignedByParam}, 'new', $1
       FROM course_students cs CROSS JOIN added
       ON CONFLICT (student_id, lesson_id)
       DO UPDATE SET list_id = EXCLUDED.list_id
       WHERE assignments.list_id IS NULL`,
      [listId, ...lessonIds, assignedBy]
    );
  },

  /**
   * Take a lesson out of a course. Students keep the lesson and their work on
   * it; it just shows as a lesson of its own instead of inside the course.
   */
  removeLesson: async (listId: string, lessonId: string) => {
    await db.query(
      `WITH removed AS (
         DELETE FROM list_lessons WHERE list_id = $1 AND lesson_id = $2
         RETURNING lesson_id
       )
       UPDATE assignments SET list_id = NULL
       WHERE list_id = $1 AND lesson_id IN (SELECT lesson_id FROM removed)`,
      [listId, lessonId]
    );
  },

  setLessonFreePreview: async (
    listId: string,
    lessonId: string,
    isFreePreview: boolean
  ) => {
    const result = await db.query(
      `UPDATE list_lessons
       SET is_free_preview = $3
       WHERE list_id = $1 AND lesson_id = $2
       RETURNING list_id, lesson_id, is_free_preview`,
      [listId, lessonId, isFreePreview]
    );
    return result.rows[0] || null;
  },

  exists: async (listId: string) => {
    const result = await db.query(
      "SELECT id FROM lists WHERE id = $1",
      [listId]
    );
    return result.rows.length > 0;
  },

  isOwnedByTeacher: async (listId: string, teacherId: string) => {
    const result = await db.query(
      "SELECT id FROM lists WHERE id = $1 AND teacher_id = $2",
      [listId, teacherId]
    );
    return result.rows.length > 0;
  },

  /** Published courses for the landing page, oldest first. */
  findPublished: async () => {
    const result: QueryResult<PublicCourse> = await db.query(
      `SELECT ${PUBLIC_COURSE_FIELDS},
              COUNT(ll.lesson_id)::int AS lesson_count,
              COUNT(ll.lesson_id) FILTER (WHERE ll.is_free_preview)::int AS preview_count
       FROM lists l
       LEFT JOIN list_lessons ll ON ll.list_id = l.id
       WHERE l.visibility = 'published'
       GROUP BY l.id
       ORDER BY l.created_at ASC`
    );
    return result.rows.map(normalizeCourse);
  },

  /**
   * One published course with its lesson list for the public preview page.
   * Only free preview lessons include their video and script.
   */
  findPublishedWithLessons: async (listId: string) => {
    const courseResult: QueryResult<PublicCourse> = await db.query(
      `SELECT ${PUBLIC_COURSE_FIELDS},
              COUNT(ll.lesson_id)::int AS lesson_count,
              COUNT(ll.lesson_id) FILTER (WHERE ll.is_free_preview)::int AS preview_count
       FROM lists l
       LEFT JOIN list_lessons ll ON ll.list_id = l.id
       WHERE l.id = $1 AND l.visibility = 'published'
       GROUP BY l.id`,
      [listId]
    );
    if (courseResult.rows.length === 0) {
      return null;
    }

    const lessonsResult = await db.query(
      `SELECT l.id, l.title, l.category, ll.position, ll.is_free_preview,
              ${PREVIEW_CONTENT_FIELDS.map((field) => `l.${field}`).join(", ")}
       FROM lessons l
       JOIN list_lessons ll ON l.id = ll.lesson_id
       WHERE ll.list_id = $1
       ORDER BY ll.position ASC, ll.added_at DESC`,
      [listId]
    );

    const lessons: PublicCourseLesson[] = lessonsResult.rows.map((row) => {
      const lesson: PublicCourseLesson = {
        id: row.id,
        title: row.title,
        category: row.category,
        position: row.position,
        is_free_preview: row.is_free_preview,
      };
      if (row.is_free_preview) {
        for (const field of PREVIEW_CONTENT_FIELDS) {
          lesson[field] = row[field];
        }
      }
      return lesson;
    });

    return { ...normalizeCourse(courseResult.rows[0]), lessons };
  },

  /** Courses a student was given (through a course assignment), with progress. */
  findForStudent: async (studentId: string) => {
    const result: QueryResult<StudentCourse> = await db.query(
      `SELECT l.id, l.name, l.description, l.content_type, l.package_type,
              l.cover_image_url,
              COUNT(a.id)::int AS total_lessons,
              COUNT(a.id) FILTER (WHERE a.status = 'completed')::int AS completed_lessons
       FROM assignments a
       JOIN lists l ON l.id = a.list_id
       WHERE a.student_id = $1
       GROUP BY l.id
       ORDER BY MIN(a.assigned_at) DESC`,
      [studentId]
    );
    return result.rows;
  },
};
