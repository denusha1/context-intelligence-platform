"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="grid min-h-screen place-items-center p-6"><div className="max-w-md text-center"><h1 className="text-2xl font-semibold">Something went wrong</h1><p className="mt-2 text-slate-600">The page could not be loaded. Please try again.</p><button className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-white" onClick={() => reset()}>Try again</button></div></main>;
}
