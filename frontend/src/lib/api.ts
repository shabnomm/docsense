import axios from "axios"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export const api = axios.create({
  baseURL: API_URL,
  timeout: 60000,
})

// ── Documents ──────────────────────────────────────────
export async function uploadDocument(file: File) {
  const form = new FormData()
  form.append("file", file)
  const { data } = await api.post("/documents/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data
}

export async function listDocuments() {
  const { data } = await api.get("/documents/")
  return data
}

export async function deleteDocument(docId: string) {
  const { data } = await api.delete(`/documents/${docId}`)
  return data
}

export async function getDocument(docId: string) {
  const { data } = await api.get(`/documents/${docId}`)
  return data
}

// ── Query ──────────────────────────────────────────────
export async function queryDocuments(payload: {
  question: string
  doc_ids: string[]
  top_k?: number
}) {
  const { data } = await api.post("/query/", payload)
  return data
}

// ── Analytics ──────────────────────────────────────────
export async function getAuditLog(limit = 50) {
  const { data } = await api.get(`/analytics/audit?limit=${limit}`)
  return data
}

export async function getAlerts(docId?: string) {
  const url = docId
    ? `/analytics/alerts?doc_id=${docId}`
    : "/analytics/alerts"
  const { data } = await api.get(url)
  return data
}

export async function detectAnomalies(docId: string) {
  const { data } = await api.post(`/analytics/anomalies/${docId}`)
  return data
}

export async function getDocumentSummary(docId: string) {
  const { data } = await api.get(`/analytics/summary/${docId}`)
  return data
}

export async function getStats() {
  const { data } = await api.get("/analytics/stats")
  return data
}
