"use server";

import { createClient } from "@supabase/supabase-js";
import { GoogleGenAI } from "@google/genai";

type SnapshotResult = {
  inquiryId: string;
  htsCode: string | null;
  dutyRate: number | null;
  factoryPriceEst: number | null;
  shippingEst: number | null;
  brokerageFee: number;
  landedCost: number | null;
  marginBoostPct: number | null;
  notes: string[];
};

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function safeJsonParse(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function analyzeSnapshot(args: {
  imageUrl: string;
  currentWholesalePrice: number;
  email: string;
}) {
  const email = args.email.trim();
  if (!email || !email.includes("@")) throw new Error("Please enter a valid email");

  if (!args.imageUrl.startsWith("http")) throw new Error("Invalid imageUrl");

  const currentPrice = Number(args.currentWholesalePrice);
  if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
    throw new Error("Current price must be a positive number");
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

  const ai = new GoogleGenAI({ apiKey });

  const imgRes = await fetch(args.imageUrl);
  if (!imgRes.ok) throw new Error("Could not fetch uploaded image");

  const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await imgRes.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");

  const prompt = [
    "You are helping a US SMB seller estimate import landed cost from Asia based on a single product photo.",
    "Return valid JSON only. No markdown.",
    "Keys required",
    "product_name",
    "hts_code_10_digit",
    "duty_rate_total_percent",
    "duty_notes",
    "factory_price_est_usd",
    "shipping_est_usd",
    "assumptions",
    "caveats",
    "",
    "Rules",
    "If you are not confident about HTS, still provide the best guess and add caveats.",
    "Duty rate should reflect a likely total including Section 301 if applicable, and say when Section 301 is assumed.",
    "Shipping estimate can be a simple small parcel or LCL style estimate. Mention which you assumed.",
  ].join("\n");

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64,
        },
      },
      { text: prompt },
    ],
  });

  const raw = response.text ?? "";
  const parsed = safeJsonParse(raw);

  const htsCode = (parsed?.hts_code_10_digit && String(parsed.hts_code_10_digit)) || null;
  const dutyRate = toNumber(parsed?.duty_rate_total_percent);
  const factoryPriceEst = toNumber(parsed?.factory_price_est_usd);
  const shippingEst = toNumber(parsed?.shipping_est_usd);

  const brokerageFee = 15;

  const dutyCost =
    factoryPriceEst !== null && dutyRate !== null
      ? (factoryPriceEst * dutyRate) / 100
      : null;

  const landedCost =
    factoryPriceEst !== null && shippingEst !== null && dutyCost !== null
      ? factoryPriceEst + shippingEst + dutyCost + brokerageFee
      : null;

  const marginBoostPct =
    landedCost !== null ? Math.max(0, ((currentPrice - landedCost) / currentPrice) * 100) : null;

  const notes: string[] = [];
  if (Array.isArray(parsed?.assumptions)) notes.push(...parsed.assumptions.map(String));
  if (Array.isArray(parsed?.caveats)) notes.push(...parsed.caveats.map(String));
  if (parsed?.duty_notes) notes.push(String(parsed.duty_notes));

  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("inquiries")
    .insert({
      email,
      image_url: args.imageUrl,
      current_price: currentPrice,
      status: "analyzed",
      hts_code: htsCode,
      duty_rate: dutyRate,
      factory_price_est: factoryPriceEst,
      shipping_est: shippingEst,
      brokerage_fee: brokerageFee,
      landed_cost: landedCost,
      margin_boost_pct: marginBoostPct,
      analysis_json: parsed ?? { raw },
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  const result: SnapshotResult = {
    inquiryId: data.id,
    htsCode,
    dutyRate,
    factoryPriceEst,
    shippingEst,
    brokerageFee,
    landedCost,
    marginBoostPct,
    notes: notes.slice(0, 8),
  };

  return result;
}

export async function requestProfessionalSourcing(inquiryId: string) {
  if (!inquiryId) throw new Error("Missing inquiryId");

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("inquiries")
    .update({ pro_requested: true, pro_requested_at: new Date().toISOString() })
    .eq("id", inquiryId);

  if (error) throw new Error(error.message);
  return { ok: true as const };
}
