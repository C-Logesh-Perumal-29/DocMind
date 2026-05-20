import { IosChevronRight20Regular } from "@fluentui/react-icons";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { cn } from "../../lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }): JSX.Element {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex flex-wrap items-center gap-1 text-sm text-muted-foreground", className)}>
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        const inner: ReactNode =
          item.href && !isLast ? (
            <Link to={item.href} className="hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span className={isLast ? "font-medium text-foreground" : undefined}>{item.label}</span>
          );
        return (
          <Fragment key={`${item.label}-${i}`}>
            {i > 0 ? <IosChevronRight20Regular className="h-4 w-4 shrink-0 opacity-60" aria-hidden /> : null}
            {inner}
          </Fragment>
        );
      })}
    </nav>
  );
}
