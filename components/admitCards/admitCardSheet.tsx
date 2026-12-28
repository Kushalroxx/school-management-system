import type { PrintableAdmitCardData } from "@/lib/admitCards/queries"

const CATEGORY_LABEL: Record<
  PrintableAdmitCardData["papers"][number]["category"],
  string
> = {
  language: "Lang",
  compulsory: "Core",
  elective: "Elec",
  additional: "Addl",
}

function formatDateLong(dateStr: string) {
  const parsed = new Date(`${dateStr}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed)
}

function formatPaperDate(dateStr: string) {
  const parsed = new Date(`${dateStr}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return { date: dateStr, day: "" }
  const date = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed)
  const day = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    timeZone: "UTC",
  }).format(parsed)
  return { date, day }
}

function formatTime12h(time: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim())
  if (!match) return time
  const hours = Number(match[1])
  if (hours > 23) return time
  const suffix = hours >= 12 ? "PM" : "AM"
  const h12 = hours % 12 || 12
  return `${h12}:${match[2]} ${suffix}`
}

function getTodayDisplayIst() {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date())
}

export function AdmitCardSheet({
  card,
  schoolName = process.env.NEXT_PUBLIC_SCHOOL_NAME ?? "Institution Name",
  schoolAddress = process.env.NEXT_PUBLIC_SCHOOL_ADDRESS ?? "",
  schoolAffiliation = process.env.NEXT_PUBLIC_SCHOOL_AFFILIATION ?? "",
  schoolLogoUrl = process.env.NEXT_PUBLIC_SCHOOL_LOGO_URL ?? "",
  examCenter = "",
  issueDate,
}: {
  card: PrintableAdmitCardData
  schoolName?: string
  schoolAddress?: string
  schoolAffiliation?: string
  schoolLogoUrl?: string
  examCenter?: string
  issueDate?: string
}) {
  const printedOn = issueDate ?? getTodayDisplayIst()
  const authCode = /exception/i.test(card.clearanceLabel) ? "EX" : "RG"

  return (
    <article className="admit-card-page mx-auto w-full max-w-[210mm] border-2 border-black bg-white p-1.5 text-black shadow-md print:max-w-none print:break-inside-avoid print:shadow-none">
      {/* Classic inner hairline border */}
      <div className="border border-black px-4 py-4 sm:px-6 sm:py-5 print:px-5 print:py-4">
        {/* Formal Institutional Masthead */}
        <header className="flex items-center gap-3 pb-3">
          {schoolLogoUrl && (
            <div className="hidden h-16 w-16 shrink-0 items-center justify-center sm:flex print:flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={schoolLogoUrl}
                alt={`${schoolName} logo`}
                className="h-16 w-16 object-contain"
              />
            </div>
          )}

          <div className="min-w-0 flex-1 text-center">
            <h2 className="font-serif text-xl leading-tight font-bold tracking-wide text-black uppercase sm:text-2xl print:text-[20px]">
              {schoolName}
            </h2>
            {schoolAddress && (
              <p className="mt-0.5 text-[11px] text-[#222222]">
                {schoolAddress}
              </p>
            )}
            {(schoolAffiliation || card.boardName) && (
              <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#333333] uppercase">
                {[card.boardName, schoolAffiliation]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            )}
          </div>

          {schoolLogoUrl && (
            <div className="hidden w-16 shrink-0 sm:block print:block" />
          )}
        </header>

        {/* Document Title Band */}
        <div className="border-y-2 border-black bg-white px-3 py-1.5 text-center">
          <p className="font-serif text-sm font-bold tracking-[0.18em] text-black uppercase">
            Admit Card
          </p>
          <p className="text-[11px] font-semibold text-black">
            Semester {card.semester} Examination — Academic Session{" "}
            {card.academicYearLabel}
          </p>
        </div>

        {/* Serial / Reference Strip */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-black py-1.5 text-[11px]">
          <div>
            <span className="font-semibold text-[#333333]">Admit Card No.: </span>
            <span className="font-mono font-bold text-black tabular-nums">
              {card.cardNumber}
            </span>
          </div>
          <div>
            <span className="font-semibold text-[#333333]">Roll No.: </span>
            <span className="font-mono text-xs font-bold text-black tabular-nums">
              {card.rollNumber}
            </span>
          </div>
          <div>
            <span className="font-semibold text-[#333333]">Issue Date: </span>
            <span className="font-medium text-black tabular-nums">
              {printedOn}
            </span>
          </div>
        </div>

        {/* Candidate Details + Passport Photo Box */}
        <section className="mt-4 flex flex-col gap-4 sm:flex-row print:flex-row">
          <div className="min-w-0 flex-1 overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse border border-black bg-white text-xs">
              <tbody>
                <tr>
                  <th className="w-36 border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Candidate&apos;s Name
                  </th>
                  <td
                    colSpan={3}
                    className="border border-black px-2.5 py-1.5 text-[13px] font-bold tracking-wide text-black uppercase"
                  >
                    {card.studentName}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Guardian&apos;s Name
                  </th>
                  <td
                    colSpan={3}
                    className="border border-black px-2.5 py-1.5 font-medium text-black uppercase"
                  >
                    {card.guardianName || "—"}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Student ID
                  </th>
                  <td className="border border-black px-2.5 py-1.5 font-mono font-semibold text-black tabular-nums">
                    {card.studentNumber}
                  </td>
                  <th className="w-28 border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Date of Birth
                  </th>
                  <td className="border border-black px-2.5 py-1.5 font-medium text-black tabular-nums">
                    {formatDateLong(card.dateOfBirth)}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Class &amp; Section
                  </th>
                  <td className="border border-black px-2.5 py-1.5 font-medium text-black">
                    Class {card.className}, Sec {card.sectionName}
                  </td>
                  <th className="border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Stream
                  </th>
                  <td className="border border-black px-2.5 py-1.5 font-medium text-black">
                    {card.streamName ?? "General"}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2.5 py-1.5 text-left font-semibold text-black">
                    Centre / Venue
                  </th>
                  <td
                    colSpan={3}
                    className="border border-black px-2.5 py-1.5 font-medium text-black"
                  >
                    {examCenter || `${schoolName} (Home Centre)`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Photo + Candidate Signature underneath */}
          <div className="flex w-[32mm] shrink-0 flex-col self-center sm:self-start print:self-start">
            <div className="flex h-[38mm] w-[32mm] items-center justify-center overflow-hidden border border-black bg-white text-center text-[9px] leading-snug text-[#444444]">
              {card.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.photoUrl}
                  alt={`${card.studentName} photograph`}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <span className="px-2 uppercase">
                  Affix Recent
                  <br />
                  Passport Photo
                  <br />
                  (Attested)
                </span>
              )}
            </div>
            <div className="flex h-10 w-[32mm] items-end justify-center border-x border-b border-black bg-white pb-1 text-center text-[8.5px] font-semibold tracking-tight text-[#222222]">
              Candidate&apos;s Signature
            </div>
          </div>
        </section>

        {/* Ruled Examination Timetable */}
        <section className="mt-4">
          <div className="mb-1 flex items-baseline justify-between">
            <h3 className="font-serif text-xs font-bold tracking-wider text-black uppercase">
              Examination Programme (Registered Papers)
            </h3>
            <p className="text-[10px] font-medium text-[#333333]">
              Total Papers: {card.papers.length}
            </p>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse border border-black bg-white text-[11px]">
              <thead>
                <tr className="text-black">
                  <th className="w-8 border border-black px-1.5 py-2 text-center font-bold">
                    Sl.
                  </th>
                  <th className="w-28 border border-black px-2 py-2 text-left font-bold">
                    Date &amp; Day
                  </th>
                  <th className="w-32 border border-black px-2 py-2 text-left font-bold">
                    Time
                  </th>
                  <th className="w-20 border border-black px-2 py-2 text-left font-bold">
                    Code
                  </th>
                  <th className="border border-black px-2 py-2 text-left font-bold">
                    Subject
                  </th>
                  <th className="w-12 border border-black px-1.5 py-2 text-center font-bold">
                    Type
                  </th>
                  <th className="w-14 border border-black px-1.5 py-2 text-center font-bold">
                    Full Marks
                  </th>
                  <th className="w-24 border border-black px-2 py-2 text-center font-bold">
                    Invigilator&apos;s Sign
                  </th>
                </tr>
              </thead>
              <tbody>
                {card.papers.map((paper, idx) => {
                  const { date, day } = formatPaperDate(paper.examDate)
                  return (
                    <tr key={paper.paperId} className="break-inside-avoid">
                      <td className="border border-black px-1.5 py-2.5 text-center tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="whitespace-nowrap border border-black px-2 py-2.5 tabular-nums">
                        <span className="font-semibold">{date}</span>
                        {day && (
                          <span className="ml-1 text-[10px] text-[#333333]">
                            ({day})
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap border border-black px-2 py-2.5 text-[10.5px] tabular-nums">
                        {formatTime12h(paper.startTime)} –{" "}
                        {formatTime12h(paper.endTime)}
                      </td>
                      <td className="border border-black px-2 py-2.5 font-mono font-semibold">
                        {paper.subjectCode}
                      </td>
                      <td className="border border-black px-2 py-2.5 font-medium">
                        {paper.subjectName}
                      </td>
                      <td className="border border-black px-1.5 py-2.5 text-center text-[10px] uppercase">
                        {CATEGORY_LABEL[paper.category]}
                      </td>
                      <td className="border border-black px-1.5 py-2.5 text-center font-medium tabular-nums">
                        {paper.maxMarks}
                      </td>
                      <td className="border border-black px-2 py-2.5">
                        {/* Left blank for invigilator's ink signature */}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Instructions */}
        <section className="mt-4 border border-black px-3 py-2 text-[10px] leading-[1.45] text-[#111111]">
          <p className="mb-1 font-serif text-[10.5px] font-bold tracking-wider uppercase">
            Important Instructions to Candidate
          </p>
          <ol className="list-decimal space-y-0.5 pl-4">
            <li>
              This admit card must be produced at the examination hall for every
              paper listed above. Entry without it is not permitted.
            </li>
            <li>
              Candidates must be seated in the allotted hall at least 20 minutes
              before the start time.
            </li>
            <li>
              Verify name, roll number, and listed subjects immediately. Report
              any discrepancy to the school office before the first examination.
            </li>
            <li>
              Only the subjects registered under the candidate&apos;s approved
              enrollment appear above. Appearing in an unlisted paper is not
              allowed.
            </li>
            <li>
              Mobile phones, smartwatches, programmable calculators, and loose
              written slips are strictly prohibited inside the examination hall.
            </li>
            <li>
              Obtain the invigilator&apos;s signature against each paper in the
              table above and preserve this card until results are published.
            </li>
          </ol>
        </section>

        {/* Authorization Signatures */}
        <footer className="mt-8 flex items-end justify-between gap-8 sm:gap-16 print:flex-row">
          <div className="min-w-0 max-w-52 flex-1 text-center">
            <div className="h-10" />
            <div className="border-t border-black pt-1 text-[10px] font-semibold text-black">
              Checked / Verified By
            </div>
            <p className="text-[9px] text-[#444444]">Class Teacher / Office</p>
          </div>

          <div className="min-w-0 max-w-56 flex-1 text-center">
            <div className="h-10" />
            <div className="border-t border-black pt-1 text-[10px] font-bold text-black">
              Principal / Head of Institution
            </div>
            <p className="text-[9px] text-[#444444]">
              Controller of Examinations
            </p>
          </div>
        </footer>

        {/* Subtle print audit strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#cccccc] pt-1.5 font-mono text-[8.5px] text-[#555555]">
          <span>
            {card.cardNumber} | Printed: {printedOn}
          </span>
          <span>Computer-generated hall ticket • Ref: {authCode}</span>
        </div>
      </div>
    </article>
  )
}