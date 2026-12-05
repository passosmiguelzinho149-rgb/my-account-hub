import { Link } from "@tanstack/react-router";
import { CircleDollarSign, House, MessageCircle, UserRound } from "lucide-react";

const items = [
  { to: "/app", label: "Início", Icon: House, exact: true },
  { to: "/app/chat", label: "Chat", Icon: MessageCircle, exact: false },
  { to: "/app/servicos", label: "Serviços", Icon: CircleDollarSign, exact: false },
  { to: "/app/perfil", label: "Perfil", Icon: UserRound, exact: false },
] as const;

export function BottomNav() {
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-50 flex flex-col border-t border-border bg-white/97 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(28,28,34,.06)] backdrop-blur-xl">
      <ul className="mx-auto grid h-[54px] w-full max-w-[430px] grid-cols-4 px-4">
        {items.map(({ to, label, Icon, exact }) => (
          <li key={label} className="flex justify-center">
            <Link
              to={to}
              activeOptions={{ exact }}
              className="group relative flex h-[54px] w-[66px] min-w-0 flex-col items-center justify-center gap-1 text-[#5f5f6b] transition-all duration-150 active:scale-[.96] data-[status=active]:font-semibold data-[status=active]:text-primary-deep"
            >
              <span className="absolute top-0 h-[3px] w-9 scale-x-0 rounded-b-full bg-primary-deep transition-transform group-data-[status=active]:scale-x-100" aria-hidden />
              <Icon className="size-[22px] transition-transform duration-150 group-data-[status=active]:scale-105" strokeWidth={1.7} aria-hidden />
              <span className="text-[10px] leading-tight">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="h-1" aria-hidden />
    </nav>
  );
}
