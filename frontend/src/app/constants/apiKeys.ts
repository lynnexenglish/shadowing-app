// API paths (without base URL) for axios requests
export const API_PATHS = {
  // Authentication
  SIGNIN: "/signin",
  REGISTER: "/register",

  // Student Lessons
  LESSONS: "/api/lessons",
  LESSON: (id: string) => `/api/lessons/${id}`,
  DELETE_SUBMISSION: (id: string) => `/api/lessons/${id}`,

  // Teacher Dashboard
  DASHBOARD_STATS: "/api/teacher/dashboard-stats",
  PENDING_REVIEWS: "/api/teacher/pending-reviews",
  STUDENTS_WITH_LESSONS: "/api/teacher/students-with-lessons",

  // Teacher Lessons
  CREATE_LESSON: "/api/teacher/lessons",
  ALL_LESSONS: "/api/teacher/all-lessons",
  TEACHER_LESSON: (lessonId: string) => `/api/teacher/lessons/${lessonId}`,
  ASSIGN_LESSON: (lessonId: string) =>
    `/api/teacher/lessons/${lessonId}/assign`,
  UNASSIGN_LESSON: (lessonId: string, studentId: string) =>
    `/api/teacher/lessons/${lessonId}/unassign/${studentId}`,
  DELETE_LESSON: (lessonId: string) => `/api/teacher/lessons/${lessonId}`,

  // Users/Students
  USERS: "/api/users",
  USER: (id: string) => `/api/users/${id}`,
  PASSWORD_CHANGE: (userId: string) => `/api/users/${userId}/password`,
  RESET_STUDENT_PASSWORD: (studentId: string) =>
    `/api/users/teacher/students/${studentId}/reset-password`,
  EMAIL_UPDATE: (userId: string) => `/api/users/${userId}/email`,
  NATIVE_LANGUAGE_UPDATE: (userId: string) =>
    `/api/users/${userId}/native-language`,
  USER_PROFILE: (userId: string) => `/api/users/${userId}`,

  // Teacher - Student Management
  TEACHER_STUDENT: (studentId: string) => `/api/teacher/student/${studentId}`,
  TEACHER_STUDENT_LESSONS: (studentId: string) =>
    `/api/teacher/student/${studentId}/lessons`,
  TEACHER_STUDENT_LESSON: (studentId: string, lessonId: string) =>
    `/api/teacher/student/${studentId}/lesson/${lessonId}`,
  TEACHER_STUDENT_LESSON_FEEDBACK: (studentId: string, lessonId: string) =>
    `/api/teacher/student/${studentId}/lesson/${lessonId}/feedback`,
  TEACHER_STUDENT_LESSON_COMPLETE: (studentId: string, lessonId: string) =>
    `/api/teacher/student/${studentId}/lesson/${lessonId}/complete`,
  TEACHER_STUDENT_LESSON_AI_FEEDBACK: (studentId: string, lessonId: string) =>
    `/api/teacher/student/${studentId}/lesson/${lessonId}/ai-feedback`,
  TEACHER_STUDENT_PRACTICE_WORDS: (studentId: string) =>
    `/api/teacher/student/${studentId}/practice-words`,
  TEACHER_FEEDBACK_REPLIES: (studentId: string, lessonId: string) =>
    `/api/teacher/student/${studentId}/lesson/${lessonId}/feedback/replies`,

  // Student Feedback Replies
  STUDENT_FEEDBACK_REPLIES: (lessonId: string) =>
    `/api/lessons/${lessonId}/feedback/replies`,
  STUDENT_FEEDBACK_REPLY: (lessonId: string, replyId: string) =>
    `/api/lessons/${lessonId}/feedback/replies/${replyId}`,

  // Teacher Feedback Reply (single)
  TEACHER_FEEDBACK_REPLY: (
    studentId: string,
    lessonId: string,
    replyId: string
  ) =>
    `/api/teacher/student/${studentId}/lesson/${lessonId}/feedback/replies/${replyId}`,

  // Uploads
  UPLOAD_IMAGE: "/api/upload-image",
  UPLOAD_AUDIO: "/api/upload-audio",
  UPLOAD_VIDEO: "/api/upload-video",

  // Speech
  SPEECH_EVALUATE: "/api/speech/evaluate",
  SPEECH_SYNTHESIZE: "/api/speech/synthesize",

  // Practice Words
  PRACTICE_WORDS: "/api/practice-words",
  PRACTICE_WORD: (id: number) => `/api/practice-words/${id}`,
  PRACTICE_WORD_RESULTS: (wordId: number) =>
    `/api/practice-words/${wordId}/results`,

  // Lists
  ALL_LISTS: "/api/teacher/lists",
  CREATE_LIST: "/api/teacher/lists",
  LIST: (id: string) => `/api/teacher/lists/${id}`,
  LIST_LESSONS: (id: string) => `/api/teacher/lists/${id}/lessons`,
  LIST_REMOVE_LESSON: (listId: string, lessonId: string) =>
    `/api/teacher/lists/${listId}/lessons/${lessonId}`,
  LIST_LESSON: (listId: string, lessonId: string) =>
    `/api/teacher/lists/${listId}/lessons/${lessonId}`,

  // Student courses
  STUDENT_COURSES: "/api/student/courses",

  // Course assignment
  ASSIGN_COURSE: (listId: string) => `/api/teacher/lists/${listId}/assign`,

  // Student ratings & feedback
  STUDENT_RATING_FEEDBACK_ME: "/api/student-reviews/me",
  STUDENT_RATING_FEEDBACK: "/api/student-reviews",
  TEACHER_STUDENT_RATING_FEEDBACK: (studentId: string) =>
    `/api/teacher/student/${studentId}/rating-feedback`,
  TEACHER_STUDENT_RATING_FEEDBACK_DISPLAY: (studentId: string) =>
    `/api/teacher/student/${studentId}/rating-feedback/display`,

  // Public landing
  PUBLIC_RECENT_REVIEWS: "/api/public/recent-reviews",
  PUBLIC_COURSES: "/api/public/courses",
  PUBLIC_COURSE: (id: string) => `/api/public/courses/${id}`,
  PUBLIC_REFERRAL: (slug: string) => `/api/public/referrals/${slug}`,
  PUBLIC_REFERRAL_CLICK: (slug: string) =>
    `/api/public/referrals/${slug}/click`,

  // Referrals
  REFERRALS_ME: "/api/referrals/me",
  REFERRALS_MESSAGE: "/api/referrals/me/message",
  REFERRALS_ADMIN: "/api/referrals/admin",
  REFERRALS_ADMIN_STATS: "/api/referrals/admin/stats",
  REFERRALS_ADMIN_DELETED: "/api/referrals/admin/deleted",
  REFERRALS_ADMIN_DELETE: "/api/referrals/admin/delete",
  REFERRALS_ADMIN_RESTORE: "/api/referrals/admin/restore",
  REFERRALS_ADMIN_MARK_PENDING: (id: string) =>
    `/api/referrals/admin/${id}/mark-pending`,
  REFERRALS_ADMIN_APPROVE: (id: string) => `/api/referrals/admin/${id}/approve`,
  REFERRALS_ADMIN_REJECT: (id: string) => `/api/referrals/admin/${id}/reject`,

  // Audio Segments
  LESSON_SEGMENTS: (lessonId: string) => `/api/lessons/${lessonId}/segments`,
  TEACHER_LESSON_SEGMENTS: (lessonId: string) =>
    `/api/teacher/lessons/${lessonId}/segments`,
  TEACHER_LESSON_SEGMENT: (lessonId: string, segmentId: string) =>
    `/api/teacher/lessons/${lessonId}/segments/${segmentId}`,
  TEACHER_LESSON_AUTO_SEGMENT: (lessonId: string) =>
    `/api/teacher/lessons/${lessonId}/auto-segment`,
} as const;
