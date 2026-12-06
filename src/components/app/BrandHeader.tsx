import { Bell, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useUnreadCount } from "@/lib/bank";

export function BrandHeader({ children }: { children?: ReactNode }) {
  const unreadCount = useUnreadCount();
  return (
    <header className="relative overflow-hidden bg-brand-gradient text-white">
      <img src="/bradesco-symbol-white.png" alt="" aria-hidden className="brand-watermark -right-14 -top-6 h-56 w-56 object-contain" />
      <div className="mobile-safe-top relative flex items-center justify-between gap-3 px-5 pb-4 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <img src="/bradesco-symbol-white.png" alt="" aria-hidden className="h-6 w-auto shrink-0 object-contain" />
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
              <span className="absolute right-1 top-1 grid min-h-[17px] min-w-[17px] place-items-center rounded-full bg-brand-red px-1 text-[9px] font-bold text-white">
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
