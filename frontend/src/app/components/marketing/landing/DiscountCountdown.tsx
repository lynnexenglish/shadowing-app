"use client";

import { useTranslations } from "next-intl";
import Box from "@mui/material/Box";
import { FiClock } from "react-icons/fi";

import { getCountdownParts } from "@/app/helpers/coursePricing";
import { GOLD, INK } from "./tokens";

const pad = (n: number) => String(n).padStart(2, "0");

/** "Sale ends in 2d 03:14:05" pill. The parent passes `now` so it ticks. */
export function DiscountCountdown({
  endsAt,
  now,
}: {
  endsAt: Date;
  now: number;
}) {
  const t = useTranslations("landing.courses.dynamic");
  const { days, hours, minutes, seconds } = getCountdownParts(endsAt, now);
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  const time =
    days > 0 ? `${t("countdownDays", { count: days })} ${clock}` : clock;

  return (
    <Box
      role="timer"
      aria-live="off"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        alignSelf: "flex-start",
        px: 1.25,
        py: 0.5,
        borderRadius: 999,
        bgcolor: `${GOLD.main}26`,
        color: INK[800],
        fontSize: "0.76rem",
        fontWeight: 700,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <FiClock size={13} aria-hidden />
      {t("saleEndsIn", { time })}
    </Box>
  );
}
