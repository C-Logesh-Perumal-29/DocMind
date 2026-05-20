import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { IosChevronRight20Regular } from "@fluentui/react-icons";
import { Fragment } from "react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";
export function Breadcrumb({ items, className }) {
    return (_jsx("nav", { "aria-label": "Breadcrumb", className: cn("flex flex-wrap items-center gap-1 text-sm text-muted-foreground", className), children: items.map((item, i) => {
            const isLast = i === items.length - 1;
            const inner = item.href && !isLast ? (_jsx(Link, { to: item.href, className: "hover:text-foreground", children: item.label })) : (_jsx("span", { className: isLast ? "font-medium text-foreground" : undefined, children: item.label }));
            return (_jsxs(Fragment, { children: [i > 0 ? _jsx(IosChevronRight20Regular, { className: "h-4 w-4 shrink-0 opacity-60", "aria-hidden": true }) : null, inner] }, `${item.label}-${i}`));
        }) }));
}
