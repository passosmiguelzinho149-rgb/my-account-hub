import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Barcode, Bell, ChevronRight, CircleHelp, Diamond, Eye, EyeOff, QrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import pixMulher from "@/assets/pix-mulher-crop.svg";
import { account, formatBRL } from "@/lib/mock-data";
import { useBank, useBalance } from "@/lib/bank";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [
    { title: "Início — Bradesco Empresas e Negócios" },
    { name: "description", content: "Saldo, resumo diário e serviços da sua conta empresarial." },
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
    { label: "Pix", to: "/app/pix", Icon: Diamond },
    { label: "Transferir", to: "/app/transferencias", Icon: ArrowLeftRight },
    { label: "Boletos", to: "/app/pagamentos", Icon: Barcode },
    { label: "QR Code", to: "/app/pix/receber", Icon: QrCode },
  ];

  return (
    <div className="relative min-h-full bg-[#f2f2f5] text-[#111111]" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onTouchCancel={handleTouchEnd}>
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-0 z-50 flex justify-center overflow-hidden transition-[height] duration-150" style={{ height: `${pullDistance}px` }}><div className="mt-2 flex h-9 items-center gap-2 rounded-full bg-white px-3 text-[12px] font-semibold text-[#2a2a7a] shadow-md"><span className={refreshing ? "animate-spin" : ""}>↻</span>{refreshing ? "Atualizando..." : pullDistance >= 52 ? "Solte para atualizar" : "Puxe para atualizar"}</div></div>
      <div className="transition-transform duration-150" style={{ transform: `translateY(${refreshing ? 54 : pullDistance}px)` }}>
        <header className="bg-[linear-gradient(115deg,#292a91_0%,#43258e_52%,#b01867_100%)] text-white">
          <div className="mobile-safe-top flex items-center justify-between gap-3 px-5 pb-4 pt-4">
            <div className="flex min-w-0 items-center gap-2">
              <img src="/bradesco-symbol.svg?v=white-1" alt="" aria-hidden className="h-8 w-8 shrink-0 object-contain" />
              <div className="min-w-0 leading-none">
                <span className="block text-[20px] font-bold tracking-[-.04em]">bradesco</span>
                <span className="mt-1 block text-[10px] font-normal">empresas e negócios</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Ajuda" className="grid size-9 place-items-center rounded-full hover:bg-white/10"><CircleHelp className="size-5" strokeWidth={1.6}/></button>
              <Link to="/app/notificacoes" aria-label="Notificações" className="grid size-9 place-items-center rounded-full hover:bg-white/10"><Bell className="size-5" strokeWidth={1.6}/></Link>
            </div>
          </div>

          <div className="px-5 pb-8 pt-4">
            <div className="mb-3 inline-flex rounded-full border border-white/30 bg-black/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-white">
              Ambiente de demonstração · Dados fictícios
            </div>
            <h1 className="text-[19px] font-semibold leading-tight uppercase">Olá, {account.holder}</h1>
            <p className="mt-2 text-[14px] leading-snug text-white/95">{account.company}</p>
            <p className="mt-2 text-[14px] leading-snug text-white/90">CNPJ: {account.cnpj}</p>

            <section className="mt-6 rounded-[22px] border border-white/15 bg-white/15 px-5 py-5 text-white shadow-sm backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[14px] text-white/95">
                <span>Agência: <strong className="font-semibold">{account.branch}</strong></span>
                <span>Conta: <strong className="font-semibold">{account.number}</strong></span>
              </div>
              <p className="mt-6 text-[15px] text-white/90">Saldo disponível</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="min-w-0 break-words text-[27px] font-semibold leading-tight tabular-nums text-white">{balanceHidden ? hiddenValue : formatBRL(balance)}</p>
                <button type="button" onClick={toggleBalance} aria-label={balanceHidden ? "Mostrar saldo" : "Ocultar saldo"} aria-pressed={balanceHidden} className="grid size-9 shrink-0 place-items-center rounded-full text-white/95 hover:bg-white/10">
                  {balanceHidden ? <EyeOff className="size-5"/> : <Eye className="size-5"/>}
                </button>
              </div>
              <div className="mt-1 flex justify-end">
                <Link to="/app/saldo" className="inline-flex items-center gap-1 text-[14px] font-medium text-white underline underline-offset-4">Ver detalhes <ChevronRight className="size-3.5"/></Link>
              </div>
            </section>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[430px] space-y-7 px-4 pb-10 pt-6">
          <section className="rounded-[24px] border border-black/[.035] bg-white p-5 shadow-[0_8px_20px_rgba(20,25,50,.08)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[19px] font-semibold tracking-[-.02em]">Resumo diário</h2>
              <span className="shrink-0 text-[11px] tabular-nums text-[#6e6e76]">{now.toLocaleDateString("pt-BR")}</span>
            </div>
            <dl className="mt-4 grid grid-cols-2">
              <div className="min-w-0 pr-3">
                <dt className="flex items-center gap-2 text-[12px] text-[#6e6e76]"><ArrowUpRight className="size-5 text-[#27865c]" strokeWidth={1.8}/>Entradas</dt>
                <dd className="mt-2 break-words pl-7 text-[14px] font-semibold leading-tight tabular-nums text-[#111]">{balanceHidden ? hiddenValue : formatBRL(inflow)}</dd>
              </div>
              <div className="min-w-0 border-l border-[#e7e7ed] pl-3">
                <dt className="flex items-center gap-2 text-[12px] text-[#6e6e76]"><ArrowDownLeft className="size-5 text-[#c43d4a]" strokeWidth={1.8}/>Saídas</dt>
                <dd className="mt-2 break-words pl-7 text-[14px] font-semibold leading-tight tabular-nums text-[#111]">{balanceHidden ? hiddenValue : formatBRL(outflow)}</dd>
              </div>
            </dl>
            <Link to="/app/extrato" className="mt-5 inline-flex items-center gap-1 text-[12px] font-medium text-[#1b4fd8] underline underline-offset-4">Consultar extrato <ChevronRight className="size-4"/></Link>
          </section>

          <section aria-label="Soluções para sua empresa">
            <h2 className="mb-3 px-1 text-[18px] font-semibold tracking-[-.02em]">Soluções para sua empresa</h2>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link to="/app/pix" className="flex h-[148px] w-[92%] shrink-0 snap-start overflow-hidden rounded-2xl border border-black/[.035] bg-white shadow-[0_2px_8px_rgba(20,25,50,.045)]">
                <img src={pixMulher} alt="Pessoa utilizando o Pix" className="h-full w-[43%] shrink-0 object-cover object-center" loading="eager"/>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-3">
                  <span className="text-[17px] font-bold text-[#202238]">Pix</span>
                  <span className="text-[12px] leading-snug text-[#6e6e76]">Pague, receba e transfira a qualquer hora do dia.</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1b4fd8]">Acessar Pix <ChevronRight className="size-3.5"/></span>
                </div>
              </Link>
              <Link to="/app/servicos" className="flex h-[148px] w-[88%] shrink-0 snap-start flex-col justify-between rounded-2xl bg-primary p-4 text-primary-foreground">
                <span className="text-[10px] font-semibold uppercase tracking-[.12em] opacity-75">Serviços empresariais</span>
                <span className="max-w-[220px] text-[17px] font-semibold leading-snug">Soluções e serviços para seu negócio</span>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium">Ver serviços <ChevronRight className="size-4"/></span>
              </Link>
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold tracking-[-.02em]">Acesso rápido</h2>
              <Link to="/app/servicos" className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[#1b4fd8]">Ver todos <ChevronRight className="size-4"/></Link>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {shortcuts.map(({ label, to, Icon }) => (
                <Link key={label} to={to} className="flex min-h-[88px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-black/[.035] bg-white px-1 py-3 text-center active:bg-[#f7f8fc]">
                  <Icon className="size-[22px] text-[#1b4fd8]" strokeWidth={1.6}/>
                  <span className="text-[10px] font-medium leading-tight text-[#25252b]">{label}</span>
                </Link>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
