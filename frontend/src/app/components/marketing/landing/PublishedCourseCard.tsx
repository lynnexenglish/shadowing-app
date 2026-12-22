"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { FiArrowRight, FiBookOpen } from "react-icons/fi";

import type { PublicCourse } from "@/app/Types";
import { EmailEnquiryButton } from "./EmailContactActions";
import { useLandingLocaleSwitch } from "./LandingLocaleProvider";
import { PaypalBuyNowButton } from "./PaypalBuyNowButton";
import { AccentIcon, GhostButton } from "./primitives";
import {
  canBuyWithPaypal,
  paypalItemFor,
  PublicCoursePrice,
  useLiveCoursePrice,
} from "./PublicCoursePrice";
import { smartEmailLinkProps } from "./links";
import {
  accentStyles,
  displayFont,
  fadeUp,
  glassLight,
  GOLD,
  hoverLiftSx,
  INK,
  revealOnce,
  TEXT,
  type AccentTone,
} from "./tokens";

const MotionBox = motion.create(Box);

/** Course type label, e.g. "Self-paced" or "1:1 class". */
export function useCourseTypeLabel() {
  const t = useTranslations("landing.courses.dynamic");
  return (course: Pick<PublicCourse, "content_type" | "package_type">) =>
    course.package_type === "module"
      ? t("typeModule")
      : course.content_type === "self_paced"
        ? t("typeSelfPaced")
        : t("typeOneOnOne");
}

/** A course the teacher published from the Teacher Panel. */
export function PublishedCourseCard({
  course,
  tone,
  reduce,
}: {
  course: PublicCourse;
  tone: AccentTone;
  reduce: boolean;
}) {
  const t = useTranslations("landing.courses");
  const tDyn = useTranslations("landing.courses.dynamic");
  const { locale } = useLandingLocaleSwitch();
  const typeLabel = useCourseTypeLabel();
  const a = accentStyles[tone];
  const { now, price } = useLiveCoursePrice(course);
  const getItem = React.useCallback(() => paypalItemFor(course), [course]);
  const coursePath = `/${locale}/courses/${course.id}`;

  return (
    <MotionBox
      className="lift-group"
      variants={fadeUp}
      // Published cards arrive after the API answers, which can be after the
      // section has already played its one-time reveal. A card added then
      // never gets "visible" from the section and stays invisible, so each
      // card runs its own reveal instead.
      initial="hidden"
      whileInView="visible"
      viewport={revealOnce}
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
        borderRadius: 4,
        ...glassLight,
        borderTop: `3px solid ${a.color}`,
        ...hoverLiftSx,
      }}
    >
      {course.cover_image_url ? (
        <Box
          component="img"
          src={course.cover_image_url}
          alt=""
          loading="lazy"
          sx={{
            width: "100%",
            aspectRatio: "16 / 9",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        <Box sx={{ px: { xs: 2.75, md: 3 }, pt: { xs: 2.75, md: 3 } }}>
          <AccentIcon icon={<FiBookOpen size={24} />} tone={tone} size={44} />
        </Box>
      )}

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          minWidth: 0,
          p: { xs: 2.75, md: 3 },
          pt: { xs: 2.25, md: 2.5 },
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          alignItems="flex-start"
          flexWrap="wrap"
          useFlexGap
          sx={{ mb: 1, rowGap: 0.75 }}
        >
          <Typography
            component="h3"
            sx={{
              fontFamily: displayFont,
              fontWeight: 700,
              fontSize: { xs: "1.1rem", md: "1.2rem" },
              color: INK[800],
              lineHeight: 1.25,
              flex: "1 1 auto",
              minWidth: 0,
            }}
          >
            {course.name}
          </Typography>
          <Box
            sx={{
              px: 1.2,
              py: 0.45,
              borderRadius: 999,
              bgcolor: GOLD.main,
              color: INK[900],
              fontSize: "0.58rem",
              fontWeight: 800,
              letterSpacing: 0.6,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              flexShrink: 0,
              mt: 0.15,
            }}
          >
            {typeLabel(course)}
          </Box>
        </Stack>

        {course.description && (
          <Typography
            sx={{
              fontSize: "0.86rem",
              color: TEXT.secondary,
              lineHeight: 1.65,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              mb: 1.5,
              whiteSpace: "pre-line",
            }}
          >
            {course.description}
          </Typography>
        )}

        <Typography
          sx={{
            fontSize: "0.78rem",
            fontWeight: 600,
            color: TEXT.muted,
            mb: 2,
          }}
        >
          {tDyn("lessonCount", { count: course.lesson_count })}
          {course.preview_count > 0 &&
            ` · ${tDyn("freePreviewCount", { count: course.preview_count })}`}
        </Typography>

        <Box sx={{ mb: 2 }}>
          <PublicCoursePrice price={price} now={now} tone={tone} />
        </Box>

        <Stack spacing={1.25} sx={{ mt: "auto", pt: 1 }}>
          {canBuyWithPaypal(price) ? (
            <PaypalBuyNowButton getItem={getItem} label={t("paypalCta")} />
          ) : (
            <EmailEnquiryButton
              subject={`Course enquiry: ${course.name}`}
              signUpLabel={t("signUpCta")}
            />
          )}
          <GhostButton
            href={coursePath}
            fullWidth
            endIcon={<FiArrowRight size={15} />}
            sx={{ width: "100%" }}
          >
            {tDyn("viewCourse")}
          </GhostButton>
          <Typography
            sx={{
              fontSize: "0.78rem",
              lineHeight: 1.55,
              color: TEXT.muted,
              textAlign: "center",
            }}
          >
            {t("bankTransferNote")}{" "}
            <Box
              component="a"
              {...smartEmailLinkProps(`Bank transfer: ${course.name}`)}
              sx={{
                color: a.color,
                fontWeight: 700,
                textDecoration: "underline",
                textUnderlineOffset: "2px",
                "&:hover": { opacity: 0.85 },
              }}
            >
              {t("bankTransferCta")}
            </Box>
          </Typography>
        </Stack>
      </Box>
    </MotionBox>
  );
}
