import type { LegalIssue } from "../data/legal";
import { fill, type Strings } from "./i18n";

/** Legal check results shown right under the product/category/condition controls. */
export function LegalWarnings({
  issues,
  strings,
}: {
  issues: LegalIssue[];
  strings: Strings;
}) {
  if (issues.length === 0) {
    return <p className="text-xs text-muted-foreground">{strings.form.q1.legalNote}</p>;
  }
  const t = strings.form.q1;
  return (
    <div className="flex flex-col gap-2" role="status">
      {issues.map((issue) => (
        <div
          key={issue.id}
          className={`rounded-[var(--radius-md)] border p-3 text-sm ${
            issue.level === "blocked"
              ? "border-destructive/50 bg-destructive/5 text-destructive-text"
              : issue.level === "out-of-scope"
                ? "border-border bg-card text-muted-foreground"
                : "border-warning-text/50 bg-warning-text/5 text-foreground"
          }`}
        >
          <p className="font-semibold">{issue.title}</p>
          <p className="mt-1 text-xs leading-relaxed">{issue.detail}</p>
          {issue.rule ? (
            <p className="mt-1 font-mono text-[0.6875rem]">{fill(t.legalRule, { rule: issue.rule })}</p>
          ) : null}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {issue.verify ? (
              <span className="rounded-[var(--radius-sm)] border border-current px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-wide">
                {t.legalVerify}
              </span>
            ) : null}
            {issue.source ? (
              <a
                href={issue.source}
                target="_blank"
                rel="noreferrer"
                className="text-xs underline decoration-border underline-offset-4"
              >
                {t.legalSource}
              </a>
            ) : null}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{t.legalNote}</p>
    </div>
  );
}
