import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  ChevronRight,
  FileText,
  Info,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { account } from "@/lib/mock-data";
import { useSession } from "@/lib/session";
import { SubHeader } from "@/components/app/SubHeader";

export const Route = createFileRoute("/app/perfil")({
  head: () => ({ meta: [
    { title: "Perfil — Bradesco Empresas e Negócios" },
    { name: "description", content: "Dados da empresa, da conta e privacidade." },
    { property: "og:title", content: "Perfil — Bradesco Empresas e Negócios" },
    { property: "og:description", content: "Dados da empresa, da conta e privacidade." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProfileScreen,
});

const rows = [
  { label: "Dados da empresa", to: "/app/conta/$slug", slug: "dados-empresa", Icon: Building2 },
  { label: "Dados da conta", to: "/app/conta/$slug", slug: "dados-conta", Icon: FileText },
  { label: "Gerenciar dados e privacidade", to: "/app/privacidade", slug: undefined, Icon: ShieldCheck },
  { label: "Segurança", to: "/app/seguranca", slug: undefined, Icon: UserRound },
  { label: "Sobre o App", to: "/app/chat", slug: undefined, Icon: Info },
] as const;

function ProfileScreen() {
  const { signOut } = useSession();
  const navigate = useNavigate();

  const leave = () => {
    signOut();
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="min-h-full bg-background">
      <SubHeader title="Perfil" compactActions>
        <div className="relative flex items-center gap-3 px-5 pb-16 pt-1">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/20 text-2xl font-bold uppercase text-white">
            {account.holder.slice(0, 1)}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[19px] font-bold uppercase tracking-[-0.02em] text-white">{account.holder}</p>
            <p className="mt-1 truncate text-[13px] font-medium text-white/90">{account.company}</p>
            <p className="mt-0.5 truncate text-[13px] font-medium text-white/90">CNPJ: {account.cnpj}</p>
          </div>
        </div>
      </SubHeader>

      <main className="relative mx-auto -mt-10 w-full max-w-[430px] px-4 pb-10">
        <section className="overflow-hidden rounded-lg bg-card shadow-card">
          <div className="divide-y divide-border">
            {rows.map(({ label, to, slug, Icon }) => (
              <Link
                key={label}
                to={to}
                params={slug ? { slug } : undefined}
                className="flex min-h-[58px] items-center gap-3 px-4 py-3 active:bg-muted"
              >
                <Icon className="size-[22px] shrink-0 text-icon-ink" strokeWidth={1.7} aria-hidden />
                <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-foreground">{label}</span>
                <ChevronRight className="size-5 shrink-0 text-link" strokeWidth={2.2} aria-hidden />
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-3 overflow-hidden rounded-lg bg-card shadow-card">
          <button
            type="button"
            onClick={leave}
            className="flex min-h-[58px] w-full items-center gap-3 px-4 py-3 text-left active:bg-muted"
          >
            <LogOut className="size-[22px] shrink-0 text-brand-red" strokeWidth={1.9} aria-hidden />
            <span className="min-w-0 flex-1 text-[15px] font-semibold text-brand-red">Sair</span>
            <ChevronRight className="size-5 shrink-0 text-brand-red" strokeWidth={2.2} aria-hidden />
          </button>
        </section>

        <p className="mt-5 text-center text-[11px] text-muted-foreground">Bradesco Empresas e Negócios · versão 1.0</p>
      </main>
    </div>
  );
}
