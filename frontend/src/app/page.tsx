"use client"
import { useQuery } from "@tanstack/react-query"
import { getStats, listDocuments, getAuditLog } from "@/lib/api"
import { FileText, MessageSquare, AlertTriangle, CheckCircle, Upload, Brain } from "lucide-react"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import type { Document, AuditEntry } from "@/types"
import clsx from "clsx"

function StatCard({ icon: Icon, label, value, color }: any) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={clsx("p-3 rounded-xl", color)}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
      </div>
    </div>
  )
}

const fileIcon = (type: string) => {
  if (type === "pdf") return "📄"
  if (type === "docx") return "📝"
  return "📊"
}

const statusBadge = (status: string) => {
  if (status === "ready")
    return <span className="badge bg-green-100 text-green-700">Ready</span>
  if (status === "processing")
    return <span className="badge bg-yellow-100 text-yellow-700">Indexing…</span>
  return <span className="badge bg-red-100 text-red-700">Error</span>
}

export default function DashboardPage() {
  const { data: stats } = useQuery({ queryKey: ["stats"], queryFn: getStats })
  const { data: docs } = useQuery({ queryKey: ["documents"], queryFn: listDocuments })
  const { data: audit } = useQuery({ queryKey: ["audit"], queryFn: () => getAuditLog(5) })

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Brain className="w-6 h-6 text-brand-700" /> Dashboard
        </h1>
        <p className="text-gray-500 mt-1">Overview of your document intelligence workspace.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={FileText}      label="Documents"     value={stats?.total_documents ?? 0}  color="bg-brand-700" />
        <StatCard icon={CheckCircle}   label="Ready"         value={stats?.ready_documents ?? 0}  color="bg-green-600" />
        <StatCard icon={MessageSquare} label="Queries Made"  value={stats?.total_queries ?? 0}    color="bg-purple-600" />
        <StatCard icon={AlertTriangle} label="Active Alerts" value={stats?.total_alerts ?? 0}     color="bg-amber-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Recent Documents</h2>
            <Link href="/upload" className="text-sm text-brand-500 hover:underline flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> Upload
            </Link>
          </div>
          {!docs || docs.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No documents yet</p>
              <Link href="/upload" className="text-brand-500 text-sm hover:underline">Upload your first file →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {(docs as Document[]).slice(0, 5).map(doc => (
                <div key={doc.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50">
                  <span className="text-xl">{fileIcon(doc.file_type)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{doc.name}</div>
                    <div className="text-xs text-gray-400">
                      {formatDistanceToNow(new Date(doc.uploaded_at + 'Z'), { addSuffix: true })}
                    </div>
                  </div>
                  {statusBadge(doc.status)}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Recent Queries</h2>
            <Link href="/query" className="text-sm text-brand-500 hover:underline flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" /> Ask
            </Link>
          </div>
          {!audit || audit.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No queries yet</p>
              <Link href="/query" className="text-brand-500 text-sm hover:underline">Ask your first question →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {(audit as AuditEntry[]).map(entry => (
                <div key={entry.id} className="p-3 rounded-lg hover:bg-gray-50">
                  <div className="text-sm font-medium text-gray-800 line-clamp-1">
                    "{entry.question}"
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(new Date(entry.timestamp + 'Z'), { addSuffix: true })}
                    </span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-brand-500">{entry.citation_count} citations</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
