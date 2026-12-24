// @ts-check

const NO_CHANGES = { operations: [] };
const DEFAULT_KEYWORD = "advance";

/**
 * Two delivery rates are set up in the store: a normal paid one and one whose
 * name contains "advance" (price 0). Advance-payment customers see only the
 * free one; everybody else (COD, or anyone who skips the popup) never sees it.
 * @param {import("../generated/api").CartDeliveryOptionsTransformRunInput} input
 */
export function cartDeliveryOptionsTransformRun(input) {
  const mode = (input.cart.attribute?.value || "").toUpperCase();
  const config = input.deliveryCustomization?.metafield?.jsonValue || {};
  const keyword = String(config.freeKeyword || DEFAULT_KEYWORD).toLowerCase();

  const operations = [];
  for (const group of input.cart.deliveryGroups) {
    const isAdv = (o) => (o.title || "").toLowerCase().includes(keyword);
    const advOptions = group.deliveryOptions.filter(isAdv);
    const otherOptions = group.deliveryOptions.filter((o) => !isAdv(o));
    if (!advOptions.length) continue;

    if (mode === "ADVANCE" && otherOptions.length) {
      for (const o of otherOptions) {
        operations.push({ deliveryOptionHide: { deliveryOptionHandle: o.handle } });
      }
    } else if (mode !== "ADVANCE" && otherOptions.length) {
      for (const o of advOptions) {
        operations.push({ deliveryOptionHide: { deliveryOptionHandle: o.handle } });
      }
    }
  }
  return operations.length ? { operations } : NO_CHANGES;
}
