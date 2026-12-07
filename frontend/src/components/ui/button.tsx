import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonStyles = cva("inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-50", {
  variants: { variant: { default: "bg-blue-600 text-white hover:bg-blue-700", outline: "border bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800", ghost: "hover:bg-slate-100 dark:hover:bg-slate-800" }, size: { default: "h-10 px-4 py-2", sm: "h-9 px-3", icon: "size-10" } },
  defaultVariants: { variant: "default", size: "default" },
});

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonStyles({ variant, size, className }))} {...props} />;
}
