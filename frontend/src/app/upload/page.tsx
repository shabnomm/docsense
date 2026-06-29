"use client"
import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { uploadDocument, listDocuments, deleteDocument, getDocumentSummary } from "@/lib/api"
import {
  Upload, FileText, Trash2, RefreshCw, ChevronDown,
  CheckCircle, AlertCircle, Loader2, FileSpreadsheet, FileType
} from "lucide-react"
import toast from "react-hot-toast"
import { formatDistanceToNow } from "date-fns"
import type { Document } from "@/types"
import clsx from "clsx"

const FILE_ICONS: Record<string, React.ReactNode> = {
  pdf:  <FileType className="w-5 h-5 text-red-500" />,
  docx: <FileText className="w-5 h-5 text-blue-500" />,
  csv:  <FileSpreadsheet className="w-5 h-5 text-green-600" />,
}

export default function UploadPage() {
  const qc = useQueryClient()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [summaryCache, setSummaryCache] = useState<Record<string, any>>({})

  const { data: docs, isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: listDocuments,
    refetchInterval: 5000,
  })

  const uploadMut = useMutation({
    mutationFn: uploadDocument,
    onSuccess: () => {
      toast.success("File uploaded! Indexing in progress…")
      qc.invalidateQueries({ queryKey: ["documents"] })
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || "Upload failed"),
  })

  const deleteMut = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      toast.success("Document deleted")
      qc.invalidateQueries({ queryKey: ["documents"] })
    },
    onError: () => toast.error("Could not delete document"),
  })

  const onDrop = useCallback((accepted: File[]) => {
    accepted.forEach(f => uploadMut.mutate(f))
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/csv": [".csv"],
    },
    maxFiles: 5,
  })

  const toggleSummary = async (doc: Document) => {
    if (expandedId === doc.id) { setExpandedId(null); return }
    setExpandedId(doc.id)
    if (!summaryCache[doc.id] && doc.status === "ready") {
      try {
        const s = await getDocumentSummary(doc.id)
        setSummaryCache(p => ({ ...p, [doc.id]: s }))
      } catch {}
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
        <Upload className="w-6 h-6 text-brand-700" /> Upload Documents
      </h1>
      <p className="text-gray-500 mb-8">Supports PDF, DOCX, and CSV. Files are indexed automatically.</p>

      <div
        {...getRootProps()}
        className={clsx(
          "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors mb-8",
          isDragActive
            ? "border-brand-500 bg-brand-50"
            : "border-gray-200 hover:border-brand-300 hover:bg-gray-50"
        )}
      >
        <input {...getInputProps()} />
        <Upload className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        {isDragActive ? (
          <p className="text-brand-700 font-medium">Drop files here…</p>
        ) : (
          <>
            <p className="font-medium text-gray-700">Drag & drop files here, or click to browse</p>
            <p className="text-sm text-gray-400 mt-1">PDF · DOCX · CSV · Max 20MB each</p>
          </>
        )}
        {uploadMut.isPending && (
          <div className="flex items-center justify-center gap-2 mt-3 text-brand-600 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">
            Your Documents {docs ? `(${docs.length})` : ""}
          </h2>
          <button
            onClick={() => qc.invalidateQueries({ queryKey: ["documents"] })}
            className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {isLoading && (
          <div className="flex items-center gap-2 text-gray-400 py-4">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        )}

        {docs && docs.length === 0 && (
          <div className="card p-8 text-center text-gray-400">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>No documents yet. Upload your first file above.</p>
          </div>
        )}

        {(docs as Document[] | undefined)?.map(doc => (
          <div key={doc.id} className="card overflow-hidden">
            <div
              className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => toggleSummary(doc)}
            >
              <div className="shrink-0">{FILE_ICONS[doc.file_type] ?? <FileText className="w-5 h-5" />}</div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-800 truncate">{doc.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {(doc.size_bytes / 1024).toFixed(1)} KB
                  {doc.page_count ? ` · ${doc.page_count} pages` : ""}
                  {doc.row_count ? ` · ${doc.row_count} rows` : ""}
                  {` · ${doc.chunk_count} chunks`}
                  {" · " + formatDistanceToNow(new Date(doc.uploaded_at + 'Z'), { addSuffix: true })}
                </div>
              </div>

              {doc.status === "ready" && <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />}
              {doc.status === "processing" && <Loader2 className="w-4 h-4 text-yellow-500 animate-spin shrink-0" />}
              {doc.status === "error" && <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />}

              <ChevronDown className={clsx(
                "w-4 h-4 text-gray-400 shrink-0 transition-transform",
                expandedId === doc.id && "rotate-180"
              )} />

              <button
                onClick={e => { e.stopPropagation(); deleteMut.mutate(doc.id) }}
                className="shrink-0 p-1.5 text-gray-300 hover:text-red-500 transition-colors rounded"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {expandedId === doc.id && (
              <div className="border-t border-gray-100 bg-brand-50 p-4">
                {doc.status !== "ready" ? (
                  <p className="text-sm text-gray-500 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Still indexing, check back shortly…
                  </p>
                ) : summaryCache[doc.id] ? (
                  <div>
                    <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-1">Auto Summary</p>
                    <p className="text-sm text-gray-700 mb-3">{summaryCache[doc.id].summary}</p>
                    {summaryCache[doc.id].key_points?.length > 0 && (
                      <ul className="space-y-1">
                        {summaryCache[doc.id].key_points.map((pt: string, i: number) => (
                          <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                            <span className="text-brand-500 mt-0.5">•</span> {pt}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="text-xs text-gray-400 mt-3">
                      Type: <span className="capitalize font-medium">{summaryCache[doc.id].detected_type}</span>
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading summary…
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
