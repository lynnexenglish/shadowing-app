"use client";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Lesson, StudentCourse } from "../../Types";
import { useSWRAxios } from "../../hooks/useSWRAxios";
import { API_PATHS } from "../../constants/apiKeys";
import Card from "../ui/Card";
import CardGrid from "../ui/CardGrid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import { FiBook, FiChevronDown, FiChevronUp } from "react-icons/fi";
import StudentCourses from "./StudentCourses";

/** Lessons in the order the teacher set for the course. */
const byCoursePosition = (a: Lesson, b: Lesson) =>
  (a.course_position ?? Number.MAX_SAFE_INTEGER) -
  (b.course_position ?? Number.MAX_SAFE_INTEGER);

const sectionTitleSx = { fontWeight: 600, color: "text.primary", mb: 1.5 };

export default function StudentLessons() {
  const t = useTranslations("student");
  const { data: allLessons, isLoading: lessonsLoading } = useSWRAxios<Lesson[]>(
    API_PATHS.LESSONS
  );
  // Courses are extra: if they fail to load, every lesson shows on its own.
  const { data: courses, isLoading: coursesLoading } = useSWRAxios<
    StudentCourse[]
  >(API_PATHS.STUDENT_COURSES, { shouldRetryOnError: false });
  const [showCompleted, setShowCompleted] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const lessonsRef = useRef<HTMLDivElement>(null);

  const selectCourse = (courseId: string | null) => {
    setSelectedCourseId(courseId);
    if (courseId) {
      // Bring the course's lessons into view once they have rendered.
      requestAnimationFrame(() =>
        lessonsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        })
      );
    }
  };

  if (lessonsLoading || coursesLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (allLessons?.length === 0) {
    return (
      <Box sx={{ textAlign: "center", py: 8, px: 3 }}>
        <FiBook size={48} color="#9da4ae" style={{ marginBottom: 16 }} />
        <Typography
          variant="h5"
          sx={{ fontWeight: 600, color: "text.primary", mb: 1 }}
        >
          {t("noLessons")}
        </Typography>
      </Box>
    );
  }

  const lessons = allLessons ?? [];
  const courseList = courses ?? [];
  const selectedCourse =
    courseList.find((course) => course.id === selectedCourseId) ?? null;

  // A course's lessons live inside its card: they show only when the student
  // opens that course. Lessons given one by one are listed on their own.
  const courseIds = new Set(courseList.map((course) => course.id));
  const ownLessons = lessons.filter(
    (lesson) => !lesson.list_id || !courseIds.has(lesson.list_id)
  );
  const activelessons = ownLessons.filter((l) => l.status !== "completed");
  const completedLessons = ownLessons.filter((l) => l.status === "completed");

  const lessonCard = (lesson: Lesson) => (
    <Card
      key={lesson.id}
      lesson={lesson}
      linkPath={`/student/lessons/${lesson.id}`}
    />
  );

  return (
    <Box>
      <StudentCourses
        courses={courseList}
        selectedCourseId={selectedCourse?.id ?? null}
        onSelect={selectCourse}
      />

      <Box ref={lessonsRef} sx={{ scrollMarginTop: 96 }}>
        {selectedCourse ? (
          <>
            <Typography variant="h6" component="h2" sx={sectionTitleSx}>
              {t("courseLessonsTitle", { name: selectedCourse.name })}
            </Typography>
            <CardGrid>
              {lessons
                .filter((lesson) => lesson.list_id === selectedCourse.id)
                .sort(byCoursePosition)
                .map(lessonCard)}
            </CardGrid>
          </>
        ) : courseList.length > 0 && ownLessons.length === 0 ? (
          <Typography color="text.secondary">{t("pickCourseHint")}</Typography>
        ) : (
          <>
            {courseList.length > 0 && (
              <Typography variant="h6" component="h2" sx={sectionTitleSx}>
                {t("otherLessons")}
              </Typography>
            )}

            {/* Active lessons */}
            {activelessons.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 6, px: 3 }}>
                <FiBook
                  size={40}
                  color="#9da4ae"
                  style={{ marginBottom: 12 }}
                />
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 600, color: "text.primary", mb: 0.5 }}
                >
                  {t("noActiveLessons")}
                </Typography>
              </Box>
            ) : (
              <CardGrid>{activelessons.map(lessonCard)}</CardGrid>
            )}

            {/* Completed lessons section */}
            {completedLessons.length > 0 && (
              <Box sx={{ mt: 4 }}>
                <Divider sx={{ mb: 2 }} />
                <Button
                  onClick={() => setShowCompleted((prev) => !prev)}
                  endIcon={
                    showCompleted ? (
                      <FiChevronUp size={16} />
                    ) : (
                      <FiChevronDown size={16} />
                    )
                  }
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    color: "text.secondary",
                    mb: 2,
                    pl: 0,
                  }}
                >
                  {t("completedLessons")} ({completedLessons.length})
                </Button>
                <Collapse in={showCompleted}>
                  <CardGrid>{completedLessons.map(lessonCard)}</CardGrid>
                </Collapse>
              </Box>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
