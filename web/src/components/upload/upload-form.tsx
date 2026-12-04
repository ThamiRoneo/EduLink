"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { createClient } from "@/lib/supabase/client"
import { generateNoteThumbnail } from "@/lib/utils/generate-note-thumbnail"
import { useRouter, useSearchParams } from "next/navigation"
import type { Note } from "@/lib/types"

async function computeFileHash(file: File): Promise<string> {
  try {
    const buffer = await file.arrayBuffer()
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
  } catch {
    return ""
  }
}

const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]
const MAX_SIZE = 100 * 1024 * 1024

const DOCUMENT_TYPES = [
  "Lecture Notes",
  "Past Paper",
  "Assignment",
  "Tutorial",
  "Lab Report",
  "Other",
] as const

const YEAR_LEVELS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgrad", "Other"] as const

const COMMON_TAGS = [
  "lecture-notes",
  "past-paper",
  "exam",
  "midterm",
  "final",
  "tutorial",
  "assignment",
  "lab-report",
  "summary",
  "revision",
  "solutions",
  "formula-sheet",
  "quiz",
  "notes",
  "research",
] as const

type Course = {
  id: string
  institution: string
  faculty?: string
  course_code: string
  course_name: string
}

type NoteWrite = Partial<Note> & {
  uploader_id?: string
  rejection_reason?: string | null
  academic_year?: string | null
  semester?: string | null
  term?: string | null
  lecturer?: string | null
  course_id?: string | null
  faculty?: string | null
}

