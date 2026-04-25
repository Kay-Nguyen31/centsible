import { Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  Receipt,
  FolderOpen,
  PiggyBank,
  User,
  Users,
  LogOut,
  Menu,
} from "lucide-react";
import { cn } from "~/lib/utils";
import { Button } from "./ui/button";

const navItems = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/transactions", label: "Giao dịch", icon: Receipt },
  { href: "/categories", label: "Danh mục", icon: FolderOpen },
  { href: "/budget", label: "Ngân sách", icon: PiggyBank },
  { href: "/group-chat", label: "Chat nhóm", icon: Users },
  { href: "/profile", label: "Hồ sơ", icon: User },
];

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const location = useLocation();

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-white">
      <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500">
          <PiggyBank className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold">Finance</span>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <Button
          variant="ghost"
          className="w-full justify-start text-slate-400 hover:bg-slate-800/50 hover:text-white"
        >
          <LogOut className="h-5 w-5" />
          Đăng xuất
        </Button>
      </div>
    </div>
  );
}