import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";

export function Field({
  label,
  hint,
  id,
  children,
}: {
  label: string;
  hint?: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      {children}
      {hint ? <p className="text-xs leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  hint,
  id,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  id: string;
  step?: number;
}) {
  return (
    <Field label={label} hint={hint} id={id}>
      <NumberInput
        id={id}
        value={value}
        onValueChange={onChange}
        step={step}
        className="tabular-nums"
      />
    </Field>
  );
}

export function TriField({
  label,
  values,
  onChange,
  labels,
  id,
  step = 1,
}: {
  label: string;
  values: [number, number, number];
  onChange: (v: [number, number, number]) => void;
  labels: [string, string, string];
  id: string;
  step?: number;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="grid grid-cols-3 gap-2">
        {([0, 1, 2] as const).map((i) => (
          <div key={i} className="flex flex-col gap-1">
            <NumberInput
              id={`${id}-${i}`}
              aria-label={`${label} (${labels[i]})`}
              value={values[i]}
              step={step}
              onValueChange={(v) => {
                const next = [...values] as [number, number, number];
                next[i] = v;
                onChange(next);
              }}
              className="tabular-nums"
            />
            <span className="font-mono text-xs text-muted-foreground">{labels[i]}</span>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
