"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  updatePasswordAction,
} from "@/lib/auth/actions";
import type { AuthActionState } from "@/lib/auth/types";

function Feedback({ state }: { state: AuthActionState }) {
  if (state.error) {
    return <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200" role="alert">{state.error}</p>;
  }
  if (state.message) {
    return <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" role="status">{state.message}</p>;
  }
  return null;
}

function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button
      className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
      type="submit"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

const inputClass = "mt-1.5 h-11 w-full rounded-lg border bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:bg-slate-950 dark:focus:ring-blue-950";
const labelClass = "block text-sm font-medium";

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <label className={labelClass}>Full name <span className="font-normal text-slate-500">(optional)</span>
        <input className={inputClass} name="fullName" type="text" autoComplete="name" maxLength={160} />
      </label>
      <label className={labelClass}>Work email
        <input className={inputClass} name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      <label className={labelClass}>Password
        <input className={inputClass} name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
        <span className="mt-1 block text-xs font-normal text-slate-500">12–128 characters, with uppercase, lowercase, and a number.</span>
      </label>
      <label className={labelClass}>Confirm password
        <input className={inputClass} name="passwordConfirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
      </label>
      <SubmitButton pending={pending}>Create account</SubmitButton>
      <p className="pt-2 text-center text-sm text-slate-600 dark:text-slate-300">Already have an account? <Link className="font-medium text-blue-600 hover:underline" href="/login">Sign in</Link></p>
    </form>
  );
}

export function LoginForm({ next = "/app" }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <input type="hidden" name="next" value={next} />
      <label className={labelClass}>Work email
        <input className={inputClass} name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      <label className={labelClass}>Password
        <input className={inputClass} name="password" type="password" autoComplete="current-password" required maxLength={128} />
      </label>
      <div className="-mt-1 flex justify-end"><Link className="text-sm font-medium text-blue-600 hover:underline" href="/forgot-password">Forgot password?</Link></div>
      <SubmitButton pending={pending}>Sign in</SubmitButton>
      <p className="pt-2 text-center text-sm text-slate-600 dark:text-slate-300">New to CIP? <Link className="font-medium text-blue-600 hover:underline" href="/register">Create an account</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <label className={labelClass}>Work email
        <input className={inputClass} name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      <SubmitButton pending={pending}>Send reset link</SubmitButton>
      <p className="pt-2 text-center text-sm"><Link className="font-medium text-blue-600 hover:underline" href="/login">Back to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <label className={labelClass}>New password
        <input className={inputClass} name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
        <span className="mt-1 block text-xs font-normal text-slate-500">12–128 characters, with uppercase, lowercase, and a number.</span>
      </label>
      <label className={labelClass}>Confirm new password
        <input className={inputClass} name="passwordConfirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
      </label>
      <SubmitButton pending={pending}>Update password</SubmitButton>
    </form>
  );
}
