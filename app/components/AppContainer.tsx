import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

export function AppContainer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-full max-w-md mx-auto bg-slate-50 shadow-2xl min-h-screen flex flex-col relative", className)}>
      {children}
    </div>
  );
}