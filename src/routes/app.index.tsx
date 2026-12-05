import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Bell, ChevronRight, CircleHelp, Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import pixMulher from "@/assets/pix-mulher-enquadrada.webp.asset.json";
import { account, formatBRL } from "@/lib/mock-data";
import { useBank, useBalance } from "@/lib/bank";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { QuickAccessRail } from "@/components/app/QuickAccessRail";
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
    { label: "Transferir por Pix", to: "/app/transferencias", slug: "transferencias" },
    { label: "Ler código de barras", to: "/app/pagamentos", slug: "pagamentos" },
    { label: "Pagar QR Code", to: "/app/pix/receber", slug: "buscador" },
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
        <header className="bg-primary text-primary-foreground">
          <div className="mobile-safe-top flex items-center justify-between gap-3 px-5 pb-4 pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <img src="/bradesco-symbol.svg?v=white-1" alt="" aria-hidden className="h-7 w-7 shrink-0 object-contain" />
              <div className="min-w-0 leading-none">
                <span className="block truncate text-[19px] font-bold tracking-[-0.05em]">bradesco</span>
                <span className="mt-1 block truncate text-[10px] font-medium leading-none">empresas e negócios</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="icon" className="size-10 text-inherit hover:bg-white/10 hover:text-inherit">
                <Link to="/app/chat" aria-label="Ajuda">
                  <span className="grid size-7 place-items-center rounded-[6px] border-[1.6px] border-white/90"><CircleHelp className="size-5" strokeWidth={1.6} /></span>
                </Link>
              </Button>
              <Link to="/app/notificacoes" aria-label="Notificações" className="grid size-10 place-items-center rounded-full hover:bg-white/10">
                <Bell className="size-6" strokeWidth={1.7} />
              </Link>
            </div>
          </div>

          <div className="px-5 pb-12 pt-2">
            <h1 className="text-[22px] font-semibold leading-snug">Olá, {account.holder}</h1>
            <p className="mt-2 text-[13px] font-medium leading-snug">{account.company}</p>
            <p className="mt-1 text-[13px] font-medium leading-snug">CNPJ: {account.cnpj}</p>

            <section aria-label="Saldo da conta" className="mt-5 rounded-[20px] bg-white/[.22] px-5 py-5">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-bank-label font-medium">
                <span>Agência: <strong className="font-semibold">{account.branch}</strong></span>
                <span>Conta: <strong className="font-semibold">{account.number}</strong></span>
              </div>
              <p className="mt-5 text-bank-label font-medium">Saldo disponível</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
                <div className="flex min-w-0 items-center gap-2">
                  <p className="break-words text-bank-amount font-semibold tabular-nums">{balanceHidden ? hiddenValue : formatBRL(balance)}</p>
                  <Button variant="ghost" size="icon" onClick={toggleBalance} aria-label={balanceHidden ? "Mostrar saldo" : "Ocultar saldo"} aria-pressed={balanceHidden} className="size-8 shrink-0 text-inherit hover:bg-white/10 hover:text-inherit">
                    {balanceHidden ? <EyeOff className="size-5" strokeWidth={1.7} /> : <Eye className="size-5" strokeWidth={1.7} />}
                  </Button>
                </div>
                <Link to="/app/saldo" className="shrink-0 text-[13px] font-semibold">Ver detalhes</Link>
              </div>
            </section>
          </div>
        </header>

        <main className="relative mx-auto -mt-7 w-full max-w-[430px] rounded-t-[26px] bg-background px-4 pb-10 pt-0">
          <section className="relative -mt-1 rounded-[22px] bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-bold">Resumo diário</h2>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums text-muted-foreground/70">{now.toLocaleDateString("pt-BR")}</span>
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
            <Link to="/app/extrato" className="mt-4 inline-flex items-center gap-1 text-[15px] font-bold text-link">Consultar extrato <ChevronRight className="size-5" strokeWidth={2.2} /></Link>
          </section>

          <QuickAccessRail title="Acesso rápido">
            {shortcuts.map(({ label, to, slug }) => (
              <Link key={slug} to={to} draggable={false} className="flex min-h-[100px] w-[104px] shrink-0 snap-start flex-col items-start justify-between gap-2 rounded-xl border border-border bg-card px-3 py-3">
                <ServiceGlyph slug={slug} className="size-8" />
                <span className="text-[13px] font-medium leading-tight">{label}</span>
              </Link>
            ))}
          </QuickAccessRail>

          <section aria-label="Soluções para sua empresa" className="mt-6">
            <h2 className="mb-3 px-1 text-[18px] font-bold">Soluções para sua empresa</h2>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link to="/app/pix" className="flex h-[148px] w-[86%] shrink-0 snap-start overflow-hidden rounded-xl bg-card shadow-card">
                <img src={pixMulher.url} alt="Pessoa utilizando o Pix" width={314} height={217} className="h-full w-[42%] shrink-0 bg-muted object-cover object-center" loading="eager" />
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-3">
                  <span className="text-[17px] font-bold leading-snug text-foreground">O Pix no Bradesco está ainda melhor</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">Pix com seguro contra golpe</span>
                </div>
                <ChevronRight className="my-auto mr-2 size-5 shrink-0 text-link" strokeWidth={2.2} />
              </Link>
              <Link to="/app/servicos" className="flex h-[148px] w-[86%] shrink-0 snap-start flex-col justify-between rounded-xl bg-primary p-4 text-primary-foreground">
                <span className="text-[10px] font-semibold uppercase tracking-[.12em] opacity-80">Serviços empresariais</span>
                <span className="max-w-[220px] text-[17px] font-semibold leading-snug">Soluções e serviços para seu negócio</span>
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold">Ver serviços <ChevronRight className="size-4" strokeWidth={2.2} /></span>
              </Link>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
              <span className="h-1.5 w-6 rounded-full bg-primary" />
              <span className="size-1.5 rounded-full bg-border" />
              <span className="size-1.5 rounded-full bg-border" />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
