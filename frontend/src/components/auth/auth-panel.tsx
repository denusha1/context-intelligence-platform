import Link from "next/link";
import type { ReactNode } from "react";
import { Layers3 } from "lucide-react";

export function AuthPanel({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-3 text-sm font-semibold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white"><Layers3 size={19} /></span>
          <span>Context Intelligence <span className="text-blue-600">Platform</span></span>
        </Link>
        <section className="rounded-2xl border bg-white p-7 shadow-xl shadow-slate-200/50 dark:bg-slate-900 dark:shadow-black/20 sm:p-9">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>
          <div className="mt-7">{children}</div>
        </section>
        <p className="mt-6 text-center text-xs text-slate-500">Secure account access powered by Supabase Auth</p>
      </div>
    </main>
  );
}
