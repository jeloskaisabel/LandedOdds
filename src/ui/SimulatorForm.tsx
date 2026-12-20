import type { SimOutputs } from "../engine";
import { legalCheck } from "../data/legal";
import { AssumptionsPanel } from "./AssumptionsPanel";
import type { ExampleKey } from "./examples";
import type { FormState } from "./form";
import { type Lang, type Strings } from "./i18n";
import { LegalWarnings } from "./LegalWarnings";
import type { LastEdit } from "./live";
import { OrderSentence } from "./OrderSentence";
import type { Plan } from "./plan";
import { ProductBox } from "./ProductBox";

/**
 * Left column: product box (collapsed once chosen), the editable order
 * sentence with the category chip, warnings, and the collapsed assumptions
 * panel (category cards, new/used, ranges). Everything updates the live
 * verdict on the right.
 */
export function SimulatorForm({
  form,
  onFormChange,
  onExample,
  onScrubStart,
  onScrubEnd,
  errors,
  strings,
  lang,
  plan,
  fxLabel,
  out,
  altOut,
}: {
  form: FormState;
  onFormChange: (next: FormState, meta: LastEdit | null, phase?: "scrub" | "commit") => void;
  onExample: (key: ExampleKey) => void;
  onScrubStart: () => void;
  onScrubEnd: () => void;
  errors: string[];
  strings: Strings;
  lang: Lang;
  plan: Plan;
  fxLabel: string;
  out: SimOutputs | null;
  altOut: SimOutputs | null;
}) {
  const legal = legalCheck({
    condition: form.condition,
    productText: form.productText,
    categoryId: form.categoryId,
    lang,
  });
  return (
    <div className="flex flex-col gap-4">
      <ProductBox
        form={form}
        onFormChange={onFormChange}
        onExample={onExample}
        strings={strings}
        lang={lang}
        plan={plan}
        fxLabel={fxLabel}
      />
      <OrderSentence
        form={form}
        onFormChange={onFormChange}
        onScrubStart={onScrubStart}
        onScrubEnd={onScrubEnd}
        strings={strings}
        lang={lang}
        plan={plan}
        fxLabel={fxLabel}
        out={out}
        altOut={altOut}
      />
      <LegalWarnings issues={legal} strings={strings} />
      {errors.length > 0 ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-destructive/40 bg-destructive/5 p-3"
        >
          <strong className="text-sm font-semibold text-destructive-text">
            {strings.form.errors}
          </strong>
          <ul className="mt-1 list-inside list-disc text-sm text-destructive-text">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <AssumptionsPanel form={form} onFormChange={onFormChange} strings={strings} lang={lang} plan={plan} />
    </div>
  );
}
