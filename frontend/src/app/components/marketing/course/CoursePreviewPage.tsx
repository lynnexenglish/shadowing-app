"use client";

import * as React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  FiArrowLeft,
  FiChevronDown,
  FiChevronUp,
  FiLock,
  FiPlayCircle,
} from "react-icons/fi";

import type { PublicCourseDetail, PublicCourseLesson } from "@/app/Types";
import { usePublicCourse } from "@/app/hooks/usePublicCourses";
import { EmailEnquiryButton } from "../landing/EmailContactActions";
import LandingLanguageSwitcher from "../landing/LandingLanguageSwitcher";
import LandingLocaleProvider, {
  useLandingLocaleSwitch,
} from "../landing/LandingLocaleProvider";
import { PaypalBuyNowButton } from "../landing/PaypalBuyNowButton";
import { GhostButton, MeshBlob, Shell } from "../landing/primitives";
import { useCourseTypeLabel } from "../landing/PublishedCourseCard";
import {
  canBuyWithPaypal,
  paypalItemFor,
  PublicCoursePrice,
  useLiveCoursePrice,
} from "../landing/PublicCoursePrice";
import { smartEmailLinkProps } from "../landing/links";
import {
  accentStyles,
  BRAND,
  displayFont,
  glassLight,
  GOLD,
  INK,
  SURFACE,
  TEXT,
} from "../landing/tokens";
import PreviewLessonPlayer from "./PreviewLessonPlayer";

const TONE = "blue" as const;

function PreviewHeader() {
  const t = useTranslations("landing");
  const { locale } = useLandingLocaleSwitch();

  return (
    <Box
      component="header"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        bgcolor: "rgba(255,255,255,0.82)",
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid rgba(10,37,64,0.08)",
      }}
    >
      <Shell
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          minHeight: { xs: 56, md: 72 },
        }}
      >
        <Box
          component="a"
          href={`/${locale}`}
          aria-label={t("brand")}
          sx={{
            position: "relative",
            height: { xs: 40, md: 56 },
            width: { xs: 132, md: 200 },
            display: "block",
            flexShrink: 0,
          }}
        >
          <Image
            src="/logo.png"
            alt={t("brand")}
            fill
            sizes="200px"
            style={{ objectFit: "contain", objectPosition: "left center" }}
            priority
          />
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <GhostButton
            href={`/${locale}#online-classes`}
            size="sm"
            startIcon={<FiArrowLeft size={14} />}
          >
            {t("coursePreview.backToCourses")}
          </GhostButton>
          <LandingLanguageSwitcher />
        </Stack>
      </Shell>
    </Box>
  );
}

function MessageState({ title, text }: { title: string; text: string }) {
  const t = useTranslations("landing.coursePreview");
  const { locale } = useLandingLocaleSwitch();
  return (
    <Shell sx={{ py: { xs: 10, md: 16 }, textAlign: "center" }}>
      <Typography
        component="h1"
        sx={{
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: { xs: "1.5rem", md: "2rem" },
          color: INK[800],
        }}
      >
        {title}
      </Typography>
      <Typography sx={{ mt: 1.5, color: TEXT.secondary }}>{text}</Typography>
      <Box sx={{ mt: 3, display: "flex", justifyContent: "center" }}>
        <GhostButton
          href={`/${locale}#online-classes`}
          startIcon={<FiArrowLeft size={15} />}
        >
          {t("backToCourses")}
        </GhostButton>
      </Box>
    </Shell>
  );
}

function LoadingState() {
  return (
    <Shell sx={{ py: { xs: 4, md: 8 } }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(0, 1.4fr) minmax(0, 1fr)",
          },
          gap: { xs: 3, md: 5 },
        }}
      >
        <Stack spacing={2}>
          <Skeleton
            variant="rounded"
            sx={{ aspectRatio: "16 / 9", height: "auto", borderRadius: 4 }}
          />
          <Skeleton variant="text" sx={{ fontSize: "2.5rem", width: "70%" }} />
          <Skeleton variant="text" sx={{ width: "90%" }} />
          <Skeleton variant="text" sx={{ width: "80%" }} />
        </Stack>
        <Skeleton variant="rounded" sx={{ height: 320, borderRadius: 4 }} />
      </Box>
    </Shell>
  );
}

