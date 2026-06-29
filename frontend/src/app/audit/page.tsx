"use client"
import { useQuery } from "@tanstack/react-query"
import { getAuditLog } from "@/lib/api"
import { Zap, RefreshCw, MessageSquare, FileText, Clock } from "lucide-react"
import { formatDistanceToNow, format } from "date-fns"
import type { AuditEntry } from "@/types"

export default function AuditPage() {
  const { data, isLoading, refetch } = useQuery<AuditEntry[]>({
    queryKey: ["audit-full"],
    queryFn: () => getAuditLog(100),
  })

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="w-6 h-6 text-purple-600" /> Audit Trail
          </h1>
          <p className="text-gray-500 mt-1">
            Full log of every query — who asked what, when, and how many sources were cited.
          </p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading && (
        <div className="card p-8 text-center text-gray-400">Loading audit log…</div>
      )}

      {!isLoading && (!data || data.length === 0) && (
        <div className="card p-10 text-center text-gray-400">
          <Zap className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="font-medium">No queries logged yet</p>
          <p className="text-sm mt-1">Start asking questions in the Ask Docs page.</p>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="card overflow-hidden">
          <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-brand-700 text-white text-xs font-semibold uppercase tracking-wide">
            <div className="col-span-4">Question</div>
            <div className="col-span-3">Answer Preview</div>
            <div className="col-span-2">Documents</div>
            <div className="col-span-1 text-center">Citations</div>
            <div className="col-span-2 text-right">Time</div>
          </div>

          <div className="divide-y divide-gray-100">
            {data.map((entry) => (
              <div key={entry.id} className="grid grid-cols-12 gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                <div className="col-span-4 flex items-start gap-2">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-500 mt-0.5 shrink-0" />
                  <span className="text-sm text-gray-800 line-clamp-2 font-medium">{entry.question}</span>
                </div>

                <div className="col-span-3">
                  <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">{entry.answer_preview}</p>
                </div>

                <div className="col-span-2">
                  <div className="space-y-1">
                    {entry.doc_names.slice(0, 2).map((name, j) => (
                      <div key={j} className="flex items-center gap-1">
                        <FileText className="w-3 h-3 text-gray-400 shrink-0" />
                        <span className="text-xs text-gray-500 truncate">{name}</span>
                      </div>
                    ))}
                    {entry.doc_names.length > 2 && (
                      <span className="text-xs text-gray-400">+{entry.doc_names.length - 2} more</span>
                    )}
                  </div>
                </div>

                <div className="col-span-1 flex items-center justify-center">
                  <span className="badge bg-brand-100 text-brand-700 font-semibold">{entry.citation_count}</span>
                </div>

                <div className="col-span-2 text-right">
                  <div className="text-xs text-gray-400 flex items-center justify-end gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDistanceToNow(new Date(entry.timestamp + 'Z'), { addSuffix: true })}
                  </div>
                  <div className="text-xs text-gray-300 mt-0.5">
                    {format(new Date(entry.timestamp + 'Z'), "MMM d, HH:mm")}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400">
            Showing {data.length} entries · Stored in-memory (persists while server runs)
          </div>
        </div>
      )}
    </div>
  )
}
