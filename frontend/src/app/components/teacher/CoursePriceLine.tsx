"use client";
import { useLocale, useTranslations } from "next-intl";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { CoursePricing } from "../../Types";
import {
  formatKrw,
  formatUsd,
  getCurrentPrice,
} from "../../helpers/coursePricing";

function joinPrices(usd: number | null, krw: number | null) {
  return [
    usd !== null ? formatUsd(usd) : null,
    krw !== null ? formatKrw(krw) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The course price as students see it right now, for the Teacher Panel. */
export default function CoursePriceLine({
  pricing,
  align = "center",
}: {
  pricing: CoursePricing;
  align?: "center" | "left";
}) {
  const t = useTranslations("teacher.courseForm");
  const locale = useLocale();
  const price = getCurrentPrice(pricing);
  const current = joinPrices(price.usd, price.krw);

  if (!current) {
    return (
      <Typography variant="body2" color="text.secondary" textAlign={align}>
        {t("noPrice")}
      </Typography>
    );
  }

  const original = joinPrices(price.originalUsd, price.originalKrw);

  return (
    <Box sx={{ textAlign: align }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {original && (
          <Box
            component="span"
            sx={{
              textDecoration: "line-through",
              color: "text.secondary",
              fontWeight: 400,
              mr: 0.75,
            }}
          >
            {original}
          </Box>
        )}
        <Box
          component="span"
          sx={{ color: original ? "error.main" : "inherit" }}
        >
          {current}
        </Box>
      </Typography>
      {price.discountEndsAt && (
        <Typography variant="caption" color="text.secondary">
          {t("saleEnds", {
            date: price.discountEndsAt.toLocaleString(locale, {
              dateStyle: "medium",
              timeStyle: "short",
            }),
          })}
        </Typography>
      )}
    </Box>
  );
}
