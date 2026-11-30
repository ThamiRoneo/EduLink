/**
 * Thumbnails live in a private bucket. The API route authorises the caller,
 * verifies the parent note is approved (or owned), and redirects to a
 * short-lived signed URL. Never expose the raw storage path to the browser.
 */
export function getNoteThumbnailUrl(
  noteId: string,
  thumbnailPath: string | null | undefined,
): string | null {
  if (!thumbnailPath) return null
  return `/api/notes/${noteId}/thumbnail`
}
