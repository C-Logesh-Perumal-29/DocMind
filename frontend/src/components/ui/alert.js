import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from "../../lib/utils";
export function Alert({ className, ...props }) {
    return (_jsx("div", { role: "alert", className: cn("relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground", className), ...props }));
}
export function AlertTitle({ className, ...props }) {
    return _jsx("h5", { className: cn("mb-1 font-medium leading-none tracking-tight", className), ...props });
}
export function AlertDescription({ className, ...props }) {
    return _jsx("div", { className: cn("text-sm [&_p]:leading-relaxed", className), ...props });
}
