"use client";
import { useTranslations } from "next-intl";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { FiBookOpen, FiCheck } from "react-icons/fi";
import type { StudentCourse } from "../../Types";

interface StudentCoursesProps {
  courses: StudentCourse[];
  selectedCourseId: string | null;
  onSelect: (courseId: string | null) => void;
}

/** The student's courses with their cover images. Picking one filters the lessons below. */
export default function StudentCourses({
  courses,
  selectedCourseId,
  onSelect,
}: StudentCoursesProps) {
  const t = useTranslations("student");

  if (courses.length === 0) return null;

  return (
    <Box sx={{ mb: 4 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          mb: 1.5,
          gap: 2,
        }}
      >
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
          {t("myCourses")}
        </Typography>
        {selectedCourseId && (
          <Chip
            label={t("showAllLessons")}
            onClick={() => onSelect(null)}
            size="small"
            variant="outlined"
          />
        )}
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            md: "repeat(3, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
        }}
      >
        {courses.map((course) => {
          const selected = course.id === selectedCourseId;
          return (
            <Card
              key={course.id}
              sx={{
                outline: selected ? "2px solid" : "none",
                outlineColor: "primary.main",
              }}
            >
              <CardActionArea
                onClick={() => onSelect(selected ? null : course.id)}
                aria-pressed={selected}
                sx={{ height: "100%" }}
              >
                {course.cover_image_url ? (
                  <Box
                    component="img"
                    src={course.cover_image_url}
                    alt=""
                    sx={{
                      width: "100%",
                      aspectRatio: "16 / 9",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                ) : (
                  <Box
                    sx={{
                      width: "100%",
                      aspectRatio: "16 / 9",
                      display: "grid",
                      placeItems: "center",
                      bgcolor: "primary.light",
                      color: "primary.main",
                    }}
                  >
                    <FiBookOpen size={36} />
                  </Box>
                )}
                <CardContent sx={{ py: 1.5 }}>
                  <Typography
                    variant="subtitle1"
                    component="h3"
                    sx={{
                      fontWeight: 600,
                      lineHeight: 1.3,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                    }}
                  >
                    {course.name}
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      mt: 0.5,
                      color: "text.secondary",
                    }}
                  >
                    {course.total_lessons > 0 &&
                      course.completed_lessons === course.total_lessons && (
                        <FiCheck size={14} aria-hidden />
                      )}
                    <Typography variant="body2" color="text.secondary">
                      {t("courseLessonsDone", {
                        done: course.completed_lessons,
                        total: course.total_lessons,
                      })}
                    </Typography>
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          );
        })}
      </Box>
    </Box>
  );
}
