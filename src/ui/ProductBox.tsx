import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { legalCheck } from "../data/legal";
import { parseMoq } from "./plan";
import { priceRange, type AlibabaCard } from "./alibaba";
import { AiClassifyButtons } from "./AiClassifyButtons";
import { CategoryPicker } from "./CategoryPicker";
import { LegalWarnings } from "./LegalWarnings";
import { ProductSearch } from "./ProductSearch";
import { EXAMPLE_ORDER, type ExampleKey } from "./examples";
import type { FormState } from "./form";
import { fill, type Lang, type Strings } from "./i18n";
import type { LastEdit } from "./live";
import type { Plan } from "./plan";

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Product box at the top of the left column: free text + AI classify + Alibaba
 * search cards + one-click examples + manual category and new/used.
 */
export function ProductBox({
  form,
  onFormChange,
  onExample,
  strings,
  lang,
  plan,
  fxLabel,
}: {
  form: FormState;
  onFormChange: (next: FormState, meta: LastEdit | null, phase?: "scrub" | "commit") => void;
  onExample: (key: ExampleKey) => void;
  strings: Strings;
  lang: Lang;
  plan: Plan;
  fxLabel: string;
}) {
  const [typedQuery, setTypedQuery] = useState<string | null>(null);
  const t = strings.form;
  const q1 = t.q1;
  const legal = legalCheck({
    condition: form.condition,
    productText: form.productText,
    categoryId: form.categoryId,
    lang,
  });

  const pickAlibaba = (card: AlibabaCard) => {
    setTypedQuery(null);
    const range = priceRange(card);
    let next: FormState = {
      ...form,
      productText: card.title,
      moq: card.minimum_order > 0 ? card.minimum_order : form.moq,
    };
    if (range) {
      next = {
        ...next,
        fobMin: round2(range.min),
        fobMode: round2((range.min + range.max) / 2),
        fobMax: round2(range.max),
        fobSource: "alibaba",
      };
    }
    onFormChange(next, { field: "product", direction: "same", valueLabel: "" });
  };

  return (
    <Card className="gap-4">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="productText" className="text-base font-semibold text-foreground">
            {t.productLabel}
          </Label>
          <Textarea
            id="productText"
            rows={2}
            placeholder={t.productTextHint}
            value={form.productText}
            onChange={(e) => {
              setTypedQuery(e.target.value);
              onFormChange(
                { ...form, productText: e.target.value, moq: parseMoq(e.target.value) },
                { field: "product", direction: "same", valueLabel: "" },
              );
            }}
          />
          <p className="text-xs leading-snug text-muted-foreground">{q1.hint}</p>
        </div>

        <AiClassifyButtons form={form} onFormChange={onFormChange} strings={strings} />

        <ProductSearch
          query={form.productText}
          autoQuery={typedQuery}
          lang={lang}
          strings={strings}
          onPick={pickAlibaba}
        />

        <div className="flex flex-col gap-2">
          <span className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted-foreground">
            {strings.examples.heading}
          </span>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_ORDER.map((key) => (
              <Button
                key={key}
                type="button"
                variant={key === "earbuds" ? "default" : "outline"}
                size="sm"
                onClick={() => onExample(key)}
              >
                {strings.examples[key]}
              </Button>
            ))}
          </div>
          {form.fobSource !== "assumption" ? (
            <p className="font-mono text-[0.625rem] text-muted-foreground">
              {fill(strings.sentence.sources, {
                fob: strings.sources[form.fobSource],
                duty: plan.benefit ? plan.benefit.decree : strings.sources.ds5646,
                fx: fxLabel,
              })}
            </p>
          ) : null}
        </div>

        <CategoryPicker form={form} onFormChange={onFormChange} strings={strings} lang={lang} />

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-foreground">{q1.conditionLabel}</legend>
          <div className="flex gap-2">
            {(["new", "used"] as const).map((c) => (
              <Button
                key={c}
                type="button"
                variant={form.condition === c ? "default" : "outline"}
                size="sm"
                aria-pressed={form.condition === c}
                onClick={() => onFormChange({ ...form, condition: c }, null)}
              >
                {c === "new" ? q1.conditionNew : q1.conditionUsed}
              </Button>
            ))}
          </div>
        </fieldset>

        <LegalWarnings issues={legal} strings={strings} />
      </CardContent>
    </Card>
  );
}
