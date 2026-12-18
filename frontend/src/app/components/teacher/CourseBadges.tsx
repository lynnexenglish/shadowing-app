"use client";
import { useTranslations } from "next-intl";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import { FiGlobe, FiLock } from "react-icons/fi";
import type { List } from "../../Types";

type CourseBadgeData = Pick<
  List,
  "visibility" | "content_type" | "package_type"
>;

/** Small chips for a course: Published / Private, 1-on-1 / Self-paced, Module. */
export default function CourseBadges({ course }: { course: CourseBadgeData }) {
  const t = useTranslations("teacher.courseForm");
  const isPublished = course.visibility === "published";

  return (
    <Stack
      direction="row"
      spacing={0.75}
      useFlexGap
      flexWrap="wrap"
      justifyContent="center"
    >
      <Chip
        size="small"
        icon={isPublished ? <FiGlobe size={12} /> : <FiLock size={12} />}
        label={isPublished ? t("badgePublished") : t("badgePrivate")}
        color={isPublished ? "success" : "default"}
        variant={isPublished ? "filled" : "outlined"}
        sx={{ fontWeight: 500, fontSize: "0.7rem", height: 22 }}
      />
      <Chip
        size="small"
        label={
          course.content_type === "self_paced"
            ? t("badgeSelfPaced")
            : t("badgeOneOnOne")
        }
        variant="outlined"
        color="primary"
        sx={{ fontWeight: 500, fontSize: "0.7rem", height: 22 }}
      />
      {course.package_type === "module" && (
        <Chip
          size="small"
          label={t("badgeModule")}
          variant="outlined"
          color="secondary"
          sx={{ fontWeight: 500, fontSize: "0.7rem", height: 22 }}
        />
      )}
    </Stack>
  );
}
