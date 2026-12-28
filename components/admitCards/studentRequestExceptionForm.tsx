"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { requestAdmitCardExceptionAction } from "@/app/actions/admitCards"

export function StudentRequestExceptionForm({
  examId,
  label = "Request exception",
}: {
  examId: number
  label?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await requestAdmitCardExceptionAction({ examId, reason })
      if (!res.ok) {
        setError(res.error)
        return
      }
      setReason("")
      setOpen(false)
      router.refresh()
    })
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-muted"
      >
        {label}
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-2.5 rounded-lg border border-border bg-muted/30 p-3.5"
    >
      <label className="block text-xs font-medium text-foreground">
        Reason for exception request
      </label>
      <textarea
        rows={3}
        minLength={10}
        maxLength={500}
        required
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Explain your payment schedule or reason for requesting early admit card access..."
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Submitting..." : "Submit request"}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setError(null)
          }}
          className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}