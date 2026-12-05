import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, FileText, Landmark, LogOut, IdCard, UserRound } from "lucide-react";
import { account } from "@/lib/mock-data";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/app/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil — Bradesco Empresas e Negócios" },
      { name: "description", content: "Dados da empresa, da conta e opções do perfil." },
      { property: "og:title", content: "Perfil — Bradesco Empresas e Negócios" },
      { property: "og:description", content: "Dados da empresa, da conta e opções do perfil." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfileScreen,
});

function BrandSymbol({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 70 80" aria-hidden className={className} fill="none">
      <path
        d="M7 50C7 24 20 11 36 11s25 13 25 29c0 12-6 20-13 23"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 51c2 9 8 14 16 16" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" />
      <rect x="28.5" y="49" width="5" height="18" rx="2.5" fill="currentColor" />
      <rect x="35.5" y="49" width="5" height="18" rx="2.5" fill="currentColor" />
    </svg>
  );
}

const cards = [
  { label: "Dados pessoais", to: "/app/perfil", Icon: IdCard },
  { label: "Dados da empresa", to: "/app/perfil", Icon: FileText },
  { label: "Dados da conta", to: "/app/perfil", Icon: Landmark },
] as const;

const menu = [
  { label: "Falar com o Gerente", to: "/app/chat" },
  { label: "Sobre o App", to: "/app/privacidade" },
  { label: "Gerenciar dados e privacidade", to: "/app/privacidade" },
  { label: "Propostas da empresa", to: "/app/servicos" },
] as const;

function ProfileScreen() {
  const navigate = useNavigate();
  const session = useSession() as unknown as {
    signOut?: () => void;
    signout?: () => void;
    logout?: () => void;
  };

  const handleLogout = () => {
    const signOut = session.signOut ?? session.signout ?? session.logout;
    if (signOut) signOut();
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="min-h-full bg-background pb-24 text-foreground">
      <header className="relative overflow-hidden bg-[linear-gradient(160deg,#1e2a8f_0%,#16216b_100%)] px-5 pb-16 pt-[calc(0.9rem+env(safe-area-inset-top))] text-white">
        <div className="brand-arc -right-48 top-10 h-[420px] w-[420px]" aria-hidden />

        <div className="relative flex items-center gap-2">
          <BrandSymbol className="h-10 w-9 shrink-0 text-white" />
          <div className="leading-none">
            <p className="text-[19px] font-bold tracking-[-0.045em]">bradesco</p>
            <p className="mt-[3px] text-[10px] font-medium">empresas e negócios</p>
          </div>
        </div>

        <div className="relative mt-6 flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-md border border-white/60">
            <UserRound className="size-6" strokeWidth={1.6} aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="text-[21px] font-bold uppercase leading-[1.15] tracking-[-0.01em]">
              {account.holder}
            </h1>
            <p className="mt-2 break-words text-[13px] font-medium leading-snug">{account.company}</p>
            <p className="mt-1 text-[13px] font-medium leading-snug">CNPJ: {account.cnpj}</p>
          </div>
        </div>

        <div className="relative mt-5 h-px w-full bg-white/45" aria-hidden />
      </header>

      <main className="relative mx-auto -mt-10 w-full max-w-[430px] px-4">
        <section aria-label="Dados cadastrais" className="grid grid-cols-3 gap-2.5">
          {cards.map(({ label, to, Icon }) => (
            <Link
              key={label}
              to={to}
              className="flex min-h-[116px] flex-col justify-between rounded-lg border border-border bg-card p-3 shadow-[0_6px_18px_rgba(20,26,60,.16)] active:scale-[.985]"
            >
              <Icon className="size-6 text-primary-deep" strokeWidth={1.6} aria-hidden />
              <span className="text-[15px] font-medium leading-[1.2] text-foreground">{label}</span>
            </Link>
          ))}
        </section>

        <nav aria-label="Opções do perfil" className="mt-4 overflow-hidden rounded-lg border border-border bg-card">
          <ul className="divide-y divide-border">
            {menu.map(({ label, to }) => (
              <li key={label}>
                <Link
                  to={to}
                  className="flex min-h-[62px] items-center justify-between gap-3 px-5 py-3 text-[16px] font-medium leading-snug"
                >
                  <span className="min-w-0">{label}</span>
                  <ChevronRight className="size-5 shrink-0 text-[#1b3ee0]" strokeWidth={2.4} aria-hidden />
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[62px] w-full items-center justify-between gap-3 px-5 py-3 text-[16px] font-medium leading-snug text-destructive"
              >
                <span className="flex items-center gap-3">
                  <LogOut className="size-5" strokeWidth={2} aria-hidden />
                  Sair
                </span>
                <ChevronRight className="size-5 shrink-0" strokeWidth={2.4} aria-hidden />
              </button>
            </li>
          </ul>
        </nav>
      </main>
    </div>
  );
}
