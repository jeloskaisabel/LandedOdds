import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SimOutputs } from "../engine";
import { months, num, pct } from "./format";
import { fill, type Lang, type Strings } from "./i18n";

function niceTicks(min: number, max: number, target = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const raw = (max - min) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Number(v.toPrecision(12)));
  return ticks;
}

export function Results({
  out,
  strings,
  lang,
  targetPct,
}: {
  out: SimOutputs;
  strings: Strings;
  lang: Lang;
  targetPct: number;
}) {
  const r = strings.results;
  const hist = out.marginHistogram.map((b) => ({
    label: (b.x0 + b.x1) / 2,
    count: b.count,
  }));
  const histLo = out.marginHistogram[0]?.x0 ?? 0;
  const histHi = out.marginHistogram[out.marginHistogram.length - 1]?.x1 ?? 0;
  const histTicks = niceTicks(histLo, histHi);

  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading">{r.heading}</h2>

      <div className="cards">
        <article className="card">
          <h3>{r.naiveMargin}</h3>
          <p className="big">{pct(out.naiveMarginPct, lang)}</p>
          <small>{r.naiveFormula}</small>
        </article>

        <article className="card highlight">
          <h3>{r.realMargin}</h3>
          <p className="big">{pct(out.realMargin.p50, lang)}</p>
          <small>
            p10 {pct(out.realMargin.p10, lang)} · p90 {pct(out.realMargin.p90, lang)}
          </small>
        </article>

        <article className="card">
          <h3>{r.probLoss}</h3>
          <p className="big">{pct(out.probLoss, lang, 0)}</p>
        </article>

        <article className="card">
          <h3>{fill(r.probTarget, { target: num(targetPct, lang, 0) })}</h3>
          <p className="big">{pct(out.probTarget, lang, 0)}</p>
        </article>

        <article className="card">
          <h3>{r.payback}</h3>
          <p className="big">
            {out.paybackMonths.p50 === null
              ? r.never
              : fill(r.months, { n: months(out.paybackMonths.p50, lang) })}
          </p>
          <small>
            {r.paybackRange.replace(
              "{p10}",
              out.paybackMonths.p10 === null ? r.never : fill(r.months, { n: months(out.paybackMonths.p10, lang) }),
            ).replace(
              "{p90}",
              out.paybackMonths.p90 === null ? r.never : fill(r.months, { n: months(out.paybackMonths.p90, lang) }),
            )}
          </small>
          {out.paybackNeverPct > 0 ? (
            <small>{fill(r.neverPct, { pct: pct(out.paybackNeverPct, lang, 0) })}</small>
          ) : null}
        </article>
      </div>

      <article className="card wide">
        <h3>{r.histogram}</h3>
        <div className="chart" aria-label={r.histogramAxis} role="img">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hist} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
              <XAxis
                dataKey="label"
                tickFormatter={(v: number) => pct(v, lang, 0)}
                type="number"
                domain={[histLo, histHi]}
                ticks={histTicks}
                tick={{ fontSize: 11 }}
              />
              <YAxis hide />
              <Tooltip
                formatter={(v) => [String(v), lang === "es" ? "escenarios" : "scenarios"]}
                labelFormatter={(v) => `${r.histogramAxis}: ${pct(Number(v), lang, 1)}`}
              />
              <Bar dataKey="count" fill="#2563eb" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>

      <article className="card wide">
        <h3>{r.drivers}</h3>
        {out.drivers.length === 0 ? (
          <p>{r.noDrivers}</p>
        ) : (
          <ol className="drivers">
            {out.drivers.map((d) => (
              <li key={d.factor}>
                <span>{strings.drivers[d.factor]}</span>
                <strong>{d.spearman >= 0 ? "+" : ""}{num(d.spearman, lang, 2)}</strong>
              </li>
            ))}
          </ol>
        )}
        <small>{r.driversHint}</small>
      </article>

      <p className="fineprint">{fill(r.source, { seed: out.seed, n: out.n })}</p>
      <p className="fineprint">{r.limits}</p>
    </section>
  );
}
