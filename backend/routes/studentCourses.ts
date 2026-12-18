import { Router, Request, Response } from "express";
import createError from "http-errors";
import asyncHandler from "../handlers/asyncHandler.js";
import { listRepository } from "../repositories/listRepository.js";

const router = Router();

// Courses the logged-in student was given, with cover image and progress
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req?.user?.id;
    if (!userId) {
      throw createError(401, "Unauthorized");
    }

    const courses = await listRepository.findForStudent(userId);
    res.json({
      success: true,
      data: courses,
    });
  })
);

export default router;
