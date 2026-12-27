import { BoardRuleForm } from "@/components/admin/academic-setup/board-rule-form"
import { formatGradeScale } from "@/lib/grading"
import { getBoardRules, getClassOfferings } from "@/lib/services/academic"

export default async function BoardRulesPage() {
  const [classes, rules] = await Promise.all([
    getClassOfferings(),
    getBoardRules(),
  ])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Board rules</h1>
        <p className="mt-2 text-muted-foreground">
          Record semester counts, minimum subject/pass requirements and the
          grade scale per year and class.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Saved board settings</h2>
          <table className="mt-4 w-full min-w-[56rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Year / class</th>
                <th className="pb-2 font-medium">Board</th>
                <th className="pb-2 font-medium">Semesters</th>
                <th className="pb-2 font-medium">Min subjects</th>
                <th className="pb-2 font-medium">Pass %</th>
                <th className="pb-2 font-medium">Grade scale</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <td className="py-3">
                    {rule.yearLabel} / {rule.className}
                  </td>
                  <td className="py-3">{rule.boardName}</td>
                  <td className="py-3">{rule.semesterCount}</td>
                  <td className="py-3">
                    L {rule.minimumLanguages}, C {rule.minimumCompulsory}, E{" "}
                    {rule.minimumElectives}
                  </td>
                  <td className="py-3">{rule.passPercentage}%</td>
                  <td className="py-3">
                    <p className="text-xs">{formatGradeScale(rule.gradeScale)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Failed results show F
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rules.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No board settings saved yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Save board settings</h2>
          <BoardRuleForm classes={classes} rules={rules} />
        </div>
      </div>
    </section>
  )
}
