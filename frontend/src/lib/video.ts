export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 60;

// What is wrong with a chosen file before uploading it, or null if it is fine.
export function videoFileProblem(file: { type: string; size: number }, seconds: number | null): string | null {
  if (!(VIDEO_TYPES as readonly string[]).includes(file.type)) return 'Use an MP4, MOV or WebM video.';
  if (file.size > VIDEO_MAX_BYTES) return `This video is ${Math.round(file.size / 1024 / 1024)} MB. The limit is 50 MB; trim it or record at a lower quality.`;
  if (seconds !== null && seconds > VIDEO_MAX_SECONDS + 1) return `This video is ${Math.round(seconds)} seconds long. Keep it to ${VIDEO_MAX_SECONDS} seconds.`;
  return null;
}
