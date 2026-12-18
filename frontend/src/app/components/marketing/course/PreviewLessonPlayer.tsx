"use client";

import DOMPurify from "dompurify";
import { useTranslations } from "next-intl";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { PublicCourseLesson } from "@/app/Types";
import { SANITIZE_CONFIG } from "@/app/constants/sanitizeConfig";
import { INK, TEXT } from "../landing/tokens";

function cloudinaryVideoUrl(lesson: PublicCourseLesson) {
  if (lesson.cloudinary_url) return lesson.cloudinary_url;
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!lesson.cloudinary_public_id || !cloudName) return null;
  return `https://res.cloudinary.com/${cloudName}/video/upload/${lesson.cloudinary_public_id}.mp4`;
}

/** Video and script of a free preview lesson on the public course page. */
export default function PreviewLessonPlayer({
  lesson,
}: {
  lesson: PublicCourseLesson;
}) {
  const t = useTranslations("landing.coursePreview");

  const youtubeId =
    lesson.video_type !== "cloudinary" && lesson.video_id
      ? lesson.video_id
      : null;
  const videoUrl =
    lesson.video_type === "cloudinary" ? cloudinaryVideoUrl(lesson) : null;
  const scriptHtml =
    lesson.script_type === "text" && lesson.script_text
      ? DOMPurify.sanitize(lesson.script_text, SANITIZE_CONFIG)
      : null;
  const scriptImage =
    lesson.script_type !== "text" && lesson.image ? lesson.image : null;

  if (!youtubeId && !videoUrl && !scriptHtml && !scriptImage) {
    return (
      <Typography sx={{ fontSize: "0.88rem", color: TEXT.muted }}>
        {t("previewEmpty")}
      </Typography>
    );
  }

  return (
    <Stack spacing={2}>
      {youtubeId && (
        <Box
          sx={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 9",
            borderRadius: 3,
            overflow: "hidden",
            bgcolor: INK[900],
          }}
        >
          <Box
            component="iframe"
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?rel=0`}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: 0,
            }}
          />
        </Box>
      )}

      {videoUrl && (
        <Box
          component="video"
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          sx={{
            width: "100%",
            aspectRatio: "16 / 9",
            borderRadius: 3,
            bgcolor: INK[900],
            display: "block",
          }}
        />
      )}

      {scriptHtml && (
        <Box
          sx={{
            p: { xs: 2, md: 2.5 },
            borderRadius: 3,
            bgcolor: "#fff",
            border: "1px solid rgba(10,37,64,0.08)",
            color: INK[800],
            fontSize: "1rem",
            lineHeight: 1.8,
            maxHeight: 420,
            overflowY: "auto",
            "& p": { mb: 1, mt: 0 },
            "& ul, & ol": { pl: 3 },
            "& mark": { borderRadius: "2px", padding: "0 2px" },
          }}
          dangerouslySetInnerHTML={{ __html: scriptHtml }}
        />
      )}

      {scriptImage && (
        <Box
          component="img"
          src={scriptImage}
          alt={t("scriptImageAlt", { title: lesson.title })}
          loading="lazy"
          sx={{ width: "100%", borderRadius: 3, display: "block" }}
        />
      )}
    </Stack>
  );
}
