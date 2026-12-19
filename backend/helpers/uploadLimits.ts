/**
 * How long one video upload may take from start to finish: the browser
 * sending up to 100 MB, then this server passing it to Cloudinary.
 * Keep in step with VIDEO_UPLOAD_TIMEOUT_MS in frontend/src/app/helpers/axiosFetch.ts.
 */
export const VIDEO_UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;
