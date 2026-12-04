/**
 * "Banco de dados" local do aplicativo.
 * Tudo vive no aparelho (localStorage) e persiste durante o uso do app.
 * Nenhuma operação movimenta dinheiro real.
 */
import { useSyncExternalStore } from "react";
import { account, formatBRL } from "./mock-data";
import {
  buildAuthentication,
  buildEndToEndId,
  ownParty,
  type PixKey,
  type PixKeyType,
  type PixParty,
} from "./pix";

export type TxCategory =
  | "pix"
  | "transferencia"
  | "pagamento"
  | "compra"
  | "saque"
  | "deposito"
  | "recarga"
  | "investimento"
  | "emprestimo";

export type TxStatus = "Concluído" | "Em análise" | "Agendado" | "Aguardando pagamento" | "Cancelado";

export interface Receipt {
  /** Linhas exibidas no comprovante, na ordem. */
  rows: { label: string; value: string }[];
  e2e?: string;
  authentication: string;
}

export interface Tx {
  id: string;
  category: TxCategory;
  kind: "in" | "out";
  status: TxStatus;
  title: string;
  counterpart: string;
  amount: number;
  createdAt: string;
  scheduledFor?: string;
  description?: string;
  channel: string;
  receipt: Receipt;
  /** Excluído do histórico de Pix pelo usuário: o valor voltou ao saldo e o item segue no extrato. */
  reverted?: boolean;
}

export interface Card {
  id: string;
  label: string;
  type: "Físico" | "Virtual";
  brand: string;
  last4: string;
  expiry: string;
  cvv: string;
  limit: number;
  used: number;
  blocked: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  kind: "pix" | "transferencia" | "pagamento" | "compra" | "fatura" | "seguranca" | "oferta";
  read: boolean;
}

export interface Beneficiary {
  id: string;
  name: string;
  doc: string;
  bank: string;
  branch: string;
  account: string;
}

export interface BankState {
  transactions: Tx[];
  cards: Card[];
  notifications: AppNotification[];
  beneficiaries: Beneficiary[];
  pixKeys: PixKey[];
}

const STORAGE_KEY = "conta-empresas-bank-v2";
const PREVIOUS_STORAGE_KEY = ["bradesco", "bank", "v2"].join("-");

/* --------------------------------------------------------------- utilidades */

function pad(n: number, size = 2) {
  return String(n).padStart(size, "0");
}

