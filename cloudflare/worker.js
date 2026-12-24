const ALLOWED_ORIGIN = "https://www.indeedprintsuk.co.uk";
const CATALOG = {
  hoodie: { name: "Custom Hoodie", amount: 3000 },
  tshirt: { name: "Custom T-shirt", amount: 2000 },
  jumper: { name: "Custom Jumper", amount: 2500 },
  magicmug: { name: "Magic Mug Cup", amount: 1600 },
  mug: { name: "Ordinary Mug Cup", amount: 1200 }
};

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN || origin === "https://indeedprintsuk.co.uk";
  return {
    "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, service: "Indeed Prints UK checkout" }, 200, headers);
    }
    if (url.pathname !== "/api/create-checkout-session" || request.method !== "POST") {
      return json({ error: "Not found" }, 404, headers);
    }
    if (origin && origin !== ALLOWED_ORIGIN && origin !== "https://indeedprintsuk.co.uk") {
      return json({ error: "Origin not allowed" }, 403, headers);
    }
    if (!env.STRIPE_SECRET_KEY) return json({ error: "Payment service is not configured yet." }, 503, headers);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400, headers); }

    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length || items.length > 30) return json({ error: "Your basket is empty or invalid." }, 400, headers);

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", ALLOWED_ORIGIN + "/?payment=success&session_id={CHECKOUT_SESSION_ID}");
    params.set("cancel_url", ALLOWED_ORIGIN + "/?payment=cancelled");
    params.set("billing_address_collection", "required");
    params.set("shipping_address_collection[allowed_countries][0]", "GB");
    params.set("phone_number_collection[enabled]", "true");
    params.set("metadata[store]", "Indeed Prints UK");

    let validCount = 0;
    for (const item of items) {
      const product = CATALOG[item.id];
      const quantity = Number(item.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        return json({ error: "One or more basket items are invalid." }, 400, headers);
      }
      params.set("line_items[" + validCount + "][price_data][currency]", "gbp");
      params.set("line_items[" + validCount + "][price_data][unit_amount]", String(product.amount));
      params.set("line_items[" + validCount + "][price_data][product_data][name]", product.name);
      params.set("line_items[" + validCount + "][quantity]", String(quantity));
      validCount++;
    }

    if (body.customer && typeof body.customer.email === "string" && body.customer.email.length <= 254) {
      params.set("customer_email", body.customer.email);
    }
    const orderRef = "IPUK-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    params.set("client_reference_id", orderRef);
    params.set("metadata[order_reference]", orderRef);

    const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + env.STRIPE_SECRET_KEY,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params.toString()
    });
    const result = await stripeResponse.json();
    if (!stripeResponse.ok) {
      return json({ error: "Stripe could not create the checkout session.", detail: result.error?.message || "Please try again." }, 502, headers);
    }
    return json({ url: result.url, order_reference: orderRef }, 200, headers);
  }
};