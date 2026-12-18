import type { Metadata } from "next";
import CoursePreviewPage from "@/app/components/marketing/course/CoursePreviewPage";

export const metadata: Metadata = {
  title: "Course | ShadowSpeak",
};

/** Public course preview page (anyone can open it; no login). */
export default async function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CoursePreviewPage courseId={id} />;
}
