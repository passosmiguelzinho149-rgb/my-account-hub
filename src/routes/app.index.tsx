import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Bell, ChevronRight, Eye, EyeOff, HelpCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import pixMulher from "@/assets/pix-mulher-enquadrada.webp.asset.json";
import { account, formatBRL } from "@/lib/mock-data";
import { useBank, useBalance } from "@/lib/bank";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { ServiceGlyph } from "@/components/app/ServiceGlyph";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [
    { title: "Início — Bradesco Empresas e Negócios" },
    { name: "description", content: "Saldo, resumo diário e serviços da sua conta empresarial." },
    { property: "og:title", content: "Início — Bradesco Empresas e Negócios" },
    { property: "og:description", content: "Saldo, resumo diário e serviços da sua conta empresarial." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: HomeScreen,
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

function HomeScreen() {
  const { transactions } = useBank();
  const balance = useBalance();
  const { balanceHidden, toggleBalance } = useSession();
  const [now, setNow] = useState(() => new Date());
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const today = now.toDateString();
  const dayTx = transactions.filter((t) => t.status === "Concluído" && new Date(t.createdAt).toDateString() === today);
  const inflow = dayTx.filter((t) => t.kind === "in").reduce((sum, t) => sum + t.amount, 0);
  const outflow = dayTx.filter((t) => t.kind === "out").reduce((sum, t) => sum + t.amount, 0);
  const hiddenValue = "R$ ••••••••";

  const refreshHome = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setPullDistance(54);
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    setNow(new Date());
    setRefreshing(false);
    setPullDistance(0);
  };
  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 0 && !refreshing) touchStartY.current = event.touches[0]?.clientY ?? null;
  };
  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartY.current === null || window.scrollY > 0 || refreshing) return;
    const distance = (event.touches[0]?.clientY ?? touchStartY.current) - touchStartY.current;
    if (distance > 0) setPullDistance(Math.min(82, distance * 0.48));
  };
  const handleTouchEnd = () => {
    const shouldRefresh = pullDistance >= 52;
    touchStartY.current = null;
    if (shouldRefresh) void refreshHome();
    else setPullDistance(0);
  };

  const shortcuts = [
    { label: "Pix", to: "/app/pix", slug: "pix" },
    { label: "Transferir por Pix", to: "/app/pix/enviar", slug: "pix" },
    { label: "Pagar boleto", to: "/app/pagamentos", slug: "pagamentos" },
    { label: "Cartões", to: "/app/cartoes", slug: "cartoes" },
    { label: "Linhas de Crédito", to: "/app/credito", slug: "linhas-de-credito" },
    { label: "Open Finance", to: "/app/open-finance", slug: "open-finance" },
  ] as const;

  return (
    <div className="relative min-h-full bg-background text-foreground" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onTouchCancel={handleTouchEnd}>
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-0 z-50 flex justify-center overflow-hidden transition-[height] duration-150" style={{ height: `${pullDistance}px` }}>
        <div className="mt-2 flex h-9 items-center gap-2 rounded-full bg-card px-3 text-xs font-semibold text-primary shadow-md">
          <span className={refreshing ? "animate-spin" : ""}>↻</span>
          {refreshing ? "Atualizando..." : pullDistance >= 52 ? "Solte para atualizar" : "Puxe para atualizar"}
        </div>
      </div>

      <div className="transition-transform duration-150" style={{ transform: `translateY(${refreshing ? 54 : pullDistance}px)` }}>
        <header className="relative overflow-hidden bg-[linear-gradient(179deg,#0e1a5e_0%,#1f2479_26%,#472189_48%,#7d1858_70%,#a80f40_86%,#c40834_100%)] px-5 pb-16 pt-[calc(0.9rem+env(safe-area-inset-top))] text-white">
          <div className="brand-arc -right-52 top-[48%] h-[560px] w-[560px]" aria-hidden />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BrandSymbol className="h-9 w-8 shrink-0 text-white" />
              <div className="leading-none">
                <p className="text-[20px] font-bold tracking-[-0.05em]">bradesco</p>
                <p className="mt-[3px] text-[10px] font-medium">empresas e negócios</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/app/servicos" aria-label="Ajuda" className="grid size-10 place-items-center rounded-lg border border-white/80">
                <HelpCircle className="size-[22px]" strokeWidth={1.7} aria-hidden />
              </Link>
              <Link to="/app/notificacoes" aria-label="Notificações" className="relative grid size-10 place-items-center">
                <Bell className="size-[26px]" strokeWidth={1.7} aria-hidden />
                <span className="absolute right-0 top-0 grid min-w-[19px] place-items-center rounded-full bg-[#e4002b] px-1 text-[11px] font-bold leading-[18px] text-white shadow">
                  9
                </span>
              </Link>
            </div>
          </div>

          <div className="relative mt-5">
            <h1 className="text-[21px] font-bold uppercase leading-[1.2] tracking-[-0.02em]">Olá, {account.holder}</h1>
            <p className="mt-2 text-[13px] font-medium leading-snug">{account.company}</p>
            <p className="mt-1 text-[13px] font-medium leading-snug">CNPJ: {account.cnpj}</p>

            <section aria-label="Saldo da conta" className="mt-5 rounded-lg border border-white/25 bg-white/20 px-4 py-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-bank-label font-semibold">
                <span>Agência: {account.branch}</span>
                <span>Conta: {account.number}</span>
              </div>
              <p className="mt-4 text-bank-label font-medium">Saldo disponível</p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
                <div className="flex min-w-0 items-center gap-2">
                  <p className="break-words text-bank-amount font-bold tabular-nums">{balanceHidden ? hiddenValue : formatBRL(balance)}</p>
                  <Button variant="ghost" size="icon" onClick={toggleBalance} aria-label={balanceHidden ? "Mostrar saldo" : "Ocultar saldo"} aria-pressed={balanceHidden} className="size-8 shrink-0 text-inherit hover:bg-white/10 hover:text-inherit">
                    {balanceHidden ? <EyeOff className="size-5" strokeWidth={1.7} /> : <Eye className="size-5" strokeWidth={1.7} />}
                  </Button>
                </div>
                <Link to="/app/saldo" className="shrink-0 text-[15px] font-semibold underline underline-offset-4">Ver detalhes</Link>
              </div>
            </section>
          </div>
        </header>

        <main className="relative mx-auto -mt-8 w-full max-w-[430px] rounded-t-[22px] bg-background px-4 pb-10 pt-5">
          <section className="rounded-lg bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-bold">Resumo diário</h2>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums text-muted-foreground">{now.toLocaleDateString("pt-BR")}</span>
            </div>
            <dl className="mt-4 grid grid-cols-2 divide-x divide-border">
              <div className="min-w-0 pr-3">
                <dt className="flex items-center gap-2 text-[15px] text-muted-foreground">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e7f6ee]"><ArrowUp className="size-4 text-income" strokeWidth={2.2} /></span>Entradas
                </dt>
                <dd className="mt-2 break-words text-[15px] font-bold leading-tight tabular-nums">{balanceHidden ? hiddenValue : formatBRL(inflow)}</dd>
              </div>
              <div className="min-w-0 pl-3">
                <dt className="flex items-center gap-2 text-[15px] text-muted-foreground">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#fdeaea]"><ArrowDown className="size-4 text-destructive" strokeWidth={2.2} /></span>Saídas
                </dt>
                <dd className="mt-2 break-words text-[15px] font-bold leading-tight tabular-nums">{balanceHidden ? hiddenValue : formatBRL(outflow)}</dd>
              </div>
            </dl>
          </section>

          <Link to="/app/extrato" className="mt-3 inline-flex items-center gap-1 text-[15px] font-bold text-link underline underline-offset-4">
            Consultar extrato <ChevronRight className="size-5" strokeWidth={2.4} />
          </Link>

          <section aria-label="Soluções para sua empresa" className="mt-4">
            <h2 className="mb-3 text-[17px] font-bold text-primary-deep">Soluções para sua empresa</h2>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link to="/app/pix" className="flex min-h-[112px] w-[92%] shrink-0 snap-start items-stretch overflow-hidden rounded-lg bg-card shadow-card">
                <img src={pixMulher.url} alt="Pessoa utilizando o Pix" width={314} height={217} className="h-auto w-[104px] shrink-0 bg-muted object-cover object-center" loading="e ager" />
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3">
                  <span className="text-[17px] font-bold leading-tight text-foreground">Pix</span>
                  <span className="text-[14px] leading-snug text-foreground">Pague, receba e transfira a qualquer hora do dia.</span>
                </div>
              </Link>
              <Link to="/app/servicos" className="flex min-h-[112px] w-[92%] shrink-0 snap-start flex-col justify-center gap-1 rounded-lg bg-primary p-4 text-primary-foreground">
                <span className="text-[17px] font-bold leading-tight">Serviços da conta</span>
                <span className="text-[14px] leading-snug">Tudo o que o seu negócio precisa em um só lugar.</span>
              </Link>
            </div>
          </section>

          <section aria-label="Acesso rápido" className="mt-5">
            <h2 className="mb-3 text-[17px] font-bold text-primary-deep">Acesso rápido</h2>
            <div className="grid grid-cols-3 gap-3">
              {shortcuts.map(({ label, to, slug }) => (
                <Link key={label} to={to} className="flex min-h-[92px] flex-col items-center justify-start gap-2 rounded-lg border border-border bg-card px-2 py-3 text-center shadow-[0_1px_2px_rgba(28,28,34,.05)]">
                  <ServiceGlyph slug={slug} className="size-9" />
                  <span className="text-[12px] font-medium leading-tight text-foreground">{label}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="mt-5 rounded-lg bg-brand-navy p-4 text-white">
            <p className="text-[17px] font-bold leading-snug">Precisou equilibrar as contas?</p>
            <p className="mt-1 text-[14px] leading-snug text-white/90">Confira as condições de renegociação de acordo com a necessidade do seu negócio.</p>
          </section>
        </main>
      </div>
    </div>
  );
}
