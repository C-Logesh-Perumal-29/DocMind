import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from "../../lib/utils";
export function Spinner({ className }) {
    return (_jsx("div", { className: cn("h-5 w-5 animate-spin rounded-full border-2 border-muted border-t-primary", className), role: "status", "aria-label": "Loading" }));
}
