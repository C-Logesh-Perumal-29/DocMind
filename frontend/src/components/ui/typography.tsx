import { type HTMLAttributes } from "react";

import { cn } from "../../lib/utils";

export function H1({ className, ...props }: HTMLAttributes<HTMLHeadingElement>): JSX.Element {
  return <h1 className={cn("scroll-m-20 text-3xl font-bold tracking-tight", className)} {...props} />;
}

export function H2({ className, ...props }: HTMLAttributes<HTMLHeadingElement>): JSX.Element {
  return <h2 className={cn("scroll-m-20 border-b pb-2 text-2xl font-semibold tracking-tight first:mt-0", className)} {...props} />;
}

export function Muted({ className, ...props }: HTMLAttributes<HTMLParagraphElement>): JSX.Element {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}
