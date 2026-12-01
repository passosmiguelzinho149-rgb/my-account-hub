import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Bell, ChevronRight, FileQuestion, Eye, EyeOff } from "lucide-react";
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
    { property: "og:description", content: "Saldo, resumo diário e serviços em um protótipo de conta empresarial." },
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
    { label: "Transferências", to: "/app/transferencias", slug: "transferencias" },
    { label: "Cartões", to: "/app/cartoes", slug: "cartoes" },
    { label: "Pagamentos", to: "/app/pagamentos", slug: "pagamentos" },
    { label: "Investimentos", to: "/app/investimentos", slug: "investimentos" },
  ] as const;

  return (
    <div className="relative min-h-full bg-background text-foreground" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onTouchCancel={handleTouchEnd}>
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-0 z-50 flex justify-center overflow-hidden transition-[height] duration-150" style={{ height: `${pullDistance}px` }}><div className="mt-2 flex h-9 items-center gap-2 rounded-full bg-card px-3 text-xs font-semibold text-primary shadow-md"><span className={refreshing ? "animate-spin" : ""}>↻</span>{refreshing ? "Atualizando..." : pullDistance >= 52 ? "Solte para atualizar" : "Puxe para atualizar"}</div></div>
      <div className="transition-transform duration-150" style={{ transform: `translateY(${refreshing ? 54 : pullDistance}px)` }}>
        <header className="bg-brand-gradient text-primary-foreground">
          <div className="mobile-safe-top flex items-center justify-between gap-3 px-5 pb-4 pt-4">
            <div className="flex min-w-0 items-center gap-2">
              <img src="/bradesco-symbol.svg?v=white-1" alt="" aria-hidden className="h-8 w-8 shrink-0 object-contain" />
              <div className="min-w-0 leading-none">
                <span className="block text-[20px] font-bold ">bradesco</span>
                <span className="mt-1 block text-[10px] font-normal">empresas e negócios</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="icon" className="text-inherit hover:bg-primary-foreground/10 hover:text-inherit"><Link to="/app/chat" aria-label="Ajuda"><FileQuestion className="size-6" strokeWidth={1.6}/></Link></Button>
              <Link to="/app/notificacoes" aria-label="Notificações" className="grid size-9 place-items-center rounded-full hover:bg-primary-foreground/10"><Bell className="size-5" strokeWidth={1.6}/></Link>
            </div>
          </div>

          <div className="px-5 pb-8 pt-4">
            <h1 className="text-base font-bold leading-snug uppercase">Olá, {account.holder}</h1>
            <p className="mt-2 text-sm leading-snug text-primary-foreground/95">{account.company}</p>
            <p className="mt-2 text-sm leading-snug text-primary-foreground/90">CNPJ: {account.cnpj}</p>

            <section aria-label="Saldo da conta" className="mt-5 rounded-[18px] border border-primary-foreground/15 bg-primary-foreground/15 px-4 py-5 shadow-sm backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-bank-label">
                <span>Agência: <strong className="font-semibold">{account.branch}</strong></span>
                <span>Conta: <strong className="font-semibold">{account.number}</strong></span>
              </div>
              <p className="mt-5 text-bank-label">Saldo disponível</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
                <div className="flex min-w-0 items-center gap-2">
                  <p className="break-words text-bank-amount font-semibold tabular-nums">{balanceHidden ? hiddenValue : formatBRL(balance)}</p>
                  <Button variant="ghost" size="icon" onClick={toggleBalance} aria-label={balanceHidden ? "Mostrar saldo" : "Ocultar saldo"} aria-pressed={balanceHidden} className="size-8 shrink-0 text-inherit hover:bg-primary-foreground/10 hover:text-inherit">
                    {balanceHidden ? <EyeOff className="size-4"/> : <Eye className="size-4"/>}
                  </Button>
                </div>
                <Link to="/app/saldo" className="shrink-0 text-xs underline underline-offset-4">Ver detalhes</Link>
              </div>
            </section>
            <p className="mt-3 text-xs text-primary-foreground/90">Protótipo independente · Sem operações bancárias reais</p>
          </div>
        </header>

        <main className="relative mx-auto -mt-1 w-full max-w-[430px] space-y-6 rounded-t-[24px] bg-background px-4 pb-10 pt-7">
          <section className="rounded-b-[20px] bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold ">Resumo diário</h2>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{now.toLocaleDateString("pt-BR")}</span>
            </div>
            <dl className="mt-4 grid grid-cols-2">
              <div className="min-w-0 pr-3">
                <dt className="flex items-center gap-2 text-bank-label text-muted-foreground"><ArrowUp className="size-5 text-income" strokeWidth={1.8}/>Entradas</dt>
                <dd className="mt-2 break-words pl-7 text-bank-label font-semibold leading-tight tabular-nums text-foreground">{balanceHidden ? hiddenValue : formatBRL(inflow)}</dd>
              </div>
              <div className="min-w-0  pl-3">
                <dt className="flex items-center gap-2 text-bank-label text-muted-foreground"><ArrowDown className="size-5 text-destructive" strokeWidth={1.8}/>Saídas</dt>
                <dd className="mt-2 break-words pl-7 text-bank-label font-semibold leading-tight tabular-nums text-foreground">{balanceHidden ? hiddenValue : formatBRL(outflow)}</dd>
              </div>
            </dl>
            <Link to="/app/extrato" className="mt-5 inline-flex items-center gap-1 text-[12px] font-medium text-primary underline underline-offset-4">Consultar extrato <ChevronRight className="size-4"/></Link>
          </section>

          <section aria-label="Soluções para sua empresa">
            <h2 className="mb-3 px-1 text-lg font-bold ">Soluções para sua empresa</h2>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link to="/app/pix" className="flex h-[148px] w-full shrink-0 snap-start overflow-hidden rounded-lg bg-card shadow-card">
                <img src={pixMulher.url} alt="Pessoa utilizando o Pix" width={314} height={217} className="h-full w-[43%] shrink-0 bg-muted object-contain object-center" loading="eager"/>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-3">
                  <span className="text-[17px] font-bold text-foreground">Pix</span>
                  <span className="text-[12px] leading-snug text-muted-foreground">Pague, receba e transfira a qualquer hora do dia.</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">Acessar Pix <ChevronRight className="size-3.5"/></span>
                </div>
              </Link>
              <Link to="/app/servicos" className="flex h-[148px] w-[88%] shrink-0 snap-start flex-col justify-between rounded-2xl bg-primary p-4 text-primary-foreground">
                <span className="text-[10px] font-semibold uppercase tracking-[.12em] opacity-75">Serviços empresariais</span>
                <span className="max-w-[220px] text-[17px] font-semibold leading-snug">Soluções e serviços para seu negócio</span>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium">Ver serviços <ChevronRight className="size-4"/></span>
              </Link>
            </div>
          </section>

          <QuickAccessRail title="Acesso rápido">
            {shortcuts.map(({ label, to, slug }) => (
              <Link key={slug} to={to} draggable={false} className="flex min-h-[92px] w-[100px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card px-2 py-3 text-center">
                <ServiceGlyph slug={slug} className="size-8"/>
                <span className="text-xs font-medium leading-tight">{label}</span>
              </Link>
            ))}
          </QuickAccessRail>
        </main>
      </div>
    </div>
  );
}
