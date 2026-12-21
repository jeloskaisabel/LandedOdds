import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { parseMoq } from "./plan";
import { priceRange, type AlibabaCard } from "./alibaba";
import { AiClassifyButtons } from "./AiClassifyButtons";
import { ProductSearch } from "./ProductSearch";
import { EXAMPLE_ORDER, type ExampleKey } from "./examples";
import type { FormState } from "./form";
import { fill, type Lang, type Strings } from "./i18n";
import type { LastEdit } from "./live";
import type { Plan } from "./plan";

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Product box at the top of the left column. Once a product is chosen it
 * collapses to one line ("Audífonos TWS · de Alibaba · cambiar"); tapping
 * "cambiar" reopens the text box, AI classify, Alibaba search and examples.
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
  const hasProduct = form.productText.trim().length > 0;
  const [editing, setEditing] = useState(!hasProduct);
  const t = strings.form;
  const q1 = t.q1;

  const collapsed = hasProduct && !editing;

  const pickAlibaba = (card: AlibabaCard) => {
    setTypedQuery(null);
    setEditing(false);
    const range = priceRange(card);
    const short = card.title.split(/\s*[|｜,–—]\s*/)[0].trim().slice(0, 40) || card.title;
    const moq = card.minimum_order > 0 ? card.minimum_order : form.moq;
    // A new product invalidates the old sale price: empty + highlighted, no
    // verdict until the user says at what price they would sell it here.
    let next: FormState = {
      ...form,
      productText: card.title,
      productShort: short,
      productReady: true,
      units: Math.max(moq, form.units),
      moq,
      saleMin: 0,
      saleMode: 0,
      saleMax: 0,
      saleFromText: false,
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
    onFormChange(next, null);
  };

  if (collapsed) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between gap-3 py-3">
          <p className="min-w-0 truncate text-sm text-foreground" title={form.productText}>
            <span className="font-medium">{form.productShort || form.productText}</span>
            <span className="text-muted-foreground">
              {" "}
              · {strings.product.from[form.fobSource]}
            </span>
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0"
            onClick={() => setEditing(true)}
          >
            {strings.product.change}
          </Button>
        </CardContent>
      </Card>
    );
  }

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
                {
                  ...form,
                  productText: e.target.value,
                  productShort: e.target.value.trim(),
                  productReady: form.productReady && e.target.value.trim().length > 0,
                  moq: parseMoq(e.target.value),
                },
                null,
              );
            }}
          />
          <p className="text-xs leading-snug text-muted-foreground">{q1.hint}</p>
        </div>

        <AiClassifyButtons form={form} onFormChange={onFormChange} strings={strings} lang={lang} />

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
                onClick={() => {
                  setEditing(false);
                  setTypedQuery(null);
                  onExample(key);
                }}
              >
                {strings.examples[key]}
              </Button>
            ))}
          </div>
          {form.fobSource !== "assumption" ? (
            <p className="font-mono text-[0.625rem] text-muted-foreground">
              {fill(strings.sentence.sources, {
                fob: strings.sources[form.fobSource],
                duty:
                  plan.benefit && plan.benefitActive
                    ? plan.benefit.decree
                    : strings.sources.ds5646,
                fx: fxLabel,
              })}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
