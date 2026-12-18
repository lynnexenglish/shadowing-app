import { Router, Request, Response } from "express";
import createError from "http-errors";
import asyncHandler from "../handlers/asyncHandler.js";
import { requireTeacher } from "../middleware/auth.js";
import { listRepository } from "../repositories/listRepository.js";
import { assignmentRepository } from "../repositories/assignmentRepository.js";
import {
  parseCourseSettings,
  validatePriceState,
} from "../helpers/courseValidation.js";
import { CourseSettingsInput, List } from "../types.js";

const router = Router();

// All routes in this file require teacher role
router.use(requireTeacher);

/** Check the price and discount rules on the course as it will be saved. */
function checkMergedPrices(current: List | null, updates: CourseSettingsInput) {
  const pick = <K extends keyof CourseSettingsInput & keyof List>(key: K) =>
    updates[key] !== undefined ? updates[key] : (current?.[key] ?? null);
  validatePriceState({
    price_usd: pick("price_usd") as number | null,
    price_krw: pick("price_krw") as number | null,
    discount_price_usd: pick("discount_price_usd") as number | null,
    discount_price_krw: pick("discount_price_krw") as number | null,
    discount_starts_at: pick("discount_starts_at") as Date | null,
    discount_ends_at: pick("discount_ends_at") as Date | null,
  });
}

// List all lists for the teacher (with lesson count)
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const lists = await listRepository.findByTeacherId(teacherId);

    res.json({
      success: true,
      data: lists,
    });
  })
);

// Create a new list
router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const settings = parseCourseSettings(req.body ?? {}, { requireName: true });
    checkMergedPrices(null, settings);

    const list = await listRepository.create(teacherId, {
      ...settings,
      name: settings.name as string,
    });

    res.status(201).json({
      success: true,
      data: list,
    });
  })
);

// Get a single list with its lessons
router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id } = req.params;

    // Check ownership
    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    const list = await listRepository.findByIdWithLessons(id);
    if (!list) {
      throw createError(404, "List not found");
    }

    res.json({
      success: true,
      data: list,
    });
  })
);

// Update a list
router.patch(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id } = req.params;

    // Check ownership
    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    const settings = parseCourseSettings(req.body ?? {}, {
      requireName: false,
    });
    const current = await listRepository.findById(id);
    checkMergedPrices(current, settings);

    // A module is a single lesson, so it cannot hold more than one
    if (settings.package_type === "module") {
      const lessonIds = await listRepository.findLessonIds(id);
      if (lessonIds.length > 1) {
        throw createError(
          400,
          "A module can only have one lesson. Remove lessons first, or keep it as a course."
        );
      }
    }

    const list = await listRepository.update(id, settings);

    if (!list) {
      throw createError(404, "List not found");
    }

    res.json({
      success: true,
      data: list,
    });
  })
);

// Delete a list
router.delete(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id } = req.params;

    // Check ownership
    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    await listRepository.delete(id);

    res.json({
      success: true,
      message: "List deleted successfully",
    });
  })
);

// Add lessons to a list
router.post(
  "/:id/lessons",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id } = req.params;
    const { lessonIds } = req.body;

    // Check ownership
    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    if (!Array.isArray(lessonIds) || lessonIds.length === 0) {
      throw createError(400, "lessonIds array is required");
    }

    const list = await listRepository.findById(id);
    if (list?.package_type === "module") {
      const existing = await listRepository.findLessonIds(id);
      const total = new Set([...existing, ...lessonIds]).size;
      if (total > 1) {
        throw createError(400, "A module can only have one lesson.");
      }
    }

    await listRepository.addLessons(id, lessonIds);

    // Return updated list with lessons
    const updated = await listRepository.findByIdWithLessons(id);

    res.json({
      success: true,
      message: "Lessons added to list",
      data: updated,
    });
  })
);

// Assign all lessons in a course to a student
router.post(
  "/:id/assign",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id } = req.params;
    const { studentId } = req.body;

    if (!studentId) {
      throw createError(400, "Student ID is required");
    }

    // Check ownership
    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    const count = await assignmentRepository.bulkAssignFromList(
      studentId,
      id,
      teacherId
    );

    res.status(201).json({
      success: true,
      message: `${count} lessons assigned`,
      data: { assignedCount: count },
    });
  })
);

// Mark a lesson in the course as a free preview (shown on the public course page)
router.patch(
  "/:id/lessons/:lessonId",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id, lessonId } = req.params;
    const { isFreePreview } = req.body ?? {};

    if (typeof isFreePreview !== "boolean") {
      throw createError(400, "isFreePreview must be true or false");
    }

    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    const updated = await listRepository.setLessonFreePreview(
      id,
      lessonId,
      isFreePreview
    );
    if (!updated) {
      throw createError(404, "Lesson is not in this course");
    }

    res.json({
      success: true,
      data: updated,
    });
  })
);

// Remove a lesson from a list
router.delete(
  "/:id/lessons/:lessonId",
  asyncHandler(async (req: Request, res: Response) => {
    const teacherId = req?.user?.id;
    if (!teacherId) {
      throw createError(401, "Unauthorized");
    }

    const { id, lessonId } = req.params;

    // Check ownership
    const isOwner = await listRepository.isOwnedByTeacher(id, teacherId);
    if (!isOwner) {
      throw createError(404, "List not found");
    }

    await listRepository.removeLesson(id, lessonId);

    res.json({
      success: true,
      message: "Lesson removed from list",
    });
  })
);

export default router;