function rid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatDay(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** O lançamento foi criado hoje? */
export function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function partyLines(party: PixParty): { label: string; value: string }[] {
  return [
    { label: "Nome", value: party.name },
    { label: "CPF/CNPJ", value: party.doc },
    { label: "Instituição", value: party.bank },
    { label: "Agência / Conta", value: `${party.branch} / ${party.account}` },
    { label: "Tipo de conta", value: party.accountType },
    ...(party.key ? [{ label: "Chave Pix", value: party.key }] : []),
  ];
}

/* ------------------------------------------------------------ estado inicial */

function seedTx(
  daysAgo: number,
  partial: Omit<Tx, "id" | "createdAt" | "receipt" | "channel" | "status"> &
    Partial<Pick<Tx, "status" | "channel">>,
): Tx {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const iso = d.toISOString();
  return {
    id: rid("tx"),
    createdAt: iso,
    status: partial.status ?? "Concluído",
    channel: partial.channel ?? "App Empresas",
    ...partial,
    receipt: {
      authentication: buildAuthentication(),
      ...(partial.category === "pix" ? { e2e: buildEndToEndId(d) } : {}),
      rows: [
        { label: "Data e hora", value: formatDateTime(iso) },
        { label: "Valor", value: formatBRL(partial.amount) },
        { label: "Descrição", value: partial.title },
        { label: "Origem/Destino", value: partial.counterpart },
      ],
    },
  };
}

function seedTxAt(
  date: string,
  partial: Omit<Tx, "id" | "createdAt" | "receipt" | "channel" | "status"> &
    Partial<Pick<Tx, "status" | "channel">>,
): Tx {
  const d = new Date(date);
  const iso = d.toISOString();
  return {
    id: rid("tx"),
    createdAt: iso,
    status: partial.status ?? "Concluído",
    channel: partial.channel ?? "App Empresas",
    ...partial,
    receipt: {
      authentication: buildAuthentication(),
      ...(partial.category === "pix" ? { e2e: buildEndToEndId(d) } : {}),
      rows: [
        { label: "Data e hora", value: formatDateTime(iso) },
        { label: "Valor", value: formatBRL(partial.amount) },
        { label: "Descrição", value: partial.title },
        { label: "Origem/Destino", value: partial.counterpart },
      ],
    },
  };
}

function ministrySimulationEntries(): Tx[] {
  const makeEntry = (id: string, time: string, amount: number): Tx => {
    const createdAt = new Date(time).toISOString();
    const title = "PAGAMENTO — MINISTÉRIO DA FAZENDA";
    const counterpart = "MINISTÉRIO DA FAZENDA";
    return {
      id,
      category: "pagamento",
      kind: "out",
      status: "Concluído",
      title,
      counterpart,
      amount,
      createdAt,
      description: "Lançamento simulado no protótipo. Não representa pagamento real.",
      channel: "Simulação do aplicativo",
      receipt: {
        authentication: `SIMULACAO-${id.toUpperCase()}`,
        rows: [
          { label: "Situação", value: "Simulado — não é comprovante bancário" },
          { label: "Data e hora", value: formatDateTime(createdAt) },
          { label: "Valor", value: formatBRL(amount) },
          { label: "Descrição", value: title },
          { label: "Origem/Destino", value: counterpart },
          { label: "Canal", value: "Simulação do aplicativo" },
        ],
      },
    };
  };

  return [
    makeEntry("sim-minfaz-20261109-0945", "2026-11-09T09:45:00-04:00", 6_000_844.09),
    makeEntry("sim-minfaz-20261109-1020", "2026-11-09T10:20:00-04:00", 1_000_482.89),
  ];
}

/** Pix em análise: já saíram do disponível e ficam bloqueados até a conclusão. */
export const ANALYSIS_PIX_IDS = [
  "sim-pix-analysis-20261201-0918",
  "sim-pix-analysis-20261201-0932",
  "sim-pix-analysis-20261203-0908",
  "sim-pix-analysis-20261203-0926",
] as const;

/** Notificação padrão de Pix em análise. */
function analysisNotification(
  id: string,
  time: string,
  counterpart: string,
  amount: number,
): AppNotification {
  return {
    id: `n-${id}`,
    kind: "pix",
    title: "Pix",
    body: `A transação de ${formatBRL(amount)} para ${counterpart} está em análise. A gente te avisa por aqui se ela foi concluída ou não.`,
    createdAt: new Date(time).toISOString(),
    read: false,
  };
}

function analysisEntries(): Tx[] {
  const make = (id: string, time: string, counterpart: string, amount: number): Tx => {
    const createdAt = new Date(time).toISOString();
    return {
      id,
      category: "pix",
      kind: "out",
      status: "Em análise",
      title: "PIX ENVIADO",
      counterpart,
      amount,
      createdAt,
      description: "Pix em análise. O valor fica bloqueado até a conclusão.",
      channel: "App Empresas",
      receipt: {
        authentication: buildAuthentication(),
        e2e: buildEndToEndId(new Date(time)),
        rows: [
          { label: "Situação", value: "Em análise" },
          { label: "Data e hora", value: formatDateTime(createdAt) },
          { label: "Valor", value: formatBRL(amount) },
          { label: "Descrição", value: "PIX ENVIADO" },
          { label: "Origem/Destino", value: counterpart },
          { label: "Canal", value: "App Empresas" },
        ],
      },
    };
  };

  return [
    make("sim-pix-analysis-20261201-0918", "2026-12-01T09:18:00-04:00", "MARIA AUXILIADORA DE OLIVEIRA", 5_795_202),
    make("sim-pix-analysis-20261201-0932", "2026-12-01T09:32:00-04:00", "JOSÉ MARIA GOMES PEIXOTO", 4_130_637),
    make("sim-pix-analysis-20261203-0908", "2026-12-03T09:08:00-04:00", "MARIA JOSE DE OLIVEIRA", 3_000_000),
    make("sim-pix-analysis-20261203-0926", "2026-12-03T09:26:00-04:00", "KATIANE DE OLIVEIRA", 4_750_423),
  ];
}

function initialState(): BankState {
  return {
    transactions: [
      ...analysisEntries(),
      ...ministrySimulationEntries(),
      seedTxAt("2026-06-18T10:32:00-04:00", {
        category: "pix",
        kind: "in",
        title: "PIX QR CODE STATIC",
        counterpart: "REM: MARCOS NUNES DE MIRANDA",
        amount: 52_625_000,
      }),
      seedTxAt("2026-06-16T10:32:00-04:00", {
        category: "pix",
        kind: "in",
        title: "PIX QR CODE STATIC",
        counterpart: "REM: MARCOS NUNES DE MIRANDA",
        amount: 52_625_000,
      }),
      seedTx(5, {
        category: "pagamento",
        kind: "out",
        title: "PAGAMENTO DE BOLETO",
        counterpart: "SECR. DA RECEITA FEDERAL",
        amount: 4_280.55,
      }),
      seedTxAt("2026-09-19T11:35:00-04:00", {
        category: "pix",
        kind: "in",
        title: "PIX RECEBIDO",
        counterpart: "PATRICIA RODRIGUES",
        amount: 7_018_585,
      }),
      seedTxAt("2026-09-19T14:15:00-04:00", {
        category: "pagamento",
        kind: "out",
        title: "RECEITA FED - DARF",
        counterpart: "RECEITA FED - DARF",
        amount: 7_018_585,
      }),
      seedTxAt("2026-06-11T10:32:00-04:00", {
        category: "pix",
        kind: "in",
        title: "PIX QR CODE STATIC",
        counterpart: "REM: MARCOS NUNES DE MIRANDA",
        amount: 26_750_000,
      }),
    ],
    cards: [
      {
        id: "card1",
        label: "Cartão Empresarial",
        type: "Físico",
        brand: "Elo Empresas",
        last4: "4417",
        expiry: "09/2030",
        cvv: "318",
        limit: 250_000,
        used: 38_912.4,
        blocked: false,
      },
      {
        id: "card2",
        label: "Cartão Virtual",
        type: "Virtual",
        brand: "Visa Business",
        last4: "9082",
        expiry: "04/2029",
        cvv: "774",
        limit: 60_000,
        used: 5_140,
        blocked: false,
      },
    ],
    notifications: [
      analysisNotification("sim-pix-analysis-20261201-0918", "2026-12-01T09:18:00-04:00", "MARIA AUXILIADORA DE OLIVEIRA", 5_795_202),
      analysisNotification("sim-pix-analysis-20261201-0932", "2026-12-01T09:32:00-04:00", "JOSÉ MARIA GOMES PEIXOTO", 4_130_637),
      analysisNotification("sim-pix-analysis-20261203-0908", "2026-12-03T09:08:00-04:00", "MARIA JOSE DE OLIVEIRA", 3_000_000),
      analysisNotification("sim-pix-analysis-20261203-0926", "2026-12-03T09:26:00-04:00", "KATIANE DE OLIVEIRA", 4_750_423),
      {
        id: "n1",
        kind: "pix",
        title: "Pix recebido",
        body: `Você recebeu ${formatBRL(52_625_000)} de MARCOS NUNES DE MIRANDA.`,
        createdAt: new Date().toISOString(),
        read: false,
      },
      {
        id: "n2",
        kind: "seguranca",
        title: "Aviso de segurança",
        body: "Nunca compartilhe sua senha ou token. Este é um ambiente do aplicativo.",
        createdAt: new Date(Date.now() - 86_400_000).toISOString(),
        read: false,
      },
      {
        id: "n3",
        kind: "oferta",
        title: "Oferta de crédito",
        body: "Capital de giro pré-aprovado disponível para simulação.",
        createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
        read: true,
      },
    ],
    beneficiaries: [
      { id: "pix-local-23", name: "MARIA AUXILIADORA DE OLIVEIRA", doc: "481.868.301-97", bank: "341 — Itaú Unibanco S.A.", branch: "1360", account: "493884" },
      { id: "pix-local-7", name: "JOSÉ MARIA GOMES PEIXOTO", doc: "488.486.381-04", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "16220507" },
      { id: "pix-local-24", name: "MARIA JOSE DE OLIVEIRA", doc: "616.557.321-53", bank: "104 — Caixa Econômica Federal", branch: "2086", account: "7775012561" },
      { id: "pix-local-6", name: "KATIANE DE OLIVEIRA", doc: "027.653.951-60", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "209730" },
      { id: "pix-local-3", name: "VIVIANI DE OLIVEIRA SOUZA", doc: "029.695.741-01", bank: "237 — Banco Bradesco S.A.", branch: "1249", account: "CONTA-03" },
      { id: "pix-local-12", name: "MOACIR GOMES DE OLIVEIRA", doc: "689.633.866-00", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26074037" },
      { id: "pix-local-8", name: "MARIA JOSE GOMES DE OLIVEIRA", doc: "689.633.786-91", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "25571118" },
      { id: "pix-local-27", name: "JOSE RAUGI NETO", doc: "145.513.928-98", bank: "Banco", branch: "0000", account: "CONTA-27" },
      { id: "pix-local-14", name: "VILSON VILMAR DE OLIVEIRA", doc: "880.639.681-15", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26076560" },
      { id: "pix-local-1", name: "TATIANE DE OLIVEIRA", doc: "024.307.841-22", bank: "237 — Banco Bradesco S.A.", branch: "1249", account: "CONTA-01" },
      { id: "pix-local-28", name: "ADELSON DE OLIVEIRA", doc: "861.261.481-34", bank: "341 — Itaú Unibanco S.A.", branch: "1360", account: "992976" },
      { id: "pix-local-2", name: "CLEBER OLIVEIRA PASSOS", doc: "061.151.391-98", bank: "237 — Banco Bradesco S.A.", branch: "1249", account: "CONTA-02" },
      { id: "pix-local-4", name: "RODRIGO DE OLIVEIRA PEGO", doc: "048.943.441-06", bank: "104 — Caixa Econômica Federal", branch: "2086", account: "7838371865" },
      { id: "pix-local-5", name: "CLEIDIANE DOS PASSOS OLIVEIRA", doc: "051.445.281-12", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "197118" },
      { id: "pix-local-9", name: "ELIANE PEGO DE OLIVEIRA", doc: "060.108.681-30", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "25572700" },
      { id: "pix-local-10", name: "JOSIANE DE SOUSA PARANHOS SILVA", doc: "024.269.531-01", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26034515" },
      { id: "pix-local-11", name: "ADRIANO DE SOUZA PARANHOS", doc: "010.224.321-25", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26037930" },
      { id: "pix-local-13", name: "JUSTINIANO DE SOUZA PARANHOS", doc: "017.904.301-35", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26074568" },
      { id: "pix-local-15", name: "ROGÉRIO DE OLIVEIRA", doc: "032.527.681-19", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26077710" },
      { id: "pix-local-16", name: "WILLIAM PARANHOS DE OLIVEIRA", doc: "057.208.461-74", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26079829" },
      { id: "pix-local-17", name: "SOLANGE OLIVEIRA", doc: "027.509.981-40", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "26081165" },
      { id: "pix-local-18", name: "YURI GABRYEL OLIVEIRA CARDOSO", doc: "062.545.391-36", bank: "748 — Banco Cooperativo Sicredi S.A.", branch: "0804", account: "27117856" },
      { id: "pix-local-19", name: "JOSINE PARANHOS DE OLIVEIRA", doc: "027.367.241-00", bank: "208 — Banco BTG Pactual S.A.", branch: "0020", account: "3853459" },
      { id: "pix-local-20", name: "YARA GABRIELLY OLIVEIRA CARDOSO", doc: "062.545.111-26", bank: "336 — Banco C6 S.A.", branch: "0001", account: "271298529" },
      { id: "pix-local-21", name: "REGINALDO DE OLIVEIRA PEGO", doc: "032.523.041-20", bank: "341 — Itaú Unibanco S.A.", branch: "1360", account: "246977" },
      { id: "pix-local-22", name: "GUILHERME DE OLIVEIRA PEGO", doc: "049.987.951-12", bank: "237 — Banco Bradesco S.A.", branch: "1249", account: "597228" },
      { id: "pix-local-25", name: "VALDINEI PARANHOS DE OLIVEIRA", doc: "040.949.951-02", bank: "Banco", branch: "0000", account: "CONTA-25" },
      { id: "pix-local-26", name: "SABRINA OLIVEIRA DE FREITAS", doc: "061.151.081-28", bank: "Banco", branch: "0000", account: "CONTA-26" },
    ],
    pixKeys: [
      { id: "k1", type: "CNPJ", value: account.cnpj },
      { id: "k2", type: "E-mail", value: "cleiton@empresa.com.br" },
      { id: "k3", type: "Celular", value: "+55 65 99999-9951" },
    ],
  };
}

/* ------------------------------------------------------------------- store */

let cache: BankState | null = null;
let serverSnapshot: BankState | null = null;
const listeners = new Set<() => void>();

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    /* armazenamento indisponível: segue em memória */
  }
}

export function getState(): BankState {
  if (typeof window === "undefined") {
    if (!serverSnapshot) serverSnapshot = initialState();
    return serverSnapshot;
  }
  if (!cache) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(PREVIOUS_STORAGE_KEY);
      cache = raw ? (JSON.parse(raw) as BankState) : initialState();
      if (!window.localStorage.getItem(STORAGE_KEY) && raw) window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      cache = initialState();
    }
    if (!raw_ok(cache)) cache = initialState();

    // Migração dos favorecidos cadastrados: garante que os nomes
    // configurados no app apareçam mesmo quando o navegador já tinha dados antigos.
    const refreshedPaymentName = "SECR. DA RECEITA FEDERAL";
    const refreshedPurchaseName = "PATRICIA RODRIGUES";
    let stateChanged = false;
    const refreshedTransactions = cache!.transactions.map((item): Tx =>
      (item.category === "compra" && item.title === "COMPRA CARTÃO EMPRESARIAL")
        ? {
            ...item,
            category: "pix",
            kind: "in",
            title: "PIX RECEBIDO",
            counterpart: refreshedPurchaseName,
            amount: 7_018_585,
            createdAt: "2026-09-19T11:35:00-04:00",
            receipt: {
              ...item.receipt,
              rows: item.receipt.rows.map((row) =>
                row.label === "Origem/Destino" ? { ...row, value: refreshedPurchaseName } : row,
              ),
            },
          }
        : item.category === "pagamento" && item.title === "PAGAMENTO DE BOLETO" && item.counterpart !== refreshedPaymentName
        ? {
            ...item,
            counterpart: refreshedPaymentName,
            receipt: {
              ...item.receipt,
              rows: item.receipt.rows.map((row) =>
                row.label === "Origem/Destino" ? { ...row, value: refreshedPaymentName } : row,
              ),
            },
          }
        : item,
    );
    if (refreshedTransactions.some((item, index) => item !== cache!.transactions[index])) {
      cache = { ...cache!, transactions: refreshedTransactions };
      stateChanged = true;
    }

    // Garante os dois lançamentos de 19/09 também para quem já possui dados no localStorage.
    const septemberEntries = initialState().transactions.filter((t) =>
      t.createdAt.startsWith("2026-09-19") &&
      (t.counterpart === "PATRICIA RODRIGUES" || t.counterpart === "RECEITA FED - DARF"),
    );
    const missingSeptemberEntries = septemberEntries.filter(
      (seed) =>
        !cache!.transactions.some(
          (t) =>
            t.createdAt.startsWith("2026-09-19") &&
            t.counterpart === seed.counterpart &&
            t.amount === seed.amount,
        ),
    );
    if (missingSeptemberEntries.length > 0) {
      cache = {
        ...cache!,
        transactions: [...missingSeptemberEntries, ...cache!.transactions],
      };
      stateChanged = true;
    }

    // Inclui uma única vez os lançamentos fictícios do protótipo também em instalações existentes.
    const simulatedMinistryEntries = ministrySimulationEntries();
    const missingMinistryEntries = simulatedMinistryEntries.filter(
      (seed) => !cache!.transactions.some((item) => item.id === seed.id),
    );
    if (missingMinistryEntries.length > 0) {
      cache = {
        ...cache!,
        transactions: [...missingMinistryEntries, ...cache!.transactions],
      };
      stateChanged = true;
    }

    // Garante os Pix em análise (incluindo Katiane e Maria José) também em instalações que já têm dados salvos.
    const missingAnalysis = analysisEntries().filter(
      (seed) => !cache!.transactions.some((item) => item.id === seed.id),
    );
    if (missingAnalysis.length > 0) {
      cache = {
        ...cache!,
        transactions: [...missingAnalysis, ...cache!.transactions],
      };
      stateChanged = true;
    }

    // Notificações de análise também para quem já tem dados salvos (sem voltar as de Pix excluído).
    const seedAnalysisNotes = analysisEntries()
      .filter((t) => !cache!.transactions.some((item) => item.id === t.id && item.reverted))
      .map((t) => analysisNotification(t.id, t.createdAt, t.counterpart, t.amount))
      .filter((n) => !cache!.notifications.some((item) => item.id === n.id));
    if (seedAnalysisNotes.length > 0) {
      cache = { ...cache!, notifications: [...seedAnalysisNotes, ...cache!.notifications] };
      stateChanged = true;
    }

    // Se já existia transferência concluída/agendada para o mesmo favorecido,
    // ela dá lugar ao lançamento em análise (sem duplicar no extrato).
    const analysisKeys = new Set(analysisEntries().map((t) => `${t.counterpart}|${t.amount}`));
    const seedIds = new Set<string>(ANALYSIS_PIX_IDS);
    const deduped = cache!.transactions.filter((t) => {
      if (seedIds.has(t.id)) return true;
      if (!analysisKeys.has(`${t.counterpart}|${t.amount}`)) return true;
      return t.status !== "Concluído" && t.status !== "Agendado";
    });
    if (deduped.length !== cache!.transactions.length) {
      cache = { ...cache!, transactions: deduped };
      stateChanged = true;
    }

    const seededBeneficiaries = initialState().beneficiaries;
    const seededIds = new Set(seededBeneficiaries.map((item) => item.id));
    const customBeneficiaries = cache!.beneficiaries.filter((item) => !seededIds.has(item.id));
    const mergedBeneficiaries = [
      ...seededBeneficiaries,
      ...customBeneficiaries,
    ];
    const beneficiariesChanged =
      cache!.beneficiaries.length !== mergedBeneficiaries.length ||
      cache!.beneficiaries.some((item, index) => item.id !== mergedBeneficiaries[index]?.id);
    if (beneficiariesChanged) {
      cache = { ...cache!, beneficiaries: mergedBeneficiaries };
      persist();
    } else if (stateChanged) {
      persist();
    }

    // Migração dos dados cadastrados: garante que os três recebimentos
    // cadastrados estejam presentes mesmo quando o navegador já tinha dados antigos.
    const seedReceipts = [
      { amount: 26_750_000, date: "2026-06-11" },
      { amount: 52_625_000, date: "2026-06-16" },
      { amount: 52_625_000, date: "2026-06-18" },
    ];
    const hasAllSeedReceipts = seedReceipts.every(({ amount, date }) =>
      cache!.transactions.some(
        (t) =>
          t.kind === "in" &&
          t.category === "pix" &&
          t.amount === amount &&
          t.counterpart === "REM: MARCOS NUNES DE MIRANDA" &&
          t.createdAt.startsWith(date),
      ),
    );

    if (!hasAllSeedReceipts) {
      cache = initialState();
      persist();
    }
  }
  return cache ?? initialState();
}

function raw_ok(state: BankState | null): boolean {
  return Boolean(state && Array.isArray(state.transactions) && Array.isArray(state.cards));
}

function update(fn: (state: BankState) => BankState): void {
  cache = fn(getState());
  persist();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBank(): BankState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** Saldo-base fictício do protótipo, reduzido pelos lançamentos simulados e por tudo que está em análise. */
const OPENING_BALANCE = 131_994_807.05;

const SIMULATED_DEBIT_IDS = new Set<string>([
  "sim-minfaz-20261109-0945",
  "sim-minfaz-20261109-1020",
]);

export function computeBalance(state: BankState): number {
  const debits = state.transactions
    .filter(
      (tx) =>
        !tx.reverted &&
        tx.status !== "Cancelado" &&
        (SIMULATED_DEBIT_IDS.has(tx.id) || tx.status === "Em análise"),
    )
    .reduce((total, tx) => total + tx.amount, 0);
  return Number((OPENING_BALANCE - debits).toFixed(2));
}

/** Total bloqueado em Pix em análise. */
export function computeBlocked(state: BankState): number {
  return Number(
    state.transactions
      .filter((tx) => !tx.reverted && tx.status === "Em análise")
      .reduce((total, tx) => total + tx.amount, 0)
      .toFixed(2),
  );
}

export function useBalance(): number {
  return computeBalance(useBank());
}

export function useBlocked(): number {
  return computeBlocked(useBank());
}

export function resetApp(): void {
  cache = initialState();
  persist();
  listeners.forEach((l) => l());
}

/* -------------------------------------------------------------- operações */

export interface PostTxInput {
  category: TxCategory;
  kind: "in" | "out";
  title: string;
  counterpart: string;
  amount: number;
  channel: string;
  status?: TxStatus;
  scheduledFor?: string;
  description?: string;
  /** Linhas extras específicas da operação (destinatário, boleto, etc.). */
  extraRows?: { label: string; value: string }[];
  pix?: boolean;
  notify?: { title: string; body: string; kind: AppNotification["kind"] };
}

/** Registra uma operação e devolve o comprovante gerado. */
export function postTx(input: PostTxInput): Tx {
  const now = new Date();
  const status = input.status ?? "Concluído";
  const tx: Tx = {
    id: rid("tx"),
    category: input.category,
    kind: input.kind,
    status,
    title: input.title,
    counterpart: input.counterpart,
    amount: input.amount,
    createdAt: now.toISOString(),
    channel: input.channel,
    ...(input.scheduledFor ? { scheduledFor: input.scheduledFor } : {}),
    ...(input.description ? { description: input.description } : {}),
    receipt: {
      authentication: buildAuthentication(),
      ...(input.pix
        ? { e2e: buildEndToEndId(input.scheduledFor ? new Date(input.scheduledFor) : now) }
        : {}),
      rows: [
        { label: "Situação", value: status },
        { label: "Data e hora", value: formatDateTime(now.toISOString()) },
        ...(input.scheduledFor
          ? [{ label: "Agendado para", value: formatDay(input.scheduledFor) }]
          : []),
        { label: "Valor", value: formatBRL(input.amount) },
        ...(input.extraRows ?? []),
        ...(input.description ? [{ label: "Descrição", value: input.description }] : []),
        { label: "Canal", value: input.channel },
      ],
    },
  };

  update((s) => ({
    ...s,
    transactions: [tx, ...s.transactions],
    notifications: input.notify
      ? [
          {
            id: rid("n"),
            createdAt: now.toISOString(),
            read: false,
            ...input.notify,
          },
          ...s.notifications,
        ]
      : s.notifications,
  }));
  return tx;
}

/**
 * Exclui o Pix do histórico e devolve o valor ao saldo.
 * O lançamento NÃO sai do extrato: fica marcado como excluído do histórico.
 */
export function removeTx(id: string): void {
  update((s) => ({
    ...s,
    transactions: s.transactions.map((t) => (t.id === id ? { ...t, reverted: true } : t)),
    notifications: s.notifications.filter((n) => n.id !== `n-${id}`),
  }));
}

/** Todos os Pix de hoje que ainda não foram excluídos do histórico. */
export function listTodayPix(): Tx[] {
  return getState().transactions.filter(
    (t) => t.category === "pix" && !t.reverted && isToday(t.createdAt),
  );
}

/**
 * Exclui do histórico todos os Pix de hoje e devolve o valor ao saldo.
 * Os lançamentos continuam no extrato, marcados como excluídos. Retorna quantos saíram.
 */
export function removeTodayPix(): number {
  const ids = new Set(listTodayPix().map((t) => t.id));
  if (ids.size === 0) return 0;
  update((s) => ({
    ...s,
    transactions: s.transactions.map((t) => (ids.has(t.id) ? { ...t, reverted: true } : t)),
    notifications: s.notifications.filter((n) => !ids.has(n.id.replace(/^n-/, ""))),
  }));
  return ids.size;
}

export function getTx(id: string): Tx | undefined {
  return getState().transactions.find((t) => t.id === id);
}

export function cancelTx(id: string): void {
  update((s) => ({
    ...s,
    transactions: s.transactions.map((t) =>
      t.id === id
        ? {
            ...t,
            status: "Cancelado",
            receipt: {
              ...t.receipt,
              rows: t.receipt.rows.map((r) =>
                r.label === "Situação" ? { ...r, value: "Cancelado" } : r,
              ),
            },
          }
        : t,
    ),
  }));
}

/** Efetiva um agendamento que chegou na data: sai de pendente e vira concluído. */
export function settleScheduledTx(id: string): void {
  update((s) => ({
    ...s,
    transactions: s.transactions.map((t) =>
      t.id === id
        ? {
            ...t,
            status: "Concluído",
            receipt: {
              ...t.receipt,
              rows: t.receipt.rows.map((r) =>
                r.label === "Situação" ? { ...r, value: "Concluído" } : r,
              ),
            },
          }
        : t,
    ),
  }));
}

/** Sobe um agendamento (ou transferência) vencida para "Em análise" e avisa. */
export function sendToAnalysis(id: string): void {
  const target = getState().transactions.find((t) => t.id === id);
  if (!target || target.status === "Em análise" || target.status === "Cancelado") return;
  const now = new Date().toISOString();
  update((s) => ({
    ...s,
    transactions: s.transactions.map((t) => {
      if (t.id !== id) return t;
      const rows = t.receipt.rows.some((r) => r.label === "Situação")
        ? t.receipt.rows.map((r) => (r.label === "Situação" ? { ...r, value: "Em análise" } : r))
        : [{ label: "Situação", value: "Em análise" }, ...t.receipt.rows];
      return {
        ...t,
        status: "Em análise",
        description: "Pix em análise. O valor fica bloqueado até a conclusão.",
        receipt: { ...t.receipt, rows },
      };
    }),
    notifications: [
      analysisNotification(id, now, target.counterpart.replace(/^PARA:\s*/, ""), target.amount),
      ...s.notifications,
    ],
  }));
}

/** Todo agendamento cuja data já chegou sobe sozinho para "Em análise". */
export function promoteDueScheduled(reference: Date = new Date()): number {
  const limit = reference.getTime();
  const due = getState().transactions.filter(
    (t) =>
      t.status === "Agendado" &&
      Boolean(t.scheduledFor) &&
      new Date(t.scheduledFor as string).getTime() <= limit,
  );
  due.forEach((t) => sendToAnalysis(t.id));
  return due.length;
}

/** Comprovante de Pix com origem e destino detalhados. */
export function pixReceiptRows(payee: PixParty, payer: PixParty = ownParty) {
  return [
    { label: "— Quem recebeu —", value: "" },
    ...partyLines(payee),
    { label: "— Quem pagou —", value: "" },
    ...partyLines(payer),
  ];
}

/* ------------------------------------------------------------- chaves Pix */

export function addPixKey(type: PixKeyType, value: string): void {
  update((s) => ({ ...s, pixKeys: [...s.pixKeys, { id: rid("k"), type, value }] }));
}

export function removePixKey(id: string): void {
  update((s) => ({ ...s, pixKeys: s.pixKeys.filter((k) => k.id !== id) }));
}

/* ------------------------------------------------------------ favorecidos */

export function addBeneficiary(b: Omit<Beneficiary, "id">): void {
  update((s) => ({ ...s, beneficiaries: [...s.beneficiaries, { id: rid("b"), ...b }] }));
}

export function removeBeneficiary(id: string): void {
  update((s) => ({ ...s, beneficiaries: s.beneficiaries.filter((b) => b.id !== id) }));
}

/* ---------------------------------------------------------------- cartões */

export function toggleCardBlock(id: string): void {
  update((s) => ({
    ...s,
    cards: s.cards.map((c) => (c.id === id ? { ...c, blocked: !c.blocked } : c)),
  }));
}

export function setCardLimit(id: string, limit: number): void {
  update((s) => ({ ...s, cards: s.cards.map((c) => (c.id === id ? { ...c, limit } : c)) }));
}

/* ----------------------------------------------------------- notificações */

export function markNotificationRead(id: string): void {
  update((s) => ({
    ...s,
    notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  }));
}

export function markAllNotificationsRead(): void {
  update((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
}

export function removeNotification(id: string): void {
  update((s) => ({ ...s, notifications: s.notifications.filter((n) => n.id !== id) }));
}

export function useUnreadCount(): number {
  return useBank().notifications.filter((n) => !n.read).length;
}
