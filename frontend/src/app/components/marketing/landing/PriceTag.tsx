"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import {
  accentStyles,
  displayFont,
  GOLD,
  INK,
  TEXT,
  type AccentTone,
} from "./tokens";

/** Big price with an optional struck-through original price and sale label. */
export function PriceTag({
  price,
  originalPrice,
  saleLabel,
  note,
  tone,
}: {
  price: string;
  originalPrice?: string;
  saleLabel?: string;
  note?: string;
  tone: AccentTone;
}) {
  const a = accentStyles[tone];
  const onSale = Boolean(originalPrice && saleLabel);

  return (
    <Stack spacing={0.85}>
      {onSale && (
        <Box
          component="span"
          sx={{
            alignSelf: "flex-start",
            px: 1.15,
            py: 0.4,
            borderRadius: 999,
            bgcolor: GOLD.main,
            color: INK[900],
            fontSize: "0.68rem",
            fontWeight: 800,
            letterSpacing: 0.7,
            textTransform: "uppercase",
            boxShadow: `0 0 0 3px ${GOLD.main}33`,
          }}
        >
          {saleLabel}
        </Box>
      )}
      <Stack
        direction="row"
        spacing={1.25}
        alignItems="baseline"
        flexWrap="wrap"
      >
        {onSale && (
          <Typography
            component="span"
            sx={{
              fontFamily: displayFont,
              fontWeight: 700,
              fontSize: { xs: "1.05rem", md: "1.15rem" },
              lineHeight: 1,
              color: TEXT.muted,
              textDecoration: "line-through",
              textDecorationThickness: 2,
            }}
          >
            {originalPrice}
          </Typography>
        )}
        <Typography
          component="span"
          sx={{
            fontFamily: displayFont,
            fontWeight: 800,
            fontSize: { xs: "1.65rem", md: "1.85rem" },
            lineHeight: 1,
            letterSpacing: "-0.04em",
            color: onSale ? GOLD.main : a.color,
          }}
        >
          {price}
        </Typography>
        {note && (
          <Typography
            component="span"
            sx={{ fontSize: "0.82rem", fontWeight: 500, color: TEXT.muted }}
          >
            {note}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}
