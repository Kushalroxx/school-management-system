"use client"

import { Printer } from "lucide-react"

import { Button } from "@/components/ui/button"

export function PrintReportCardButton() {
  return (
    <Button
      className="print:hidden"
      onClick={() => window.print()}
      type="button"
      variant="outline"
    >
      <Printer aria-hidden="true" />
      Print report card
    </Button>
  )
}