export function UploadForm() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [institution, setInstitution] = useState("")
  const [faculty, setFaculty] = useState("")
  const [courseCode, setCourseCode] = useState("")
  const [courseName, setCourseName] = useState("")
  const [courseId, setCourseId] = useState<string>("")
  const [courses, setCourses] = useState<Course[]>([])
  const [showCourseSug, setShowCourseSug] = useState(false)
  const courseRef = useRef<HTMLDivElement>(null)
  const [academicYear, setAcademicYear] = useState("")
  const [yearLevel, setYearLevel] = useState("")
  const [semester, setSemester] = useState("")
  const [term, setTerm] = useState("")
  const [lecturer, setLecturer] = useState("")
  const [tags, setTags] = useState("")
  const [documentType, setDocumentType] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [fileHash, setFileHash] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [dragActive, setDragActive] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [hasPermission, setHasPermission] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState("")
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false)
  const [guidelinesOpen, setGuidelinesOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [originalNote, setOriginalNote] = useState<Note | null>(null)
  const [existingFileUrl, setExistingFileUrl] = useState<string>("")
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = useMemo(() => createClient(), [])

  const tagSuggestions = useMemo(() => {
    const base = new Set<string>()
    if (documentType === "Lecture Notes") {
      base.add("lecture-notes")
      base.add("notes")
      base.add("summary")
    } else if (documentType === "Past Paper") {
      base.add("past-paper")
      base.add("exam")
      base.add("solutions")
    } else if (documentType === "Assignment") {
      base.add("assignment")
      base.add("solutions")
    } else if (documentType === "Tutorial") {
      base.add("tutorial")
      base.add("exercises")
    } else if (documentType === "Lab Report") {
      base.add("lab-report")
    }
    if (yearLevel) base.add("year-" + yearLevel.toLowerCase().replace(/\s+/g, "-"))
    const existing = new Set(
      tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    )
    return COMMON_TAGS.filter((t) => !existing.has(t)).slice(0, 8)
  }, [documentType, yearLevel, tags])

  useEffect(() => {
    const loadCourses = async () => {
      const { data } = await supabase.from("courses").select("*").order("institution").order("course_code")
      setCourses((data || []) as Course[])
    }
    loadCourses()
  }, [supabase])

  useEffect(() => {
    const id = searchParams?.get("edit")
    if (!id) return
    queueMicrotask(() => {
      setEditId(id)
      async function loadNote() {
        try {
          const { data: { user } } = await supabase.auth.getUser()
          if (!user) return
          const { data } = await supabase.from("notes").select("*").eq("id", id).eq("uploader_id", user.id).single()
          if (!data) return
          if (data.status !== "pending" && data.status !== "rejected") return
          setOriginalNote(data as Note)
          setTitle(data.title || "")
          setDescription(data.description || "")
          setInstitution(data.institution || "")
          setFaculty(data.faculty || "")
          setCourseCode(data.course_code || "")
          setCourseName(data.course_name || "")
          setCourseId(data.course_id || "")
          setAcademicYear(data.academic_year || "")
          setYearLevel(data.year_level || "")
          setSemester(data.semester || data.term || "")
          setTerm(data.term || data.semester || "")
          setLecturer(data.lecturer || "")
          setTags(Array.isArray(data.tags) ? data.tags.join(", ") : data.tags || "")
          setDocumentType(data.document_type || "")
          setExistingFileUrl(data.file_url || "")
        } catch {
          // Ignore notes that cannot be loaded for editing; the form stays in create mode.
        }
      }
      void loadNote()
    })
  }, [searchParams, supabase])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (courseRef.current && !courseRef.current.contains(e.target as Node)) setShowCourseSug(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const filteredCourses = courses.filter((c) => {
    const q = courseCode.toLowerCase()
    if (!q) return true
    return c.course_code.toLowerCase().includes(q) || c.course_name.toLowerCase().includes(q) || (c.institution || "").toLowerCase().includes(q)
  }).slice(0, 10)

  function addTagSuggestion(suggestion: string) {
    const parts = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
    if (parts.some((p) => p.toLowerCase() === suggestion.toLowerCase())) return
    const newTags = [...parts, suggestion].join(", ")
    setTags(newTags)
  }

  useEffect(() => {
    const checkDuplicate = async () => {
      const t = title.trim()
      const c = courseName.trim()
      if (!t || !c) {
        setDuplicateWarning("")
        setDuplicateConfirmed(false)
        return
      }
      try {
        if (fileHash) {
          const { data: hashDup, error: hashErr } = await supabase
            .from("notes")
            .select("id")
            .eq("file_hash", fileHash)
            .limit(1)
          if (hashErr) throw hashErr
          if (hashDup && hashDup.length > 0) {
            setDuplicateWarning("This file has been uploaded before.")
            setDuplicateConfirmed(false)
            return
          }
        }

        const { data, error } = await supabase
          .from("notes")
          .select("id")
          .ilike("title", t)
          .ilike("course_name", c)
          .limit(1)
        if (error) throw error
        if (data && data.length > 0) {
          setDuplicateWarning("A note with the same title and course already exists.")
          setDuplicateConfirmed(false)
        } else {
          setDuplicateWarning("")
          setDuplicateConfirmed(false)
        }
      } catch {
        setDuplicateWarning("")
        setDuplicateConfirmed(false)
      }
    }
    const timer = setTimeout(checkDuplicate, 400)
    return () => clearTimeout(timer)
  }, [title, courseName, fileHash, supabase])

  function validateAndSetFile(selectedFile: File) {
    if (selectedFile.size === 0) {
      setError("File is empty. Please select a valid file.")
      setFile(null)
      setFileHash("")
      return
    }

    const lowerName = selectedFile.name.toLowerCase()
    const isAllowed =
      ALLOWED_TYPES.includes(selectedFile.type) ||
      lowerName.endsWith(".pdf") ||
      lowerName.endsWith(".docx")

    if (!isAllowed) {
      setError("Invalid file type. Only PDF (.pdf) and DOCX (.docx) files are allowed.")
      setFile(null)
      setFileHash("")
      return
    }

    if (selectedFile.size > MAX_SIZE) {
      setError("File is too large. Maximum allowed size is 100MB.")
      setFile(null)
      setFileHash("")
      return
    }

    setError("")
    setFile(selectedFile)
    setFileHash("")
    computeFileHash(selectedFile)
      .then((h) => setFileHash(h))
      .catch(() => setFileHash(""))
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) {
      setFile(null)
      setFileHash("")
      return
    }
    validateAndSetFile(selectedFile)
    e.target.value = ""
  }

  function handleDrag(e: React.DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      validateAndSetFile(droppedFile)
    }
  }

  function selectCourse(c: Course) {
    setCourseId(c.id)
    setInstitution(c.institution)
    setFaculty(c.faculty || "")
    setCourseCode(c.course_code)
    setCourseName(c.course_name)
    setShowCourseSug(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push("/login")
        return
      }

      if (!editId && !file) {
        setError("Please select a file to upload.")
        setLoading(false)
        return
      }

      if (!title.trim()) {
        setError("Please provide a title.")
        setLoading(false)
        return
      }

      if (!institution.trim()) {
        setError("Please provide an institution.")
        setLoading(false)
        return
      }

      if (!courseCode.trim()) {
        setError("Please provide a course code.")
        setLoading(false)
        return
      }

      if (!courseName.trim()) {
        setError("Please provide a course name.")
        setLoading(false)
        return
      }

      if (!YEAR_LEVELS.includes(yearLevel as (typeof YEAR_LEVELS)[number])) {
        setError("Please select a valid year level.")
        setLoading(false)
        return
      }

      if (!DOCUMENT_TYPES.includes(documentType as (typeof DOCUMENT_TYPES)[number])) {
        setError("Please select a valid document type.")
        setLoading(false)
        return
      }

      if (courseId) {
        const selectedCourse = courses.find((c) => c.id === courseId)
        if (selectedCourse) {
          const instMatch = selectedCourse.institution.trim().toLowerCase() === institution.trim().toLowerCase()
          const codeMatch = selectedCourse.course_code.trim().toLowerCase() === courseCode.trim().toLowerCase()
          const nameMatch = selectedCourse.course_name.trim().toLowerCase() === courseName.trim().toLowerCase()
          if (!instMatch || !codeMatch || !nameMatch) {
            setError("Selected course from catalog does not match the details. Please reselect from the catalog or clear the selection.")
            setLoading(false)
            return
          }
        }
      }

      if (!editId && duplicateWarning && !duplicateConfirmed) {
        setError("A duplicate may exist. Confirm you want to upload anyway.")
        setLoading(false)
        return
      }

      setUploadProgress(10)

      if (!hasPermission) {
        setError("You must confirm you have permission or rights to upload and share this file.")
        setLoading(false)
        return
      }

      let fileExt = originalNote?.file_type || ""
      let fileName = existingFileUrl
      let fileSize = originalNote?.file_size || 0
      let thumbnailPath: string | null | undefined

      if (file) {
        const validationBody = new FormData()
        validationBody.append("file", file)
        const validationResponse = await fetch("/api/uploads/validate", {
          method: "POST",
          body: validationBody,
        })
        if (!validationResponse.ok) {
          const payload = await validationResponse.json().catch(() => ({}))
          throw new Error(payload.message || "Uploaded file failed server validation.")
        }

        fileExt = file.name.split('.').pop()?.toLowerCase() || ""
        fileName = `${user.id}/${Date.now()}.${fileExt}`
        fileSize = file.size
        setUploadProgress(30)
        const { error: uploadError } = await supabase.storage.from('notes').upload(fileName, file, { upsert: false })
        if (uploadError) throw uploadError
        try {
          if (file.type.startsWith("image/")) {
            const thumbBlob = await generateNoteThumbnail(file)
            if (thumbBlob) {
              const thumbExt = thumbBlob.type === "image/webp" ? "webp" : "jpg"
              const thumbPath = `${user.id}/${Date.now()}.${thumbExt}`
              const { error: thumbErr } = await supabase.storage.from("note-thumbnails").upload(thumbPath, thumbBlob, {
                upsert: false,
                contentType: thumbBlob.type,
              })
              if (!thumbErr) {
                thumbnailPath = thumbPath
                if (editId && originalNote?.thumbnail_path && originalNote.thumbnail_path !== thumbPath) {
                  try {
                    await supabase.storage.from("note-thumbnails").remove([originalNote.thumbnail_path])
                  } catch {}
                }
              }
            }
          }
        } catch {}
        setUploadProgress(70)
      } else {
        setUploadProgress(70)
      }

      const tagArray = tags.split(',').map(t => t.trim()).filter(Boolean)

      const baseData: NoteWrite = {
        title,
        description: description || null,
        institution,
        course_code: courseCode,
        course_name: courseName,
        year: yearLevel,
        academic_year: academicYear || null,
        semester: semester || null,
        term: term || null,
        year_level: yearLevel || null,
        lecturer: lecturer || null,
        tags: tagArray,
        file_type: fileExt === 'pdf' ? 'pdf' : fileExt === 'docx' ? 'docx' : (fileExt || originalNote?.file_type || 'pdf'),
        file_url: fileName,
        file_size: fileSize,
        ...(fileHash ? { file_hash: fileHash } : (!editId && {})),
        ...(documentType ? { document_type: documentType } : {}),
        ...(faculty ? { faculty } : {}),
        ...(courseId ? { course_id: courseId } : {}),
        ...(thumbnailPath ? { thumbnail_path: thumbnailPath } : {}),
      }
      if (editId) {
        delete baseData.uploader_id
      }

      if (editId) {
        const updateData: NoteWrite = { ...baseData }
        const { error: updateError } = await supabase.from('notes').update(updateData).eq('id', editId).eq('uploader_id', user.id)
        if (updateError) throw updateError
        // Resubmission is a server-controlled status transition.
        const { error: statusError } = await supabase.rpc("set_note_status", {
          p_note_id: editId,
          p_status: "pending",
        })
        if (statusError) throw statusError
      } else {
        const insertData: NoteWrite = { ...baseData, uploader_id: user.id }
        const { error: insertError } = await supabase.from('notes').insert(insertData)
        if (insertError) throw insertError
      }
      setUploadProgress(100)

      router.push("/my-uploads")
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : ""
      let message = raw || "Upload failed. Please try again."

      if (raw.toLowerCase().includes("network") || raw.toLowerCase().includes("fetch")) {
        message = "Network error. Check your connection and try again."
      } else if (raw.toLowerCase().includes("storage") || raw.toLowerCase().includes("bucket")) {
        message = "File upload failed. Please retry — your form data has been preserved."
      } else if (raw.toLowerCase().includes("duplicate") || raw.toLowerCase().includes("unique")) {
        message = "This file or entry may already exist. Review the form and try again."
      }

      if (!message.toLowerCase().includes("try again")) {
        message = `${message} You can edit the form and try again.`
      }

      setError(message)
      setLoading(false)
      setUploadProgress(0)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-slate-900 mb-1">File (PDF or DOCX, max 100MB)</label>
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative w-full border-2 border-dashed rounded-md p-6 text-center transition-colors ${
            dragActive ? "border-blue-500 bg-blue-50" : "border-slate-300 hover:border-slate-400"
          }`}
        >
          <input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            required={!editId}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="space-y-1">
            <p className="text-sm text-slate-700">
              <span className="font-semibold text-blue-700">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-500">PDF or DOCX (max 100MB)</p>
          </div>
        </div>
        {!file && editId && existingFileUrl && (
          <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
            <div className="flex items-center space-x-2 min-w-0">
              <svg className="w-5 h-5 text-slate-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">Existing file</p>
                <p className="text-xs text-slate-600">Replace by uploading a new file above</p>
              </div>
            </div>
          </div>
        )}
        {file && (
          <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
            <div className="flex items-center space-x-2 min-w-0">
              {(() => {
                const name = file.name.toLowerCase()
                if (name.endsWith('.pdf')) {
                  return (
                    <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      <text x="12" y="16" textAnchor="middle" fontSize="6" fill="currentColor" fontWeight="bold">PDF</text>
                    </svg>
                  )
                } else if (name.endsWith('.docx')) {
                  return (
                    <svg className="w-5 h-5 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      <text x="12" y="16" textAnchor="middle" fontSize="5" fill="currentColor" fontWeight="bold">DOCX</text>
                    </svg>
                  )
                } else {
                  return (
                    <svg className="w-5 h-5 text-slate-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      <text x="12" y="16" textAnchor="middle" fontSize="6" fill="currentColor" fontWeight="bold">FILE</text>
                    </svg>
                  )
                }
              })()}
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                <p className="text-xs text-slate-600">
                  {(() => {
                    const name = file.name.toLowerCase()
                    if (name.endsWith('.pdf')) return 'PDF'
                    if (name.endsWith('.docx')) return 'DOCX'
                    return file.type || 'Unknown'
                  })()} • {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="text-slate-400 hover:text-slate-600 flex-shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-900 mb-1">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm" />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-900 mb-1">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm" placeholder="Brief description of the document" />
        </div>

        <div className="sm:col-span-2 relative" ref={courseRef}>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Course from catalog (optional)</label>
          <input
            type="text"
            value={courseCode}
            onChange={(e) => {
              setCourseCode(e.target.value)
              setCourseId("")
              setShowCourseSug(true)
            }}
            onFocus={() => setShowCourseSug(true)}
            placeholder="Search course code, name, or institution..."
            className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {showCourseSug && (
            <div className="absolute z-10 mt-1 w-full max-w-xl bg-white border border-slate-200 rounded-md shadow-sm max-h-48 overflow-auto">
              {filteredCourses.length > 0 ? (
                filteredCourses.map((c) => (
                  <button key={c.id} type="button" onClick={() => selectCourse(c)} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 border-b border-slate-100 last:border-0">
                    <div className="font-medium text-slate-900">{c.course_code} - {c.course_name}</div>
                    <div className="text-xs text-slate-600">{c.institution}{c.faculty ? ` • ${c.faculty}` : ""}</div>
                  </button>
                ))
              ) : (
                <div className="px-3 py-2 text-xs text-slate-500">No matching courses found. Fill details manually below.</div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Institution</label>
          <input type="text" value={institution} onChange={(e) => { setInstitution(e.target.value); setCourseId("") }} placeholder="e.g. University of Pretoria" required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Faculty/Department</label>
          <input type="text" value={faculty} onChange={(e) => { setFaculty(e.target.value); setCourseId("") }} placeholder="e.g. EMS" className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Course Code</label>
          <input type="text" value={courseCode} onChange={(e) => { setCourseCode(e.target.value); setCourseId("") }} placeholder="e.g. WTW158" required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Course Name</label>
          <input type="text" value={courseName} onChange={(e) => { setCourseName(e.target.value); setCourseId("") }} placeholder="e.g. Calculus 158" required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label htmlFor="year-level" className="block text-sm font-semibold text-slate-900 mb-1">Year Level</label>
          <select id="year-level" value={yearLevel} onChange={(e) => setYearLevel(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select year level</option>
            {YEAR_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Academic Year</label>
          <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="e.g. 2025/2026" className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Semester/Term</label>
          <input type="text" value={semester} onChange={(e) => { setSemester(e.target.value); setTerm(e.target.value) }} placeholder="e.g. Semester 1 / Term 1" className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Lecturer</label>
          <input type="text" value={lecturer} onChange={(e) => setLecturer(e.target.value)} placeholder="e.g. Dr. Smith" className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-1">Document Type</label>
          <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select document type</option>
            {DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-900 mb-1">Tags (comma separated)</label>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. calculus, past-paper, exam" className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm" />
          {tagSuggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tagSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addTagSuggestion(s)}
                  className="px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
        <p className="text-xs text-amber-900">All uploads require moderation before becoming visible.</p>
      </div>

      <div className="border border-slate-200 rounded-md">
        <button
          type="button"
          onClick={() => setGuidelinesOpen((o) => !o)}
          className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-slate-900"
        >
          <span>Content guidelines</span>
          <svg
            className={`w-4 h-4 transition-transform ${guidelinesOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {guidelinesOpen && (
          <div className="px-3 pb-3 text-xs text-slate-700 space-y-1">
            <p>• Upload only original or properly licensed study materials.</p>
            <p>• Include accurate course details and a clear title.</p>
            <p>• Avoid copyrighted exam answers or instructor-only materials without permission.</p>
            <p>• Ensure the file is readable and relevant to the course.</p>
          </div>
        )}
      </div>

      {duplicateWarning && (
        <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3 space-y-2">
          <p>{duplicateWarning}</p>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={duplicateConfirmed}
              onChange={(e) => setDuplicateConfirmed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
            />
            <span className="text-xs">Upload anyway (I confirm this is intentional)</span>
          </label>
        </div>
      )}

      <div className="flex items-start gap-3">
        <input
          id="copyright-permission"
          type="checkbox"
          checked={hasPermission}
          onChange={(e) => setHasPermission(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="copyright-permission" className="text-sm text-slate-900">
          I confirm that I have the copyright or necessary permission to upload and share this file. I understand that uploading copyrighted material without permission may violate policies.
        </label>
      </div>

      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">{error}</div>}

      {loading && (
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-slate-600">
            <span>Uploading...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      <button type="submit" disabled={loading} className="w-full bg-primary text-white py-2.5 rounded-md text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
        {loading ? (editId ? "Saving..." : "Uploading...") : (editId ? "Resubmit for moderation" : "Submit for moderation")}
      </button>
    </form>
  )
}
