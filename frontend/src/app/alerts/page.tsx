"use client"
import { useQuery } from "@tanstack/react-query"
import { getAlerts } from "@/lib/api"
import { AlertTriangle, Clock, RefreshCw, Calendar } from "lucide-react"
import type { Alert } from "@/types"
import clsx from "clsx"

const urgencyConfig = {
  high:   { label: "High",   class: "bg-red-100 text-red-700",    icon: "🔴" },
  medium: { label: "Medium", class: "bg-amber-100 text-amber-700", icon: "🟡" },
  low:    { label: "Low",    class: "bg-green-100 text-green-700", icon: "🟢" },
}

const typeIcon: Record<string, string> = {
  expiry:  "⏳",
  deadline: "📅",
  renewal:  "🔄",
  payment:  "💳",
  notice:   "📢",
}

export default function AlertsPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => getAlerts(),
  })

  const alerts: Alert[] = data?.alerts ?? []
  const byUrgency = ["high", "medium", "low"].flatMap(u =>
    alerts.filter(a => a.urgency === u)
  )

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-amber-500" /> Smart Alerts
          </h1>
          <p className="text-gray-500 mt-1">Deadlines, expiry dates, and renewal windows extracted from your documents.</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading && (
        <div className="card p-8 text-center text-gray-400">Loading alerts…</div>
      )}

      {!isLoading && alerts.length === 0 && (
        <div className="card p-10 text-center text-gray-400">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="font-medium">No alerts found</p>
          <p className="text-sm mt-1">Upload a contract or document with dates to see alerts here.</p>
        </div>
      )}

      {byUrgency.length > 0 && (
        <div className="space-y-3">
          {byUrgency.map((alert, i) => {
            const urg = urgencyConfig[alert.urgency]
            return (
              <div key={i} className="card p-4 flex items-start gap-4">
                <div className="text-2xl shrink-0 mt-0.5">{typeIcon[alert.type] ?? "📌"}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={clsx("badge", urg.class)}>{urg.icon} {urg.label}</span>
                    <span className="badge bg-gray-100 text-gray-600 capitalize">{alert.type}</span>
                    <span className="text-xs text-gray-400 truncate">{alert.doc_name}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-800">{alert.description}</p>
                  <div className="flex items-center gap-1.5 mt-1.5 text-xs text-gray-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{alert.date_text}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
