import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";

type Kind = "payment_customization" | "delivery_customization" | "cart_checkout_validation";

const KINDS: { kind: Kind; title: string; text: string }[] = [
  {
    kind: "payment_customization",
    title: "Hide the wrong payment methods",
    text: "COD choice shows only Cash on Delivery. Advance choice hides it.",
  },
  {
    kind: "delivery_customization",
    title: "Free delivery for advance payers",
    text: "Advance customers see only the rate named 'Free delivery (advance)'. Everyone else never sees it.",
  },
  {
    kind: "cart_checkout_validation",
    title: "Address check",
    text: "Stops very short addresses, missing city and invalid Pakistani mobile numbers.",
  },
];

const STATUS_QUERY = `#graphql
  query Status {
    shopifyFunctions(first: 25) { nodes { id apiType app { title } } }
    paymentCustomizations(first: 25) { nodes { id enabled functionId } }
    deliveryCustomizations(first: 25) { nodes { id enabled functionId } }
    validations(first: 25) { nodes { id enabled shopifyFunction { id } } }
  }`;

async function readStatus(admin: any) {
  const res = await admin.graphql(STATUS_QUERY);
  const { data } = await res.json();
  const fnByType: Record<string, string> = {};
  for (const f of data.shopifyFunctions.nodes) fnByType[f.apiType] = f.id;
  const state: Record<Kind, { fnId?: string; id?: string; enabled: boolean }> = {
    payment_customization: { fnId: fnByType.payment_customization, enabled: false },
    delivery_customization: { fnId: fnByType.delivery_customization, enabled: false },
    cart_checkout_validation: { fnId: fnByType.cart_checkout_validation, enabled: false },
  };
  for (const n of data.paymentCustomizations.nodes) {
    if (n.functionId === state.payment_customization.fnId) state.payment_customization = { ...state.payment_customization, id: n.id, enabled: n.enabled };
  }
  for (const n of data.deliveryCustomizations.nodes) {
    if (n.functionId === state.delivery_customization.fnId) state.delivery_customization = { ...state.delivery_customization, id: n.id, enabled: n.enabled };
  }
  for (const n of data.validations.nodes) {
    if (n.shopifyFunction?.id === state.cart_checkout_validation.fnId) state.cart_checkout_validation = { ...state.cart_checkout_validation, id: n.id, enabled: n.enabled };
  }
  return state;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const state = await readStatus(admin);
  return { state, shop: session.shop, apiKey: process.env.SHOPIFY_API_KEY || "" };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const form = await request.formData();
  const turnOn = form.get("intent") === "on";
  const state = await readStatus(admin);
  const errors: string[] = [];

  const run = async (query: string, variables: object, path: string) => {
    const r = await admin.graphql(query, { variables });
    const j = await r.json();
    const errs = j.data?.[path]?.userErrors ?? [];
    for (const e of errs) errors.push(e.message);
  };

  for (const k of KINDS) {
    const s = state[k.kind];
    if (!s.fnId) { errors.push(`Function ${k.kind} not found`); continue; }
    if (k.kind === "payment_customization") {
      if (s.id) await run(`#graphql mutation($id: ID!, $c: PaymentCustomizationInput!){ paymentCustomizationUpdate(id:$id, paymentCustomization:$c){ userErrors{message} } }`, { id: s.id, c: { enabled: turnOn } }, "paymentCustomizationUpdate");
      else if (turnOn) await run(`#graphql mutation($c: PaymentCustomizationInput!){ paymentCustomizationCreate(paymentCustomization:$c){ userErrors{message} } }`, { c: { title: "COD Advance - payment methods", enabled: true, functionId: s.fnId } }, "paymentCustomizationCreate");
    } else if (k.kind === "delivery_customization") {
      if (s.id) await run(`#graphql mutation($id: ID!, $c: DeliveryCustomizationInput!){ deliveryCustomizationUpdate(id:$id, deliveryCustomization:$c){ userErrors{message} } }`, { id: s.id, c: { enabled: turnOn } }, "deliveryCustomizationUpdate");
      else if (turnOn) await run(`#graphql mutation($c: DeliveryCustomizationInput!){ deliveryCustomizationCreate(deliveryCustomization:$c){ userErrors{message} } }`, { c: { title: "COD Advance - free delivery", enabled: true, functionId: s.fnId } }, "deliveryCustomizationCreate");
    } else {
      if (s.id) await run(`#graphql mutation($id: ID!, $v: ValidationUpdateInput!){ validationUpdate(id:$id, validation:$v){ userErrors{message} } }`, { id: s.id, v: { enable: turnOn } }, "validationUpdate");
      else if (turnOn) await run(`#graphql mutation($v: ValidationCreateInput!){ validationCreate(validation:$v){ userErrors{message} } }`, { v: { enable: true, blockOnFailure: true, functionId: s.fnId } }, "validationCreate");
    }
  }
  return { ok: errors.length === 0, errors };
};

export default function Index() {
  const { state, shop, apiKey } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const busy = fetcher.state !== "idle";
  const allOn = KINDS.every((k) => state[k.kind].enabled);
  const store = shop.replace(".myshopify.com", "");
  const embedUrl = `https://admin.shopify.com/store/${store}/themes/current/editor?context=apps&activateAppId=${apiKey}/cod_popup`;

  return (
    <s-page heading="COD Advance">
      <s-section heading="1. Turn the checkout rules on">
        <s-paragraph>These run inside Shopify checkout, so customers cannot skip them.</s-paragraph>
        <s-stack direction="block" gap="base">
          {KINDS.map((k) => (
            <div key={k.kind} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ flexShrink: 0 }}>
                <s-badge tone={state[k.kind].enabled ? "success" : "warning"}>{state[k.kind].enabled ? "On" : "Off"}</s-badge>
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>{k.title}.</strong> {k.text}
              </div>
            </div>
          ))}
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value={allOn ? "off" : "on"} />
            <s-button variant={allOn ? "secondary" : "primary"} type="submit" {...(busy ? { loading: true } : {})}>
              {allOn ? "Pause all rules" : "Turn all rules on"}
            </s-button>
          </fetcher.Form>
          {fetcher.data && !fetcher.data.ok && (
            <s-banner tone="critical">{fetcher.data.errors.join(" ")}</s-banner>
          )}
        </s-stack>
      </s-section>

      <s-section heading="2. Show the popup on your store">
        <s-paragraph>
          Turn on the "COD Advance popup" app embed. Colors, fonts, corners, texts and amounts are all editable there.
        </s-paragraph>
        <s-button href={embedUrl} target="_top" variant="primary">Open theme editor</s-button>
      </s-section>

      <s-section heading="3. Set up delivery and payments (once)">
        <s-unordered-list>
          <s-list-item>Settings, Shipping: keep your normal rate and add a second rate named <strong>Free delivery (advance)</strong> with price 0.</s-list-item>
          <s-list-item>Settings, Payments: add <strong>Cash on Delivery (COD)</strong> as a manual method, plus your prepaid method (card, bank deposit, etc.).</s-list-item>
          <s-list-item>Make sure the amount in the popup matches the advance you really collect.</s-list-item>
        </s-unordered-list>
      </s-section>

      <s-section slot="aside" heading="Privacy">
        <s-paragraph>COD Advance does not collect or store customer personal data. It only saves the customer's payment choice on their cart.</s-paragraph>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => boundary.headers(headersArgs);
