"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Brain, Upload, MessageSquare, BarChart3,
  AlertTriangle, FileSearch, Settings, Zap
} from "lucide-react"
import clsx from "clsx"

const nav = [
  { href: "/",          icon: BarChart3,     label: "Dashboard" },
  { href: "/upload",    icon: Upload,         label: "Upload" },
  { href: "/query",     icon: MessageSquare,  label: "Ask Docs" },
  { href: "/alerts",    icon: AlertTriangle,  label: "Alerts" },
  { href: "/anomalies", icon: FileSearch,     label: "Anomalies" },
  { href: "/audit",     icon: Zap,            label: "Audit Trail" },
]

export default function Sidebar() {
  const path = usePathname()

  return (
    <aside className="w-60 bg-brand-700 text-white flex flex-col h-screen shrink-0">
      {/* Logo */}
      <div className="p-5 border-b border-brand-500/40">
        <div className="flex items-center gap-2.5">
          <Brain className="w-7 h-7 text-brand-200" />
          <div>
            <div className="font-bold text-lg leading-none">DocSense</div>
            <div className="text-brand-200 text-xs mt-0.5">Document Intelligence</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {nav.map(({ href, icon: Icon, label }) => {
          const active = path === href
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-white/15 text-white"
                  : "text-brand-200 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-brand-500/40">
        <div className="text-xs text-brand-200/70">
          <div className="font-medium text-brand-200">DocSense v1.0</div>
          <div>Demo · PDF · DOCX · CSV</div>
        </div>
      </div>
    </aside>
  )
}
