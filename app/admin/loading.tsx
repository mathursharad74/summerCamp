import { Loader2 } from "lucide-react"

export default function AdminLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-2">
        <Loader2 className="h-16 w-16 animate-spin text-blue-500" />
        <p className="text-lg font-semibold text-gray-700">Loading admin panel...</p>
      </div>
    </div>
  )
} 