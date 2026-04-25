import { Plus } from "lucide-react";
import { cn } from "~/lib/utils";

export function FAB({ onClick }: { onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed right-4 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30 transition-transform hover:scale-105 active:scale-95"
    >
      <Plus className="h-6 w-6" />
    </button>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  trend,
  trendUp,
  color = "emerald"
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  color?: "emerald" | "red" | "blue" | "amber" | "purple";
}) {
  const colors = {
    emerald: "from-emerald-50 to-emerald-100 border-emerald-200",
    red: "from-red-50 to-red-100 border-red-200",
    blue: "from-blue-50 to-blue-100 border-blue-200",
    amber: "from-amber-50 to-amber-100 border-amber-200",
    purple: "from-purple-50 to-purple-100 border-purple-200",
  };
  const iconColors = {
    emerald: "bg-emerald-500 text-white",
    red: "bg-red-500 text-white",
    blue: "bg-blue-500 text-white",
    amber: "bg-amber-500 text-white",
    purple: "bg-purple-500 text-white",
  };

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-gradient-to-br p-4", colors[color])}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-600">{label}</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
          {trend && (
            <p className={cn("mt-1 text-xs font-medium", trendUp ? "text-emerald-600" : "text-red-600")}>
              {trendUp ? "↑" : "↓"} {trend}
            </p>
          )}
        </div>
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", iconColors[color])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-1 py-3">
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
      {action}
    </div>
  );
}

export function QuickAction({
  icon: Icon,
  label,
  onClick,
  color = "emerald"
}: {
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
  color?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 rounded-xl bg-slate-50 p-3 transition-all hover:bg-slate-100 active:scale-95"
    >
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color} text-white`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-xs font-medium text-slate-700">{label}</span>
    </button>
  );
}