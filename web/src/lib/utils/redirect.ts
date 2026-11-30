/**
 * Accept only same-origin relative paths for post-auth redirects.
 * Anything else falls back to the browse home, preventing open redirects.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value) return "/"
  if (!value.startsWith("/")) return "/"
  if (value.startsWith("//") || value.startsWith("/\\")) return "/"
  if (/[\u0000-\u001f\u007f]/.test(value)) return "/"

  try {
    const base = "https://edulink.local"
    const url = new URL(value, base)
    if (url.origin !== base) return "/"
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return "/"
  }
}
