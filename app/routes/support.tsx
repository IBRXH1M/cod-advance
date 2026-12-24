export const meta = () => [{ title: "COD Advance - Support" }];

export default function Support() {
  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: "0 20px", font: "16px/1.6 system-ui, sans-serif", color: "#1a1a1a" }}>
      <h1>COD Advance - Support</h1>
      <h2>Setup in 3 steps</h2>
      <ol>
        <li>Open the app and press "Turn all rules on".</li>
        <li>Open the theme editor, App embeds, and turn on "COD Advance popup". Edit colors and texts there.</li>
        <li>In Settings, Shipping, add a rate named "Free delivery (advance)" priced 0, and keep your COD payment method named "Cash on Delivery".</li>
      </ol>
      <h2>Need help?</h2>
      <p>Use the support email on the app's Shopify App Store listing.</p>
    </main>
  );
}
