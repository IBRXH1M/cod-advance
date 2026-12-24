// @ts-check

/**
 * Blocks checkout when the delivery address is too thin to deliver to
 * (wrong or incomplete addresses are the main cause of COD returns).
 * @param {import("../generated/api").CartValidationsGenerateRunInput} input
 */
export function cartValidationsGenerateRun(input) {
  const errors = [];
  for (const group of input.cart.deliveryGroups) {
    const a = group.deliveryAddress;
    // Empty address = the customer has not typed anything yet; Shopify's own
    // required-field checks handle that. Only judge addresses that were filled in.
    if (!a || !(a.address1 || "").trim()) continue;
    const line = `${a.address1 || ""} ${a.address2 || ""}`.trim();
    const letters = line.replace(/[^\p{L}]/gu, "");

    if (line.length < 12 || letters.length < 5) {
      errors.push({
        message: "Address is too short. Please add house/flat number, street and area.",
        target: "$.cart.deliveryGroups[0].deliveryAddress.address1",
      });
    } else if (!/\d/.test(line)) {
      errors.push({
        message: "Please add your house, flat or street number to the address.",
        target: "$.cart.deliveryGroups[0].deliveryAddress.address1",
      });
    }
    if (!a.city || a.city.trim().length < 3) {
      errors.push({
        message: "Please enter your city.",
        target: "$.cart.deliveryGroups[0].deliveryAddress.city",
      });
    }
    if (a.countryCode === "PK" && a.phone) {
      const digits = a.phone.replace(/[^\d]/g, "");
      const ok = /^(92|0)?3\d{9}$/.test(digits);
      if (!ok) {
        errors.push({
          message: "Please enter a valid Pakistani mobile number, e.g. 03XX-XXXXXXX.",
          target: "$.cart.deliveryGroups[0].deliveryAddress.phone",
        });
      }
    }
  }
  return { operations: [{ validationAdd: { errors } }] };
}
