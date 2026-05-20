import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef } from "react";
import { cn } from "../../lib/utils";
export const Input = forwardRef(({ className, type, ...props }, ref) => {
    return (_jsx("input", { type: type, className: cn("flex h-10 w-full rounded-xl border px-3 py-2 text-sm text-foreground shadow-soft ring-offset-background premium-transition file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground/90 hover:shadow-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:shadow-glow disabled:cursor-not-allowed disabled:opacity-50", "border-[color:var(--input-border)] bg-[color:var(--input-surface)] hover:border-[color:var(--input-border-hover)] hover:bg-[color:var(--input-surface-hover)]", className), ref: ref, ...props }));
});
Input.displayName = "Input";
