import { Router, Request, Response } from "express";
import createError from "http-errors";
import asyncHandler from "../handlers/asyncHandler.js";
import { listRepository } from "../repositories/listRepository.js";

const router = Router();

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Published courses for the landing page Courses section
router.get(
  "/",
  asyncHandler(async (_req: Request, res: Response) => {
    const courses = await listRepository.findPublished();
    res.json({
      success: true,
      data: courses,
    });
  })
);

// One published course with its lessons for the public preview page
router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!UUID_PATTERN.test(id)) {
      throw createError(404, "Course not found");
    }

    const course = await listRepository.findPublishedWithLessons(id);
    if (!course) {
      throw createError(404, "Course not found");
    }

    res.json({
      success: true,
      data: course,
    });
  })
);

export default router;
