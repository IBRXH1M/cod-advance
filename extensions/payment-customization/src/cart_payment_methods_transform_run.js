// @ts-check

const NO_CHANGES = { operations: [] };

// Payment methods whose name contains one of these words count as "cash on delivery".
// The merchant can override the list in the app settings (metafield config).
const DEFAULT_COD_KEYWORDS = ["cash on delivery", "cod", "pay balance on delivery", "advance ("];

/**
 * COD chosen     -> only COD-type methods stay.
 * ADVANCE chosen -> COD-type methods are hidden.
 * A method is never hidden if that would leave the customer with no way to pay.
 * @param {import("../generated/api").CartPaymentMethodsTransformRunInput} input
 */
export function cartPaymentMethodsTransformRun(input) {
  const mode = (input.cart.attribute?.value || "").toUpperCase();
  if (mode !== "COD" && mode !== "ADVANCE") return NO_CHANGES;

  let config = {};
  try {
    config = JSON.parse(input.paymentCustomization?.metafield?.value ?? "{}");
  } catch (e) {
    config = {};
  }
  const codKeys = (config.codKeywords || DEFAULT_COD_KEYWORDS).map((s) => String(s).toLowerCase());
  const isCod = (m) => codKeys.some((k) => m.name.toLowerCase().includes(k));

  const toHide = input.paymentMethods.filter((m) => (mode === "COD" ? !isCod(m) : isCod(m)));
  if (!toHide.length || toHide.length === input.paymentMethods.length) return NO_CHANGES;

  return {
    operations: toHide.map((m) => ({ paymentMethodHide: { paymentMethodId: m.id } })),
  };
}
