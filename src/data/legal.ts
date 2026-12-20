import { LEGAL } from ".";

export type LegalLevel = "blocked" | "notice" | "out-of-scope";

export interface LegalIssue {
  id: string;
  level: LegalLevel;
  /** Already localized to the current language. */
  title: string;
  detail: string;
  rule?: string;
  source?: string;
  /** True when the item has not been confirmed against the official text. */
  verify?: boolean;
}

export type Condition = "new" | "used";

const SENASAG = /alimento|comida|snack|bebida|t[eé]\b|planta|semilla|mascota|animal|carne|pollo|queso|leche|huevo|huevo|caf[eé]|cacao|az[uú]car|pescado|marisco|fruta|fruta|verdura|madera|food|drink|plant|seed|pet|meat|chicken|cheese|milk|egg|coffee|cocoa|sugar|fish|seafood|fruit|wood/i;
const AGEMED = /medicament|medicin|crema|cosm[eé]t|maquillaje|suplemento|vitamina|medical|cosmetic|makeup|supplement|vitamin/i;
const ICE = /alcohol|cerveza|vino|licor|tabaco|cigarr|veh[ií]culo|autom[oó]vil|moto\b|coche|alcohol|beer|wine|tobacco|cigar|vehicle|car\b/i;

/**
 * "¿Se puede importar?" check before simulating, from data/legal.json.
 * - Used clothing/shoes/textiles → blocked (DS 28761 art. 3) with source.
 * - Prior authorization (SENASAG / AGEMED) → notice marked "confirma".
 * - ICE products → out of scope for the demo.
 * Not legal advice: everything points to confirming with a customs broker.
 */
export function legalCheck(input: {
  condition: Condition;
  productText: string;
  categoryId: string;
  lang: "es" | "en";
}): LegalIssue[] {
  const es = input.lang === "es";
  const text = input.productText ?? "";
  const issues: LegalIssue[] = [];

  // Used clothing, shoes and textiles: prohibited.
  const usedTextile =
    input.condition === "used" &&
    (input.categoryId === "apparel" ||
      /ropa|textil|calzado|zapat|prender|clothing|apparel|textile|shoe/i.test(text));
  if (usedTextile) {
    const p = LEGAL.prohibited[0];
    issues.push({
      id: "used-clothing",
      level: "blocked",
      title: es
        ? "No se puede importar ropa, calzado ni textiles usados"
        : "Used clothing, shoes and textiles cannot be imported",
      detail: es
        ? "La aduana los retiene. Si tu producto es usado, elige otra categoría o producto nuevo."
        : "Customs will hold it. If your product is used, pick another category or a new product.",
      rule: es ? (p?.ruleEs ?? p?.rule) : (p?.ruleEn ?? p?.rule),
      source: p?.source,
    });
  } else if (input.condition === "used") {
    issues.push({
      id: "used-general",
      level: "notice",
      verify: true,
      title: es ? "Mercadería usada: la aduana puede pedir más papeles" : "Used goods: customs may ask for more paperwork",
      detail: es
        ? "Pueden pedir certificados o valoración. Confírmalo con tu despachante antes de pagar."
        : "They may ask for certificates or a valuation. Confirm with your customs broker before paying.",
    });
  }

  // Prior authorization.
  const senasag = LEGAL_MATCH(SENASAG, text);
  if (senasag) {
    const p = LEGAL.priorAuthorization.find((x) => x.authority === "SENASAG");
    issues.push({
      id: "senasag",
      level: "notice",
      verify: p?.verify ?? true,
      title: es ? "Necesita autorización previa de SENASAG" : "Needs prior authorization from SENASAG",
      detail: es
        ? "Alimentos, plantas o animales pasan por SENASAG antes de la aduana. Confirma el requisito."
        : "Food, plants or animals go through SENASAG before customs. Confirm the requirement.",
    });
  }
  const agemed = LEGAL_MATCH(AGEMED, text);
  if (agemed) {
    const p = LEGAL.priorAuthorization.find((x) => x.authority === "AGEMED");
    issues.push({
      id: "agemed",
      level: "notice",
      verify: p?.verify ?? true,
      title: es ? "Necesita autorización previa de AGEMED" : "Needs prior authorization from AGEMED",
      detail: es
        ? "Medicamentos, cosméticos y equipos médicos pasan por AGEMED. Confirma el registro."
        : "Medicines, cosmetics and medical devices go through AGEMED. Confirm the registration.",
    });
  }

  // ICE products: out of scope.
  if (ICE.test(text)) {
    issues.push({
      id: "ice",
      level: "out-of-scope",
      verify: LEGAL.taxes.ice.verify,
      title: es ? "Este producto paga ICE y queda fuera de esta calculadora" : "This product pays ICE and is out of scope here",
      detail: es
        ? "Alcohol, tabaco y vehículos pagan un impuesto extra (ICE) que no calculamos. Pregunta a un despachante."
        : "Alcohol, tobacco and vehicles pay an extra tax (ICE) we don't calculate. Ask a customs broker.",
    });
  }

  return issues;
}

function LEGAL_MATCH(re: RegExp, text: string): boolean {
  return re.test(text);
}

export function isBlocked(issues: LegalIssue[]): boolean {
  return issues.some((i) => i.level === "blocked");
}
