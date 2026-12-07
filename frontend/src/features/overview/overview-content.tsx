import { ArrowUpRight, Boxes, Github, Layers3, ShieldCheck } from "lucide-react";

const capabilities = [
  { icon: Boxes, label: "Connected knowledge", detail: "A foundation for your team's engineering context." },
  { icon: Layers3, label: "Modular by design", detail: "Independent web and API layers, ready to grow." },
  { icon: ShieldCheck, label: "Evidence first", detail: "Built for trustworthy, source-grounded intelligence." },
];

export function OverviewContent() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8 sm:px-10">
      <header className="flex items-center justify-between">
        <a href="#home" className="flex items-center gap-3 font-semibold tracking-tight" aria-label="CIP home">
          <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white"><Layers3 size={19} /></span>
          <span>Context Intelligence <span className="text-blue-600">Platform</span></span>
        </a>
        <span className="rounded-full border bg-white/70 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-300">Foundation preview</span>
      </header>

      <section id="home" className="grid flex-1 items-center gap-14 py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
            <span className="size-2 rounded-full bg-emerald-500" /> Engineering knowledge, connected
          </p>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl">
            Make your team&apos;s context <span className="text-blue-600">work together.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-300">
            A home for the knowledge spread across code, projects, and documentation—built to help engineering teams see the full picture.
          </p>
          <a href="/docs" className="mt-9 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            Explore API foundation <ArrowUpRight size={17} />
          </a>
        </div>

        <div className="rounded-2xl border bg-white p-3 shadow-xl shadow-slate-200/60 dark:bg-slate-900 dark:shadow-black/20">
          <div className="rounded-xl bg-slate-50 p-6 dark:bg-slate-950">
            <div className="flex items-center justify-between border-b pb-5">
              <div><p className="text-sm font-semibold">Your context, connected</p><p className="mt-1 text-xs text-slate-500">A clear foundation for what comes next</p></div>
              <span className="rounded-lg border bg-white p-2 text-slate-500 dark:bg-slate-900"><Github size={18} /></span>
            </div>
            <div className="mt-5 space-y-3">
              {capabilities.map(({ icon: Icon, label, detail }, index) => (
                <div key={label} className="flex items-center gap-4 rounded-xl border bg-white p-4 dark:bg-slate-900">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${index === 0 ? "bg-blue-50 text-blue-600 dark:bg-blue-950" : index === 1 ? "bg-violet-50 text-violet-600 dark:bg-violet-950" : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950"}`}><Icon size={19} /></span>
                  <div><p className="text-sm font-medium">{label}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <footer className="flex justify-between border-t py-5 text-xs text-slate-500"><span>Context Intelligence Platform</span><span>Built for engineering teams</span></footer>
    </main>
  );
}
