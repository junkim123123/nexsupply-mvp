type LemonCheckoutResponse = {
  data?: {
    attributes?: {
      url?: string;
    };
  };
};

export function getLemonCheckoutUrl() {
  return process.env.NEXT_PUBLIC_LEMON_CHECKOUT_URL || "";
}

// For future use: API-based checkout creation
// Uncomment and configure when ready to create checkouts dynamically
export async function createLemonSqueezyCheckout(args: {
  storeId: string;
  variantId: string;
  email?: string;
  redirectUrl?: string;
  testMode?: boolean;
}) {
  const apiKey = process.env.LEMON_SQUEEZY_API_KEY;
  if (!apiKey) throw new Error("Missing LEMON_SQUEEZY_API_KEY");

  // Optional: Add redirect_url and link variables
  // See: https://docs.lemonsqueezy.com/help/products/link-variables
  // Example: redirect_url: `${process.env.NEXT_PUBLIC_SITE_URL}/thank-you?inquiry_id=${args.inquiryId}`

  const res = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
    method: "POST",
    headers: {
      Accept: "application/vnd.api+json",
      "Content-Type": "application/vnd.api+json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      data: {
        type: "checkouts",
        attributes: {
          checkout_data: {
            email: args.email ?? "",
          },
          product_options: {
            redirect_url: args.redirectUrl ?? "",
            enabled_variants: [Number(args.variantId)],
          },
          test_mode: Boolean(args.testMode),
        },
        relationships: {
          store: { data: { type: "stores", id: String(args.storeId) } },
          variant: { data: { type: "variants", id: String(args.variantId) } },
        },
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Lemon Squeezy error ${res.status} ${text}`);
  }

  const json = (await res.json()) as LemonCheckoutResponse;
  const url = json?.data?.attributes?.url;
  if (!url) throw new Error("Checkout URL missing in Lemon Squeezy response");
  return { url };
}
