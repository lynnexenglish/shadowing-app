import {
  RecorderState,
  RecorderAction,
} from "./components/media/recorderPanelTypes";

export interface AlertContextType {
  openAlertDialog: (title: string, message: string) => void;
  closeAlertDialog: () => void;
  isAlertDialogOpen: boolean;
  alertDialogTitle: string;
  alertDialogMessage: string;
}

export type SnackbarSeverity = "success" | "error" | "warning" | "info";

export interface SnackbarContextType {
  showSnackbar: (message: string, severity?: SnackbarSeverity) => void;
  hideSnackbar: () => void;
}

export interface AuthContextType {
  token: string | null | undefined;
  updateToken: (newToken: string | null) => void;
}

export type LessonStatus = "new" | "in_progress" | "submitted" | "completed";

export interface Lesson {
  title: string;
  image: string;
  script_text: string | null;
  script_type: "image" | "text";
  video_id: string;
  video_type: "youtube" | "cloudinary";
  cloudinary_public_id: string | null;
  cloudinary_url: string | null;
  id: string;
  status: LessonStatus;
  audio_file: string;
  assigned_at: string | null;
  completed: boolean;
  completed_at: string | null;
  lesson_start_time: string | null;
  lesson_end_time: string | null;
  audio_url: string | null;
  category: string | null;
  created_at: string;
  updated_at: string;
  feedback: string | null;
  /** Course the lesson was assigned from (student lesson list only) */
  list_id?: string | null;
  /** Place of the lesson in that course (student lesson list only) */
  course_position?: number | null;
}

export interface AudioSegment {
  id: string;
  lesson_id: string;
  label: string;
  start_time: number;
  end_time: number;
  position: number;
  created_at: string;
}

export const LESSON_CATEGORIES = [
  "Grammar",
  "Vocabulary",
  "Pronunciation",
  "Reading",
  "Conversation",
  "Homework",
  "Other",
] as const;

export type LessonCategory = (typeof LESSON_CATEGORIES)[number];

export interface User {
  name: string;
  email: string;
  lessons: Lesson[];
}

export interface Student {
  id: string;
  role: string;
  username: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string | null;
}

export interface SignInResponse {
  data: {
    token: string;
  };
}

export interface Assignment {
  id: string;
  student_id: string;
  lesson_id: string;
  completed: boolean;
  status: string;
  assigned_by: string | null;
  assigned_at: string;
  completed_at: string | null;
  updated_at: string;
  audio_file: string | null;
}

export type AssignmentResponse = ApiResponse<Assignment>;
export type LessonResponse = ApiResponse<Lesson>;
export type LessonsResponse = ApiResponse<Lesson[]>;
export type UserResponse = ApiResponse<User>;
export type AuthResponse = { token: string; user: User };
export type ImageResponse = {
  imageName: string;
  imageUrl: string;
};
export type AudioUploadResponse = { audioUrl: string };

export type VideoUploadResponse = {
  publicId: string;
  url: string;
  duration: number;
  format: string;
  audioUrl?: string | null;
};

export interface RecorderPanelContextType {
  recorderState: RecorderState;
  dispatch: React.Dispatch<RecorderAction>;
  startRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => void;
  handleSubmit: () => Promise<void>;
  handleDeleteSubmission: () => Promise<void>;
  isAudioMutating: boolean;
  isLessonMutating: boolean;
  isDeleting: boolean;
  isPracticeRecording: boolean;
  setIsPracticeRecording: (value: boolean) => void;
  recordingCountdown: number | null;
}

export type CourseContentType = "one_on_one" | "self_paced";
export type CoursePackageType = "course" | "module";
export type CourseVisibility = "published" | "private";

/** Price and discount fields shared by teacher and public course data. */
export interface CoursePricing {
  price_usd: number | null;
  price_krw: number | null;
  discount_price_usd: number | null;
  discount_price_krw: number | null;
  discount_starts_at: string | null;
  discount_ends_at: string | null;
}

/** A course (several lessons) or a module (one lesson). Stored as a "list". */
export interface List extends CoursePricing {
  id: string;
  name: string;
  description: string | null;
  content_type: CourseContentType;
  package_type: CoursePackageType;
  visibility: CourseVisibility;
  cover_image_url: string | null;
  lesson_count: number;
  preview_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CourseLesson extends Lesson {
  position: number;
  is_free_preview: boolean;
}

export interface ListWithLessons extends Omit<List, "lesson_count"> {
  lessons: CourseLesson[];
}

/** Settings the teacher sends when creating or editing a course. */
export interface CourseSettingsPayload {
  name: string;
  description: string;
  content_type: CourseContentType;
  package_type: CoursePackageType;
  visibility: CourseVisibility;
  cover_image_url: string | null;
  price_usd: number | null;
  price_krw: number | null;
  discount_price_usd: number | null;
  discount_price_krw: number | null;
  discount_starts_at: string | null;
  discount_ends_at: string | null;
}

/** A published course as the public website sees it. */
export interface PublicCourse extends CoursePricing {
  id: string;
  name: string;
  description: string | null;
  content_type: CourseContentType;
  package_type: CoursePackageType;
  cover_image_url: string | null;
  lesson_count: number;
  preview_count: number;
  created_at: string;
}

/** A lesson on the public course page; only free previews carry their content. */
export interface PublicCourseLesson {
  id: string;
  title: string;
  category: string | null;
  position: number;
  is_free_preview: boolean;
  image?: string | null;
  script_text?: string | null;
  script_type?: "image" | "text";
  video_id?: string | null;
  video_type?: "youtube" | "cloudinary";
  cloudinary_public_id?: string | null;
  cloudinary_url?: string | null;
  lesson_start_time?: number | null;
  lesson_end_time?: number | null;
}

export interface PublicCourseDetail extends PublicCourse {
  lessons: PublicCourseLesson[];
}

/** A course the logged-in student was given. */
export interface StudentCourse {
  id: string;
  name: string;
  description: string | null;
  content_type: CourseContentType;
  package_type: CoursePackageType;
  cover_image_url: string | null;
  total_lessons: number;
  completed_lessons: number;
}

export interface StudentLessonSummary {
  lesson_id: string;
  lesson_title: string;
  status: "new" | "submitted" | "completed";
}

export interface StudentProgressWithLessons {
  id: string;
  username: string;
  totalLessons: number;
  completedLessons: number;
  lessons: StudentLessonSummary[];
}

export interface FeedbackReply {
  id: string;
  assignment_id: string;
  user_id: string;
  content: string;
  created_at: string;
  username: string;
  role: "student" | "teacher";
}

export interface PronunciationPhoneme {
  phoneme: string;
  accuracyScore?: number;
}

export interface PronunciationWord {
  word: string;
  accuracyScore?: number;
  errorType?: string;
  phonemes?: PronunciationPhoneme[];
}

export interface PronunciationStats {
  text: string;
  referenceText: string;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  pronunciationScore: number;
  words: PronunciationWord[];
}

export interface AiFeedbackDraftResponse {
  draft: string;
  stats: PronunciationStats;
}
