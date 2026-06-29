"use client"
import { useState } from "react"
import { useQuery, useMutation } from "@tanstack/react-query"
import { listDocuments, queryDocuments } from "@/lib/api"
import {
  MessageSquare, Send, FileText, Loader2,
  BookOpen, ChevronDown, ChevronUp, Sparkles
} from "lucide-react"
import toast from "react-hot-toast"
import type { Document, QueryResponse, Citation } from "@/types"
import clsx from "clsx"

const SUGGESTIONS = [
  "What are the key obligations in this contract?",
  "What is the penalty clause?",
  "What was the largest expense last month?",
  "Summarise the main risks mentioned.",
  "What are the payment terms?",
  "Which rows have missing values?",
]

function CitationCard({ c, index }: { c: Citation; index: number }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-gray-100 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50 transition-colors"
      >
        <span className="shrink-0 w-6 h-6 rounded-full bg-brand-700 text-white text-xs flex items-center justify-center font-bold">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-700 truncate">{c.doc_name}</div>
          <div className="text-xs text-gray-400">
            {c.page ? `Page ${c.page}` : c.row !== undefined ? `Row ~${c.row}` : ""}
            {" · "}Score: {(c.score * 100).toFixed(0)}%
          </div>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {open && (
        <div className="px-4 pb-3 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-600 mt-2 leading-relaxed font-mono whitespace-pre-wrap">{c.chunk}</p>
        </div>
      )}
    </div>
  )
}

export default function QueryPage() {
  const [question, setQuestion] = useState("")
  const [selectedDocs, setSelectedDocs] = useState<string[]>([])
  const [result, setResult] = useState<QueryResponse | null>(null)

  const { data: docs } = useQuery<Document[]>({
    queryKey: ["documents"],
    queryFn: listDocuments,
  })

  const readyDocs = docs?.filter(d => d.status === "ready") ?? []

  const queryMut = useMutation({
    mutationFn: queryDocuments,
    onSuccess: (data) => setResult(data),
    onError: (e: any) => toast.error(e.response?.data?.detail || "Query failed"),
  })

  const handleSubmit = (q = question) => {
    if (!q.trim()) return
    setQuestion(q)
    queryMut.mutate({ question: q, doc_ids: selectedDocs, top_k: 5 })
  }

  const toggleDoc = (id: string) => {
    setSelectedDocs(prev =>
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    )
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
        <MessageSquare className="w-6 h-6 text-brand-700" /> Ask Your Documents
      </h1>
      <p className="text-gray-500 mb-8">Ask anything across one or more documents. Citations included.</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: doc selector + question */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card p-4">
            <h2 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">
              Search in
            </h2>
            {readyDocs.length === 0 ? (
              <p className="text-sm text-gray-400">No ready documents. Upload first.</p>
            ) : (
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDocs.length === 0}
                    onChange={() => setSelectedDocs([])}
                    className="rounded"
                  />
                  <span className="font-medium">All documents</span>
                </label>
                <div className="border-t border-gray-100 pt-2 space-y-1.5">
                  {readyDocs.map(doc => (
                    <label key={doc.id} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDocs.includes(doc.id)}
                        onChange={() => toggleDoc(doc.id)}
                        className="rounded"
                      />
                      <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{doc.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Suggested questions */}
          <div className="card p-4">
            <h2 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">
              Suggested
            </h2>
            <div className="space-y-1.5">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => handleSubmit(s)}
                  className="w-full text-left text-xs text-gray-600 hover:text-brand-700 hover:bg-brand-50 rounded-lg px-2.5 py-1.5 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: question + result */}
        <div className="lg:col-span-2 space-y-4">
          {/* Input */}
          <div className="card p-4">
            <textarea
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit() }
              }}
              placeholder="e.g. What is the penalty clause in this contract?"
              rows={3}
              className="w-full resize-none text-gray-800 placeholder-gray-400 text-sm focus:outline-none"
            />
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-gray-400">Enter to send · Shift+Enter for newline</span>
              <button
                onClick={() => handleSubmit()}
                disabled={!question.trim() || queryMut.isPending || readyDocs.length === 0}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                {queryMut.isPending
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Thinking…</>
                  : <><Send className="w-4 h-4" /> Ask</>
                }
              </button>
            </div>
          </div>

          {/* Result */}
          {result && (
            <div className="space-y-4">
              {/* Answer */}
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <span className="text-xs font-semibold text-brand-700 uppercase tracking-wide">Answer</span>
                </div>
                <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {result.answer}
                </div>
              </div>

              {/* Citations */}
              {result.citations.length > 0 && (
                <div className="card p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen className="w-4 h-4 text-gray-500" />
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Sources ({result.citations.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {result.citations.map((c, i) => (
                      <CitationCard key={i} c={c} index={i} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!result && !queryMut.isPending && (
            <div className="card p-10 text-center text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Your answer will appear here with source citations.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