function LessonRow({
  lesson,
  index,
  open,
  onToggle,
}: {
  lesson: PublicCourseLesson;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("landing.coursePreview");
  const a = accentStyles[TONE];
  const isPreview = lesson.is_free_preview;
  const panelId = `lesson-preview-${lesson.id}`;

  return (
    <Box
      component="li"
      sx={{
        borderRadius: 3,
        ...glassLight,
        overflow: "hidden",
        borderLeft: isPreview
          ? `3px solid ${a.color}`
          : "3px solid transparent",
      }}
    >
      <Box
        component={isPreview ? "button" : "div"}
        type={isPreview ? "button" : undefined}
        onClick={isPreview ? onToggle : undefined}
        aria-expanded={isPreview ? open : undefined}
        aria-controls={isPreview ? panelId : undefined}
        sx={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 1.75,
          px: { xs: 2, md: 2.5 },
          py: 1.75,
          border: 0,
          bgcolor: "transparent",
          textAlign: "left",
          font: "inherit",
          color: "inherit",
          cursor: isPreview ? "pointer" : "default",
          "&:hover": isPreview
            ? { bgcolor: "rgba(43,127,255,0.05)" }
            : undefined,
        }}
      >
        <Box
          aria-hidden
          sx={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            bgcolor: isPreview ? a.color : "rgba(10,37,64,0.06)",
            color: isPreview ? "#fff" : TEXT.muted,
            fontSize: "0.78rem",
            fontWeight: 800,
          }}
        >
          {index + 1}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: "0.95rem",
              color: INK[800],
              lineHeight: 1.35,
            }}
          >
            {lesson.title}
          </Typography>
          {lesson.category && (
            <Typography
              sx={{ fontSize: "0.76rem", color: TEXT.muted, mt: 0.25 }}
            >
              {lesson.category}
            </Typography>
          )}
        </Box>
        {isPreview ? (
          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ color: a.color, flexShrink: 0 }}
          >
            <FiPlayCircle size={16} aria-hidden />
            <Typography
              sx={{
                fontSize: "0.78rem",
                fontWeight: 700,
                display: { xs: "none", sm: "block" },
              }}
            >
              {open ? t("hidePreview") : t("watchPreview")}
            </Typography>
            {open ? (
              <FiChevronUp size={16} aria-hidden />
            ) : (
              <FiChevronDown size={16} aria-hidden />
            )}
          </Stack>
        ) : (
          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ color: TEXT.muted, flexShrink: 0 }}
          >
            <FiLock size={14} aria-hidden />
            <Typography
              sx={{
                fontSize: "0.76rem",
                fontWeight: 600,
                display: { xs: "none", sm: "block" },
              }}
            >
              {t("lockedLesson")}
            </Typography>
          </Stack>
        )}
      </Box>
      {isPreview && open && (
        <Box id={panelId} sx={{ px: { xs: 2, md: 2.5 }, pb: 2.5 }}>
          <PreviewLessonPlayer lesson={lesson} />
        </Box>
      )}
    </Box>
  );
}

