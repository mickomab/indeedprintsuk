# Indeed Prints UK — Stripe Checkout Worker

This Worker keeps Stripe's secret key off the public GitHub Pages website. It creates Stripe Checkout Sessions using a server-side product catalogue, so customers cannot change the listed prices in their browser.

## 1. Create the Cloudflare Worker

1. Sign in to the Cloudflare dashboard.
2. Open **Workers & Pages** → **Create** → **Create Worker**.
3. Name it \`indeedprintsuk-checkout\`.
4. Deploy a basic Worker, then open **Edit code**.
5. Replace the starter code with the contents of \`cloudflare/worker.js\` and deploy.

## 2. Add the Stripe secret securely

In the Worker, open **Settings** → **Variables and Secrets** → **Add**:
- Name: \`STRIPE_SECRET_KEY\`
- Type: Secret
- Value: your Stripe **test-mode** secret key initially (\`sk_test_...\`).

Save and deploy. Never put this key in GitHub, HTML, JavaScript sent to browsers, screenshots, or chat. Test first; use the live key only after a successful end-to-end test and account activation.

## 3. Worker URL

After deployment, Cloudflare provides a URL similar to:
\`https://indeedprintsuk-checkout.<your-subdomain>.workers.dev\`

The checkout endpoint is:
\`https://indeedprintsuk-checkout.<your-subdomain>.workers.dev/api/create-checkout-session\`

Health check:
\`https://indeedprintsuk-checkout.<your-subdomain>.workers.dev/api/health\`

## 4. Important integration notes

- The Worker currently accepts the fixed-price products: hoodie £30, T-shirt £20, jumper £25, magic mug £16 and ordinary mug £12.
- Flex banners, vinyl SAV, roll-up banners, flyers, pens and bespoke gifts should use quotation requests until prices are confirmed.
- The frontend must POST \`{ items: [{ id: "hoodie", quantity: 1 }], customer: { email: "customer@example.com" } }\` to the endpoint, then redirect the browser to the returned \`url\`.
- Configure the Worker route / custom domain if desired, and update the frontend endpoint to the deployed URL.
- Add a Stripe webhook before treating browser return URLs as proof of payment. Verify \`checkout.session.completed\` server-side and persist the paid order in a database. A redirect to the success page alone is not proof of payment.
- The shipping address is collected by Stripe Checkout. Shipping charges are not currently added; confirm delivery pricing before going live.
- The worker currently allows requests from the Indeed Prints UK apex and www website origins. If the live site uses a different canonical domain, update \`ALLOWED_ORIGIN\` in the Worker.

## 5. Test checklist

1. Use Stripe test mode and a Stripe test card from Stripe's documentation.
2. Confirm only server-defined prices are charged.
3. Test successful payment and cancelled checkout.
4. Confirm webhook verification and order storage before live launch.
5. Switch to live credentials only after all checks pass.

This file is a deployment-ready starting point, not a claim that the Worker or live payments have already been deployed.
