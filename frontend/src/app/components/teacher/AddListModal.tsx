"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { FiImage, FiTrash2, FiUpload } from "react-icons/fi";
import { mutate } from "swr";
import api from "../../helpers/axiosFetch";
import { API_PATHS } from "../../constants/apiKeys";
import { ApiResponse, ImageResponse, List } from "@/app/Types";
import {
  buildCoursePayload,
  checkCoverImage,
  courseToForm,
  CourseFormFields,
  emptyCourseForm,
  hasDiscount,
} from "@/app/helpers/courseForm";

interface AddListModalProps {
  isOpen: boolean;
  onClose: () => void;
  list?: List | null;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Typography
      variant="subtitle2"
      sx={{
        fontWeight: 700,
        color: "text.primary",
        textTransform: "uppercase",
        letterSpacing: 0.6,
        fontSize: "0.75rem",
      }}
    >
      {children}
    </Typography>
  );
}

/** Create or edit a course (or single-lesson module): type, visibility, cover and prices. */
export default function AddListModal({
  isOpen,
  onClose,
  list,
}: AddListModalProps) {
  const t = useTranslations("teacher");
  const tForm = useTranslations("teacher.courseForm");
  const tCommon = useTranslations("common");
  const isEditing = !!list;

  const [fields, setFields] = useState<CourseFormFields>(emptyCourseForm);
  const [discountOn, setDiscountOn] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load the course (or a blank form) each time the dialog opens. Keyed on the
  // id, not the object, so a background refresh never wipes what is typed.
  useEffect(() => {
    if (!isOpen) return;
    const initial = list ? courseToForm(list) : emptyCourseForm();
    setFields(initial);
    setDiscountOn(hasDiscount(initial));
    setCoverFile(null);
    setCoverPreview(null);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, list?.id]);

  // Free the local preview image when it changes or the dialog closes
  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const setField = <K extends keyof CourseFormFields>(
    key: K,
    value: CourseFormFields[K]
  ) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = checkCoverImage(file);
    if (problem) {
      setError(tForm(`errors.${problem}`));
      return;
    }
    setError(null);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleCoverRemove = () => {
    setCoverFile(null);
    setCoverPreview(null);
    setField("cover_image_url", "");
  };

  const uploadCover = async (file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("imageName", `course-cover-${Date.now()}`);
    const response = await api.post<ApiResponse<ImageResponse>>(
      API_PATHS.UPLOAD_IMAGE,
      formData
    );
    return response.data.data.imageUrl;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const result = buildCoursePayload(fields, discountOn);
    if (!result.ok) {
      setError(tForm(`errors.${result.error}`));
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const payload = { ...result.payload };
      if (coverFile) {
        payload.cover_image_url = await uploadCover(coverFile);
      }

      if (isEditing && list) {
        await api.patch(API_PATHS.LIST(list.id), payload);
        mutate(API_PATHS.LIST(list.id));
      } else {
        await api.post(API_PATHS.CREATE_LIST, payload);
      }
      mutate(API_PATHS.ALL_LISTS);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : tForm("errors.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  const coverSrc = coverPreview ?? (fields.cover_image_url || null);
  const isPublished = fields.visibility === "published";

  return (
    <Dialog
      open={isOpen}
      onClose={isSaving ? undefined : onClose}
      aria-labelledby="course-form-dialog-title"
      maxWidth="sm"
      fullWidth
      disableScrollLock
      slotProps={{ paper: { sx: { borderRadius: 3 } } }}
    >
      <DialogTitle
        id="course-form-dialog-title"
        sx={{ fontWeight: 600, fontSize: "1.25rem", pb: 1 }}
      >
        {isEditing ? t("editList") : t("createList")}
      </DialogTitle>

      <DialogContent dividers>
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.5}>
            {/* Basics */}
            <TextField
              label={t("listName")}
              value={fields.name}
              onChange={(e) => setField("name", e.target.value)}
              placeholder={t("enterListName")}
              fullWidth
              required
              autoFocus
            />
            <TextField
              label={t("listDescription")}
              value={fields.description}
              onChange={(e) => setField("description", e.target.value)}
              placeholder={t("enterListDescription")}
              fullWidth
              multiline
              minRows={3}
            />

            {/* Cover image */}
            <Stack spacing={1}>
              <SectionTitle>{tForm("coverTitle")}</SectionTitle>
              <Box
                sx={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: "16 / 9",
                  borderRadius: 2,
                  overflow: "hidden",
                  bgcolor: "grey.100",
                  border: "1px dashed",
                  borderColor: "grey.300",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {coverSrc ? (
                  <Box
                    component="img"
                    src={coverSrc}
                    alt={tForm("coverAlt")}
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                ) : (
                  <Stack
                    alignItems="center"
                    spacing={0.5}
                    color="text.secondary"
                  >
                    <FiImage size={28} />
                    <Typography variant="body2">{tForm("noCover")}</Typography>
                  </Stack>
                )}
              </Box>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<FiUpload size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                  sx={{ textTransform: "none" }}
                >
                  {coverSrc ? tForm("changeCover") : tForm("uploadCover")}
                </Button>
                {coverSrc && (
                  <Button
                    variant="text"
                    size="small"
                    color="error"
                    startIcon={<FiTrash2 size={14} />}
                    onClick={handleCoverRemove}
                    sx={{ textTransform: "none" }}
                  >
                    {tForm("removeCover")}
                  </Button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={handleCoverSelect}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {tForm("coverHint")}
              </Typography>
            </Stack>

            <Divider />

            {/* Type */}
            <Stack spacing={1}>
              <SectionTitle>{tForm("packageTitle")}</SectionTitle>
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                value={fields.package_type}
                onChange={(_, value) =>
                  value && setField("package_type", value)
                }
                fullWidth
              >
                <ToggleButton value="course" sx={{ textTransform: "none" }}>
                  {tForm("packageCourse")}
                </ToggleButton>
                <ToggleButton value="module" sx={{ textTransform: "none" }}>
                  {tForm("packageModule")}
                </ToggleButton>
              </ToggleButtonGroup>
              <Typography variant="caption" color="text.secondary">
                {fields.package_type === "module"
                  ? tForm("packageModuleHint")
                  : tForm("packageCourseHint")}
              </Typography>
            </Stack>

            <Stack spacing={1}>
              <SectionTitle>{tForm("contentTypeTitle")}</SectionTitle>
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                value={fields.content_type}
                onChange={(_, value) =>
                  value && setField("content_type", value)
                }
                fullWidth
              >
                <ToggleButton value="one_on_one" sx={{ textTransform: "none" }}>
                  {tForm("contentOneOnOne")}
                </ToggleButton>
                <ToggleButton value="self_paced" sx={{ textTransform: "none" }}>
                  {tForm("contentSelfPaced")}
                </ToggleButton>
              </ToggleButtonGroup>
              <Typography variant="caption" color="text.secondary">
                {fields.content_type === "self_paced"
                  ? tForm("contentSelfPacedHint")
                  : tForm("contentOneOnOneHint")}
              </Typography>
            </Stack>

            <Stack spacing={0.5}>
              <SectionTitle>{tForm("visibilityTitle")}</SectionTitle>
              <FormControlLabel
                control={
                  <Switch
                    checked={isPublished}
                    onChange={(e) =>
                      setField(
                        "visibility",
                        e.target.checked ? "published" : "private"
                      )
                    }
                  />
                }
                label={
                  isPublished
                    ? tForm("visibilityPublished")
                    : tForm("visibilityPrivate")
                }
              />
              <Typography variant="caption" color="text.secondary">
                {isPublished
                  ? tForm("visibilityPublishedHint")
                  : tForm("visibilityPrivateHint")}
              </Typography>
            </Stack>

            <Divider />

            {/* Pricing */}
            <Stack spacing={1.5}>
              <SectionTitle>{tForm("pricingTitle")}</SectionTitle>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField
                  label={tForm("priceUsd")}
                  type="number"
                  value={fields.price_usd}
                  onChange={(e) => setField("price_usd", e.target.value)}
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">$</InputAdornment>
                      ),
                    },
                    htmlInput: { min: 0, step: "0.01" },
                  }}
                />
                <TextField
                  label={tForm("priceKrw")}
                  type="number"
                  value={fields.price_krw}
                  onChange={(e) => setField("price_krw", e.target.value)}
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">₩</InputAdornment>
                      ),
                    },
                    htmlInput: { min: 0, step: "1" },
                  }}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {tForm("pricingHint")}
              </Typography>

              <FormControlLabel
                control={
                  <Switch
                    checked={discountOn}
                    onChange={(e) => {
                      setDiscountOn(e.target.checked);
                      setError(null);
                    }}
                  />
                }
                label={tForm("discountToggle")}
              />

              {discountOn && (
                <Stack spacing={1.5}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <TextField
                      label={tForm("discountPriceUsd")}
                      type="number"
                      value={fields.discount_price_usd}
                      onChange={(e) =>
                        setField("discount_price_usd", e.target.value)
                      }
                      fullWidth
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">$</InputAdornment>
                          ),
                        },
                        htmlInput: { min: 0, step: "0.01" },
                      }}
                    />
                    <TextField
                      label={tForm("discountPriceKrw")}
                      type="number"
                      value={fields.discount_price_krw}
                      onChange={(e) =>
                        setField("discount_price_krw", e.target.value)
                      }
                      fullWidth
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">₩</InputAdornment>
                          ),
                        },
                        htmlInput: { min: 0, step: "1" },
                      }}
                    />
                  </Stack>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <TextField
                      label={tForm("discountStarts")}
                      type="datetime-local"
                      value={fields.discount_starts_at}
                      onChange={(e) =>
                        setField("discount_starts_at", e.target.value)
                      }
                      fullWidth
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <TextField
                      label={tForm("discountEnds")}
                      type="datetime-local"
                      value={fields.discount_ends_at}
                      onChange={(e) =>
                        setField("discount_ends_at", e.target.value)
                      }
                      fullWidth
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {tForm("discountHint")}
                  </Typography>
                </Stack>
              )}
            </Stack>

            {error && (
              <Alert severity="error" role="alert">
                {error}
              </Alert>
            )}
          </Stack>
          {/* Lets Enter submit the form */}
          <button type="submit" hidden aria-hidden tabIndex={-1} />
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          variant="outlined"
          onClick={onClose}
          disabled={isSaving}
          sx={{ textTransform: "none" }}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          variant="contained"
          onClick={() => handleSubmit()}
          disabled={isSaving || !fields.name.trim()}
          sx={{ textTransform: "none" }}
        >
          {isSaving
            ? tCommon("saving")
            : isEditing
              ? tCommon("save")
              : tCommon("add")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
