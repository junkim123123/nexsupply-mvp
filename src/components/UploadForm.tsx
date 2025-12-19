"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { supabase } from "@/lib/supabase";
import { analyzeSnapshot, requestProfessionalSourcing } from "@/app/actions";
import { getLemonCheckoutUrl } from "@/lib/lemonsqueezy";

type Result = Awaited<ReturnType<typeof analyzeSnapshot>>;

function formatMoney(n: number | null) {
  if (n === null || !Number.isFinite(n)) return "–";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default function UploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [price, setPrice] = useState<string>("");
  const [email, setEmail] = useState<string>("");

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<Result | null>(null);

  const [waitlistDone, setWaitlistDone] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const canAnalyze = useMemo(() => {
    const n = Number(price);
    return Boolean(file) && Number.isFinite(n) && n > 0;
  }, [file, price]);

  async function uploadToSupabaseStorage(f: File) {
    const maxBytes = 10 * 1024 * 1024;
    if (f.size > maxBytes) throw new Error("Please upload an image under 10MB");

    const ext = (f.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage.from("product-images").upload(path, f, {
      cacheControl: "3600",
      upsert: false,
    });

    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    if (!data?.publicUrl) throw new Error("Could not generate public URL");

    return data.publicUrl;
  }

  function onAnalyzeClick() {
    setErrorMsg(null);
    setResult(null);
    setWaitlistDone(false);

    if (!canAnalyze) {
      setErrorMsg("Add a product photo and your current wholesale price first.");
      return;
    }
    setShowEmailModal(true);
  }

  function onRunAnalysis() {
    setErrorMsg(null);

    const n = Number(price);
    if (!file || !Number.isFinite(n) || n <= 0) return;

    if (!email.trim().includes("@")) {
      setErrorMsg("Please enter a valid email.");
      return;
    }

    setShowEmailModal(false);

    startTransition(async () => {
      try {
        const publicUrl = await uploadToSupabaseStorage(file);

        const res = await analyzeSnapshot({
          imageUrl: publicUrl,
          currentWholesalePrice: n,
          email: email.trim(),
        });

        setResult(res);
      } catch (e) {
        setErrorMsg(e instanceof Error ? e.message : "Something went wrong");
      }
    });
  }

  function onRequestPro() {
    if (!result?.inquiryId) return;

    startTransition(async () => {
      try {
        await requestProfessionalSourcing(result.inquiryId);
        setWaitlistDone(true);
      } catch (e) {
        setErrorMsg(e instanceof Error ? e.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="w-full max-w-xl">
      <div className="rounded-xl bg-white shadow-sm ring-1 ring-black/5 p-6">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-slate-900">Get Your Free Landed Cost Snapshot</h2>
          <p className="text-sm text-slate-600">
            Upload a product photo and your current wholesale price. We will estimate HTS, duty, and landed cost.
          </p>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="product-image" className="block text-sm font-medium text-slate-800">Upload Product Photo</label>
            <input
              id="product-image"
              type="file"
              accept="image/*"
              className="mt-2 block w-full text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-medium file:text-slate-800 hover:file:bg-slate-200"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
              }}
            />
            {previewUrl ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
                <img src={previewUrl} alt="Preview" className="w-full h-56 object-cover" />
              </div>
            ) : null}
          </div>

          <div>
            <label htmlFor="current-price" className="block text-sm font-medium text-slate-800">Current Wholesale Price ($)</label>
            <input
              id="current-price"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="19.99"
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            onClick={onAnalyzeClick}
            disabled={isPending || !canAnalyze}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {isPending ? "Working..." : "Analyze"}
          </button>

          {errorMsg ? (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errorMsg}</div>
          ) : null}
        </div>
      </div>

      {result ? (
        <div className="mt-6 rounded-xl bg-white shadow-sm ring-1 ring-black/5 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Snapshot Results</h3>
              <p className="text-sm text-slate-600">
                Estimates only. Always confirm duty rates in the USITC HTS and CBP guidance, and Section 301 status on USTR.
              </p>
            </div>
            <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
              {result.marginBoostPct === null ? "–" : `${result.marginBoostPct.toFixed(1)}%`} margin boost
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Current wholesale</div>
              <div className="text-base font-semibold text-slate-900">
                {formatMoney(Number(price))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Estimated landed cost</div>
              <div className="text-base font-semibold text-slate-900">{formatMoney(result.landedCost)}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">HTS code</div>
              <div className="text-sm font-semibold text-slate-900">{result.htsCode ?? "–"}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Duty rate</div>
              <div className="text-sm font-semibold text-slate-900">
                {result.dutyRate === null ? "–" : `${result.dutyRate}%`}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Factory price est</div>
              <div className="text-sm font-semibold text-slate-900">{formatMoney(result.factoryPriceEst)}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Shipping est</div>
              <div className="text-sm font-semibold text-slate-900">{formatMoney(result.shippingEst)}</div>
            </div>
          </div>

          {result.notes.length ? (
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs font-semibold text-slate-700">Assumptions and caveats</div>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-600 space-y-1">
                {result.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-lg border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-900">Need the actual factory links</div>
              <div className="text-sm text-slate-600">Coming soon. Join the waitlist for the $49 pro request.</div>
            </div>
            <button
              onClick={onRequestPro}
              disabled={isPending || waitlistDone}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {waitlistDone ? "Requested" : "Request Professional Sourcing ($49)"}
            </button>
          </div>

          {getLemonCheckoutUrl() ? (
            <a
              href={getLemonCheckoutUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Get Full Report
            </a>
          ) : null}

          <div className="mt-4 text-xs text-slate-500">
            Disclaimer: Estimates are based on AI analysis and current US tariff data. Official customs duties may vary. Consult a licensed customs broker for final clearance.
          </div>
        </div>
      ) : null}

      {showEmailModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl ring-1 ring-black/10 p-6">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-slate-900">Where should we send your snapshot</h3>
              <p className="text-sm text-slate-600">We will email the full breakdown and updates.</p>
            </div>

            <div className="mt-4">
              <label htmlFor="email-input" className="block text-sm font-medium text-slate-800">Email</label>
              <input
                id="email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onRunAnalysis();
                  }
                }}
              />
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setShowEmailModal(false)}
                className="flex-1 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={onRunAnalysis}
                disabled={isPending}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {isPending ? "Working..." : "Continue"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
