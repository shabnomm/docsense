export interface Document {
  id: string
  name: string
  file_type: "pdf" | "docx" | "csv"
  size_bytes: number
  page_count?: number
  row_count?: number
  summary?: string
  uploaded_at: string
  chunk_count: number
  status: "processing" | "ready" | "error"
}

export interface Citation {
  doc_id: string
  doc_name: string
  page?: number
  row?: number
  chunk: string
  score: number
}

export interface QueryResponse {
  answer: string
  citations: Citation[]
  doc_ids_searched: string[]
  question: string
}

export interface AuditEntry {
  id: string
  question: string
  answer_preview: string
  doc_ids: string[]
  doc_names: string[]
  timestamp: string
  citation_count: number
}

export interface Alert {
  type: "expiry" | "deadline" | "renewal" | "payment" | "notice"
  description: string
  date_text: string
  urgency: "high" | "medium" | "low"
  doc_id: string
  doc_name: string
}

export interface Anomaly {
  row: string
  column: string
  value: string
  reason: string
}

export interface Stats {
  total_documents: number
  ready_documents: number
  total_queries: number
  total_alerts: number
  doc_types: { pdf: number; docx: number; csv: number }
}
