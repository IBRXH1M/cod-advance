import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

// Mandatory privacy webhooks. COD Advance stores no customer data, so there is
// nothing to export or erase. On shop/redact we delete the shop's sessions.
export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop } = await authenticate.webhook(request);
  if (topic === "SHOP_REDACT") {
    await db.session.deleteMany({ where: { shop } });
  }
  return new Response();
};
