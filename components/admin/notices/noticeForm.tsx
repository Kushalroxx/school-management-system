"use client"

import { useMemo, useState, useTransition } from "react"
import { createNoticeAction } from "@/app/actions/notices"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

type TargetType = "school" | "class" | "section" | "stream" | "subject"

type Props = {
  academicYearId: number
  options: {
    classOfferings: { id: number; className: string; streamsEnabled: boolean }[]
    sections: { id: number; academicYearClassId: number; name: string }[]
    streams: { id: number; academicYearClassId: number; name: string }[]
    subjects: {
      id: number
      academicYearClassId: number
      code: string
      name: string
    }[]
  }
}

export function NoticeForm({ academicYearId, options }: Props) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [targetType, setTargetType] = useState<TargetType>("school")
  const [targetId, setTargetId] = useState<string>("")
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")

  const classNameById = useMemo(
    () => new Map(options.classOfferings.map((c) => [c.id, c.className])),
    [options.classOfferings]
  )

  const targetOptions = useMemo(() => {
    switch (targetType) {
      case "class":
        return options.classOfferings.map((c) => ({
          id: c.id,
          academicYearClassId: c.id,
          label: formatClassLabel(c.className),
        }))
      case "section":
        return options.sections.map((s) => ({
          id: s.id,
          academicYearClassId: s.academicYearClassId,
          label: `${formatClassLabel(classNameById.get(s.academicYearClassId) ?? "")} — Section ${s.name}`,
        }))
      case "stream":
        return options.streams.map((s) => ({
          id: s.id,
          academicYearClassId: s.academicYearClassId,
          label: `${formatClassLabel(classNameById.get(s.academicYearClassId) ?? "")} — ${s.name}`,
        }))
      case "subject":
        return options.subjects.map((s) => ({
          id: s.id,
          academicYearClassId: s.academicYearClassId,
          label: `${formatClassLabel(classNameById.get(s.academicYearClassId) ?? "")} — ${s.code} (${s.name})`,
        }))
      default:
        return []
    }
  }, [targetType, options, classNameById])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const selected = targetOptions.find((o) => o.id === Number(targetId))

    if (targetType !== "school" && !selected) {
      setError("Please select a target group.")
      return
    }

    startTransition(async () => {
      const res = await createNoticeAction({
        academicYearId,
        targetType,
        academicYearClassId: selected ? selected.academicYearClassId : null,
        sectionId: targetType === "section" && selected ? selected.id : null,
        streamId: targetType === "stream" && selected ? selected.id : null,
        subjectId: targetType === "subject" && selected ? selected.id : null,
        title,
        body,
      })

      if (!res.ok) {
        setError(res.error)
        return
      }

      setTitle("")
      setBody("")
      setTargetType("school")
      setTargetId("")
    })
  }

  const labelClass =
    "block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
  const inputClass =
    "mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"

  return (
    <form
      id="compose-notice"
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs lg:sticky lg:top-6"
    >
      <div>
        <h2 className="text-base font-semibold text-foreground">
          Compose Notice
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Target notices to the right audience.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {error}
        </div>
      )}

      <div>
        <label className={labelClass}>Audience Scope</label>
        <select
          className={inputClass}
          value={targetType}
          onChange={(e) => {
            setTargetType(e.target.value as TargetType)
            setTargetId("")
          }}
        >
          <option value="school">Whole School</option>
          <option value="class">Specific Class</option>
          <option value="section">Specific Section</option>
          <option value="stream">Stream</option>
          <option value="subject">Subject Group</option>
        </select>
      </div>

      {targetType !== "school" && (
        <div>
          <label className={labelClass}>Target Group</label>
          <select
            className={inputClass}
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            disabled={targetOptions.length === 0}
            required
          >
            <option value="">
              {targetOptions.length === 0
                ? `No ${targetType}s configured yet`
                : `Select ${targetType}...`}
            </option>
            {targetOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className={labelClass}>Notice Title</label>
        <input
          type="text"
          className={inputClass}
          placeholder="e.g. Chemistry Lab Manual Check"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div>
        <label className={labelClass}>Message</label>
        <textarea
          rows={4}
          className={inputClass}
          placeholder="Write the notice details for students and parents..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Publishing..." : "Publish Notice"}
      </button>
    </form>
  )
}