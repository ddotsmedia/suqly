// Photos per ad. Kept in its own file so services and controller decorators can import it
// without a circular import. The sell form mirrors it in frontend/src/lib/sell-validation.ts.
export const LISTING_IMAGES_MAX = 5;

// Largest photo file accepted from a phone or camera. Every photo is resized on the server to a
// 1600px WebP under 1 MB (plus a thumbnail) before it is stored, so the original is never kept.
// nginx client_max_body_size must allow at least this much.
export const PHOTO_UPLOAD_MAX_BYTES = 25 * 1024 * 1024;
