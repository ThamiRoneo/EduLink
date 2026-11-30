import { NextResponse } from "next/server"

const MAX_SIZE = 100 * 1024 * 1024

const ALLOWED = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const

function error(message: string) {
  return NextResponse.json({ code: "invalid_file", message }, { status: 400 })
}

/**
 * Server-side upload validation (Phase 1 / BR14): extension, MIME, size and
 * magic bytes are checked before any Storage object is written. `.doc` is
 * deliberately rejected even though legacy clients may still offer it.
 */
export async function POST(request: Request) {
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return error("Malformed upload request.")
  }

  const file = form.get("file")
  if (!(file instanceof File)) return error("No file was provided.")

  const name = file.name.toLowerCase()
  const isPdf = name.endsWith(".pdf") && file.type === ALLOWED.pdf
  const isDocx = name.endsWith(".docx") && file.type === ALLOWED.docx

  if (!isPdf && !isDocx) {
    return error("Only PDF (.pdf) and DOCX (.docx) files are accepted.")
  }
  if (file.size === 0 || file.size > MAX_SIZE) {
    return error("File must be between 1 byte and 100 MB.")
  }

  const header = new Uint8Array(await file.slice(0, 4).arrayBuffer())
  const isPdfMagic =
    header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46
  const isZipMagic =
    header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04

  if ((isPdf && !isPdfMagic) || (isDocx && !isZipMagic)) {
    return error("File contents do not match the declared format.")
  }

  return NextResponse.json({ ok: true })
}
