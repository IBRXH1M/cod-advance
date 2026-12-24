export const meta = () => [{ title: "COD Advance - Privacy Policy" }];

export default function Privacy() {
  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: "0 20px", font: "16px/1.6 system-ui, sans-serif", color: "#1a1a1a" }}>
      <h1>COD Advance - Privacy Policy</h1>
      <p>Last updated: December 2026. COD Advance is built by Gianna.</p>
      <h2>What the app does</h2>
      <p>COD Advance shows a popup in your store that lets customers choose Cash on Delivery or Advance payment. It uses Shopify Functions to hide the wrong payment methods, offer a free delivery rate to advance payers, and check delivery addresses and Pakistani mobile numbers at checkout.</p>
      <h2>Data we collect</h2>
      <p>We do not collect, store or sell customer personal data. The popup only saves the customer's payment choice as a cart attribute ("Pay mode") inside the customer's own Shopify cart. Checkout rules run inside Shopify and the address check reads the address only to validate it, in the moment; nothing is saved.</p>
      <p>For the merchant, the app stores only the store domain and the technical session token Shopify issues, so the admin page can work.</p>
      <h2>Data sharing</h2>
      <p>We do not share data with third parties. The app is hosted on Railway.</p>
      <h2>Data retention and deletion</h2>
      <p>Session data is deleted when the app is uninstalled (shop/redact webhook). We respond to Shopify's customer data request and erasure webhooks; there is no customer data to return or delete.</p>
      <h2>Contact</h2>
      <p>For questions, use the support email shown on the app's Shopify App Store listing.</p>
    </main>
  );
}
