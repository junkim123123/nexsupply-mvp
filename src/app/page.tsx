import UploadForm from "@/components/UploadForm";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F9FAFB]">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="space-y-5">
            <div className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Free Snapshot for US FBA and DTC sellers
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900">
              Triple Your Margins. Source Directly from Asian Factories.
            </h1>
            <p className="text-base text-slate-600">
              Stop paying wholesale markups. Get an instant AI powered landed cost snapshot, including HTS, duty, and shipping assumptions.
            </p>
            <div className="text-sm text-slate-500">
              Brokerage fee is modeled as $15. Duty rates are estimates and must be validated in the HTS and CBP guidance.
            </div>
          </div>

          <div className="lg:justify-self-end">
            <UploadForm />
          </div>
        </div>
      </div>
    </main>
  );
}
