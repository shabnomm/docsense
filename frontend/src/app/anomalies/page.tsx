"use client"
import { useState } from "react"
import { useQuery, useMutation } from "@tanstack/react-query"
import { listDocuments, detectAnomalies } from "@/lib/api"
import { FileSearch, Loader2, AlertCircle, CheckCircle, Play } from "lucide-react"
import toast from "react-hot-toast"
import type { Document } from "@/types"

export default function AnomaliesPage() {
  const [result, setResult] = useState<any>(null)
  const [selectedDoc, setSelectedDoc] = useState<string>("")

  const { data: docs } = useQuery<Document[]>({ queryKey: ["documents"], queryFn: () => import("@/lib/api").then(m => m.listDocuments()) })
  const csvDocs = docs?.filter(d => d.file_type === "csv" && d.status === "ready") ?? []

  const anomalyMut = useMutation({
    mutationFn: detectAnomalies,
    onSuccess: data => { setResult(data); if (!data.anomalies.length) toast.success("No anomalies found — data looks clean!") },
    onError: (e: any) => toast.error(e.response?.data?.detail || "Analysis failed"),
  })

  const run = () => {
    if (!selectedDoc) return
    setResult(null)
    anomalyMut.mutate(selectedDoc)
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
        <FileSearch className="w-6 h-6 text-brand-700" /> CSV Anomaly Detection
      </h1>
      <p className="text-gray-500 mb-8">Automatically detect outliers, missing values, and data inconsistencies.</p>

      {/* Controls */}
      <div className="card p-5 mb-6 flex items-end gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Select CSV Document</label>
          {csvDocs.length === 0 ? (
            <p className="text-sm text-gray-400">No CSV files ready. Upload a CSV first.</p>
          ) : (
            <select
              value={selectedDoc}
              onChange={e => setSelectedDoc(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Choose a file…</option>
              {csvDocs.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          )}
        </div>
        <button
          onClick={run}
          disabled={!selectedDoc || anomalyMut.isPending}
          className="btn-primary flex items-center gap-2"
        >
          {anomalyMut.isPending
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</>
            : <><Play className="w-4 h-4" /> Run Analysis</>
          }
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-2">
              {result.count === 0
                ? <CheckCircle className="w-5 h-5 text-green-500" />
                : <AlertCircle className="w-5 h-5 text-amber-500" />
              }
              <span className="font-semibold text-gray-800">
                {result.count === 0 ? "No anomalies detected" : `${result.count} anomalies found`}
              </span>
            </div>
            <p className="text-sm text-gray-600">{result.summary}</p>
          </div>

          {/* Anomaly table */}
          {result.anomalies.length > 0 && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-brand-700 text-white">
                    <th className="text-left px-4 py-3 font-medium">Row</th>
                    <th className="text-left px-4 py-3 font-medium">Column</th>
                    <th className="text-left px-4 py-3 font-medium">Value</th>
                    <th className="text-left px-4 py-3 font-medium">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {result.anomalies.map((a: any, i: number) => (
                    <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-4 py-3 text-gray-600 font-mono">{a.row}</td>
                      <td className="px-4 py-3 text-gray-800 font-medium">{a.column}</td>
                      <td className="px-4 py-3 text-red-600 font-mono">{a.value}</td>
                      <td className="px-4 py-3 text-gray-600">{a.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!result && !anomalyMut.isPending && (
        <div className="card p-10 text-center text-gray-400">
          <FileSearch className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Select a CSV and run analysis to detect anomalies.</p>
        </div>
      )}
    </div>
  )
}