function CourseDetail({ course }: { course: PublicCourseDetail }) {
  const t = useTranslations("landing.coursePreview");
  const tCourses = useTranslations("landing.courses");
  const tDyn = useTranslations("landing.courses.dynamic");
  const typeLabel = useCourseTypeLabel();
  const a = accentStyles[TONE];
  const { now, price } = useLiveCoursePrice(course);
  const getItem = React.useCallback(() => paypalItemFor(course), [course]);
  const [openLessonId, setOpenLessonId] = React.useState<string | null>(null);

  React.useEffect(() => {
    document.title = `${course.name} | ShadowSpeak`;
  }, [course.name]);

  return (
    <Box sx={{ position: "relative", overflow: "hidden" }}>
      <MeshBlob
        top="-6%"
        right="-10%"
        size={{ xs: 260, md: 480 }}
        color={`${BRAND.violet}1A`}
      />
      <MeshBlob
        bottom="10%"
        left="-12%"
        size={{ xs: 240, md: 420 }}
        color={`${GOLD.main}14`}
        delay={3}
      />

      <Shell sx={{ py: { xs: 4, md: 8 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 1.4fr) minmax(0, 1fr)",
            },
            gap: { xs: 3, md: 5 },
            alignItems: "start",
          }}
        >
          {/* Course details */}
          <Box sx={{ minWidth: 0 }}>
            {course.cover_image_url && (
              <Box
                component="img"
                src={course.cover_image_url}
                alt=""
                sx={{
                  width: "100%",
                  aspectRatio: "16 / 9",
                  objectFit: "cover",
                  borderRadius: 4,
                  display: "block",
                  mb: 3,
                  boxShadow: "0 18px 40px -24px rgba(10,37,64,0.45)",
                }}
              />
            )}
            <Box
              component="span"
              sx={{
                display: "inline-block",
                px: 1.2,
                py: 0.45,
                borderRadius: 999,
                bgcolor: GOLD.main,
                color: INK[900],
                fontSize: "0.62rem",
                fontWeight: 800,
                letterSpacing: 0.6,
                textTransform: "uppercase",
              }}
            >
              {typeLabel(course)}
            </Box>
            <Typography
              component="h1"
              sx={{
                mt: 1.5,
                fontFamily: displayFont,
                fontWeight: 800,
                fontSize: { xs: "1.8rem", md: "2.6rem" },
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                color: INK[800],
              }}
            >
              {course.name}
            </Typography>
            <Typography
              sx={{
                mt: 1.25,
                fontSize: "0.85rem",
                fontWeight: 600,
                color: TEXT.muted,
              }}
            >
              {tDyn("lessonCount", { count: course.lesson_count })}
              {course.preview_count > 0 &&
                ` · ${tDyn("freePreviewCount", { count: course.preview_count })}`}
            </Typography>
            {course.description && (
              <Typography
                sx={{
                  mt: 2.5,
                  fontSize: { xs: "0.95rem", md: "1.02rem" },
                  lineHeight: 1.8,
                  color: TEXT.secondary,
                  whiteSpace: "pre-line",
                }}
              >
                {course.description}
              </Typography>
            )}
          </Box>

          {/* Price and buy */}
          <Box
            sx={{
              position: { md: "sticky" },
              top: { md: 96 },
              borderRadius: 4,
              p: { xs: 2.75, md: 3.25 },
              ...glassLight,
              borderTop: `3px solid ${a.color}`,
            }}
          >
            <Typography
              sx={{
                fontSize: "0.66rem",
                fontWeight: 700,
                letterSpacing: 1.4,
                textTransform: "uppercase",
                color: TEXT.muted,
                mb: 1.5,
              }}
            >
              {t("priceTitle")}
            </Typography>
            <PublicCoursePrice price={price} now={now} tone={TONE} />
            <Stack spacing={1.5} sx={{ mt: 2.5 }}>
              {canBuyWithPaypal(price) ? (
                <PaypalBuyNowButton
                  getItem={getItem}
                  label={tCourses("paypalCta")}
                />
              ) : (
                <EmailEnquiryButton
                  subject={`Course enquiry: ${course.name}`}
                  signUpLabel={tCourses("signUpCta")}
                  featured
                />
              )}
              <Typography
                sx={{
                  fontSize: "0.8rem",
                  lineHeight: 1.55,
                  color: TEXT.muted,
                  textAlign: "center",
                }}
              >
                {tCourses("bankTransferNote")}{" "}
                <Box
                  component="a"
                  {...smartEmailLinkProps(`Bank transfer: ${course.name}`)}
                  sx={{
                    color: a.color,
                    fontWeight: 700,
                    textDecoration: "underline",
                    textUnderlineOffset: "2px",
                  }}
                >
                  {tCourses("bankTransferCta")}
                </Box>
              </Typography>
            </Stack>
          </Box>
        </Box>

        {/* Lessons */}
        <Box
          component="section"
          sx={{ mt: { xs: 5, md: 8 } }}
          aria-labelledby="course-lessons-title"
        >
          <Typography
            id="course-lessons-title"
            component="h2"
            sx={{
              fontFamily: displayFont,
              fontWeight: 700,
              fontSize: { xs: "1.3rem", md: "1.6rem" },
              color: INK[800],
            }}
          >
            {t("lessonsTitle")}
          </Typography>
          {course.preview_count > 0 && (
            <Typography
              sx={{ mt: 0.75, color: TEXT.secondary, fontSize: "0.9rem" }}
            >
              {t("lessonsSubtitle")}
            </Typography>
          )}

          {course.lessons.length === 0 ? (
            <Typography sx={{ mt: 2, color: TEXT.muted }}>
              {t("noLessons")}
            </Typography>
          ) : (
            <Stack
              component="ol"
              spacing={1.25}
              sx={{ listStyle: "none", m: 0, p: 0, mt: 2.5 }}
            >
              {course.lessons.map((lesson, index) => (
                <LessonRow
                  key={lesson.id}
                  lesson={lesson}
                  index={index}
                  open={openLessonId === lesson.id}
                  onToggle={() =>
                    setOpenLessonId((current) =>
                      current === lesson.id ? null : lesson.id
                    )
                  }
                />
              ))}
            </Stack>
          )}
        </Box>
      </Shell>
    </Box>
  );
}

function CoursePreviewBody({ courseId }: { courseId: string }) {
  const t = useTranslations("landing.coursePreview");
  const state = usePublicCourse(courseId);

  if (state.status === "loading") return <LoadingState />;
  if (state.status === "notFound") {
    return <MessageState title={t("notFoundTitle")} text={t("notFoundText")} />;
  }
  if (state.status === "error") {
    return <MessageState title={t("errorTitle")} text={t("errorText")} />;
  }
  return <CourseDetail course={state.data} />;
}

/** Public preview page for a published course: /[locale]/courses/[id]. */
export default function CoursePreviewPage({ courseId }: { courseId: string }) {
  return (
    <div
      className="landing-page"
      style={{
        backgroundColor: SURFACE.base,
        color: INK[800],
        overflowX: "clip",
        width: "100%",
        maxWidth: "100%",
        minHeight: "100vh",
      }}
    >
      <LandingLocaleProvider>
        <PreviewHeader />
        <main>
          <CoursePreviewBody courseId={courseId} />
        </main>
      </LandingLocaleProvider>
    </div>
  );
}
