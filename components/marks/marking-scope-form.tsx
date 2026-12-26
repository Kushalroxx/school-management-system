"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import type { MarkingPaper } from "@/lib/services/marks"

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatExamDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export function MarkingScopeForm({
  options,
  selectedPaperId,
  selectedSectionId,
}: {
  options: MarkingPaper[]
  selectedPaperId: number | null
  selectedSectionId: number | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const initialPaper =
    options.find((paper) => paper.id === selectedPaperId) ??
    options.find((paper) => paper.sections.length > 0) ??
    options[0] ??
    null
  const [paperId, setPaperId] = useState<number | null>(
    initialPaper?.id ?? null
  )
  const [sectionId, setSectionId] = useState<number | null>(
    selectedSectionId ?? initialPaper?.sections[0]?.id ?? null
  )
  const selectedPaper = options.find((paper) => paper.id === paperId) ?? null

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedPaper || !sectionId) {
      return
    }
    const params = new URLSearchParams({
      paperId: String(selectedPaper.id),
      sectionId: String(sectionId),
    })
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <form
      className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-end"
      onSubmit={handleSubmit}
    >
      <label className="block space-y-1.5 text-sm font-medium">
        Paper
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="paperId"
          required
          value={paperId ?? ""}
          onChange={(event) => {
            const nextPaperId = Number(event.target.value)
            const nextPaper =
              options.find((paper) => paper.id === nextPaperId) ?? null
            setPaperId(nextPaper?.id ?? null)
            setSectionId(nextPaper?.sections[0]?.id ?? null)
          }}
        >
          <option value="">Select a paper</option>
          {options.map((paper) => (
            <option key={paper.id} value={paper.id}>
              {paper.className} — {paper.yearLabel} · Semester {paper.semester}{" "}
              · {paper.subjectCode} {paper.subjectName} ·{" "}
              {formatExamDate(paper.examDate)} {paper.startTime}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Section
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          disabled={!selectedPaper || selectedPaper.sections.length === 0}
          name="sectionId"
          required
          value={sectionId ?? ""}
          onChange={(event) => {
            const value = event.target.value
            setSectionId(value ? Number(value) : null)
          }}
        >
          <option value="">
            {selectedPaper && selectedPaper.sections.length === 0
              ? "No sections"
              : "Select a section"}
          </option>
          {selectedPaper?.sections.map((section) => (
            <option key={section.id} value={section.id}>
              Section {section.name}
            </option>
          ))}
        </select>
      </label>
      <Button disabled={!selectedPaper || !sectionId} type="submit">
        View roster
      </Button>
    </form>
  )
}
