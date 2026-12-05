import { Bell, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useUnreadCount } from "@/lib/bank";

export function BrandHeader({ children }: { children?: ReactNode }) {
  const unreadCount = useUnreadCount();
  return (
    <header className="bg-brand-gradient text-primary-foreground">
      <div className="mobile-safe-top flex items-center justify-between gap-3 px-5 pb-4 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <img src="/bradesco-symbol-white.svg" alt="" aria-hidden className="h-7 w-7 shrink-0 object-contain" />
          <span className="min-w-0 leading-none">
            <span className="block truncate text-[19px] font-bold tracking-[-0.045em] text-white">bradesco</span>
            <span className="mt-1 block truncate text-[10px] font-medium leading-none text-white/90">empresas e negócios</span>
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Link to="/app/chat" aria-label="Ajuda" className="grid size-10 place-items-center rounded-full transition-colors hover:bg-white/10">
            <span className="grid size-7 place-items-center rounded-[6px] border-[1.6px] border-white/90">
              <CircleHelp className="size-5" strokeWidth={1.6} />
            </span>
          </Link>
          <Link to="/app/notificacoes" aria-label="Notificações" className="relative grid size-10 place-items-center rounded-full transition-colors hover:bg-white/10">
            <Bell className="size-6" strokeWidth={1.7} />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[8px] font-bold text-brand-red ring-2 ring-primary">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>
      {children}
    </header>
  );
}
