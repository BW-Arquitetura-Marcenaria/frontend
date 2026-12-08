import type { AssinaturaContrato, AssinaturaSignatarioRequest, ProjetoResumo } from "@/models/Assinatura";

// Mock local (VITE_USE_MOCK=true). Simula o backend: o envio demora ~2s e, a cada "Atualizar status" feito
// 20s+ após a última atualização, um signatário pendente passa para ASSINADO (simulando o webhook da Clicksign).
//
// Gatilhos para testar erros no envio (pelo nome do arquivo PDF):
//   "400" -> 400 com details por campo | "403" | "404" | "409" | "502" | "500" | "rede" -> erro de rede
// Gatilho na listagem: projeto id 3 -> falha de carregamento (500) na 1ª tentativa; projeto 2 -> vazio.

const KEY = "bw-mock-assinaturas-v1";
const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

const PROJETOS: ProjetoResumo[] = [
  { id: 1, clienteId: 1, tituloProjeto: "Cozinha planejada — Casa Aroeira", valorTotal: 48500, status: "EM_ANDAMENTO" },
  { id: 2, clienteId: 2, tituloProjeto: "Closet suíte — Apto Jardins (sem contratos)", valorTotal: 32000, status: "EM_ANDAMENTO" },
  { id: 3, clienteId: 3, tituloProjeto: "Escritório — Estúdio Oliva (falha ao carregar 1x)", valorTotal: 27800, status: "EM_ANDAMENTO" },
];

function seed(): AssinaturaContrato[] {
  return [
    {
      id: 1, projetoId: 1, envelopeId: "env-1", documentId: "doc-1", nomeArquivo: "contrato-cozinha.pdf", status: "CONCLUIDO",
      dataEnvio: "2026-11-20T10:15:00", dataAtualizacao: "2026-11-22T16:40:00",
      signatarios: [{ id: 1, nome: "Erick Sampaio", email: "erick@exemplo.com", status: "ASSINADO" }, { id: 2, nome: "Bianca BW", email: "bianca@bw.com", status: "ASSINADO" }],
    },
    {
      id: 2, projetoId: 1, envelopeId: "env-2", documentId: "doc-2", nomeArquivo: "aditivo-cozinha.pdf", status: "ENVIADO",
      dataEnvio: "2026-11-30T09:00:00", dataAtualizacao: "2026-11-30T09:00:00",
      signatarios: [{ id: 3, nome: "Erick Sampaio", email: "erick@exemplo.com", status: "PENDENTE" }, { id: 4, nome: "Walmir BW", email: "walmir@bw.com", status: "PENDENTE" }],
    },
    {
      id: 3, projetoId: 1, envelopeId: "env-3", documentId: "doc-3", nomeArquivo: "contrato-antigo.pdf", status: "RECUSADO",
      dataEnvio: "2026-10-05T14:00:00", dataAtualizacao: "2026-10-06T08:30:00",
      signatarios: [{ id: 5, nome: "Cliente Teste", email: "cliente@exemplo.com", status: "RECUSADO" }],
    },
    {
      id: 4, projetoId: 3, envelopeId: "env-4", documentId: "doc-4", nomeArquivo: "contrato-escritorio.pdf", status: "RASCUNHO",
      dataEnvio: "2026-11-28T11:00:00", dataAtualizacao: "2026-11-28T11:00:00",
      signatarios: [{ id: 6, nome: "Rafael Mendes", email: "rafael@exemplo.com", status: "PENDENTE" }],
    },
  ];
}

function ler(): AssinaturaContrato[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as AssinaturaContrato[];
  } catch { /* ignore */ }
  return seed();
}
function salvar(l: AssinaturaContrato[]) {
  try { sessionStorage.setItem(KEY, JSON.stringify(l)); } catch { /* ignore */ }
}

// Erro no mesmo formato do axios para passar por traduzirErro
function httpError(status: number, message: string, details: string[] | null = null) {
  return Object.assign(new Error(message), {
    isAxiosError: true,
    response: { status, data: { timestamp: new Date().toISOString(), status, error: "Erro", message, path: "/mock", details } },
  });
}

let falhouProjeto3 = false;
const nowIso = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

export const assinaturasMock = {
  async projetos() { await delay(300); return PROJETOS; },

  async list(projetoId: number): Promise<AssinaturaContrato[]> {
    await delay(600);
    if (projetoId === 3 && !falhouProjeto3) { falhouProjeto3 = true; throw httpError(500, "Erro interno"); }
    const todos = ler();
    // simula webhook: avança um signatário pendente por refresh
    let mudou = false;
    for (const a of todos) {
      if (a.projetoId !== projetoId || a.status !== "ENVIADO") continue;
      // só avança se passaram >20s desde a última atualização (evita assinar logo após o envio)
      if (Date.now() - new Date(a.dataAtualizacao ?? 0).getTime() < 20_000) continue;
      const p = a.signatarios.find(s => s.status === "PENDENTE");
      if (p) { p.status = "ASSINADO"; mudou = true; }
      if (a.signatarios.every(s => s.status === "ASSINADO")) a.status = "CONCLUIDO";
      if (mudou) a.dataAtualizacao = nowIso();
      break;
    }
    if (mudou) salvar(todos);
    return todos.filter(a => a.projetoId === projetoId).sort((x, y) => y.id - x.id);
  },

  async get(projetoId: number, id: number) {
    const a = ler().find(x => x.projetoId === projetoId && x.id === id);
    if (!a) throw httpError(404, "Assinatura não encontrada");
    return a;
  },

  async send(projetoId: number, arquivo: File, sigs: AssinaturaSignatarioRequest[]): Promise<AssinaturaContrato> {
    await delay(2000);
    const n = arquivo.name.toLowerCase();
    if (n.includes("rede")) throw Object.assign(new Error("Network Error"), { isAxiosError: true, response: undefined });
    if (n.includes("400")) throw httpError(400, "Erro de validação", ["signatarios[0].email: E-mail do signatário inválido"]);
    if (n.includes("413")) throw httpError(413, "O arquivo ou a requisição excede o limite de upload permitido.");
    if (n.includes("403")) throw httpError(403, "Forbidden");
    if (n.includes("404")) throw httpError(404, "Projeto não encontrado");
    if (n.includes("409")) throw httpError(409, "Conflito de estado");
    if (n.includes("502")) throw httpError(502, "Falha ao se comunicar com a Clicksign");
    if (n.includes("500")) throw httpError(500, "Erro interno");
    const todos = ler();
    const id = Math.max(0, ...todos.map(a => a.id)) + 1;
    let sid = Math.max(0, ...todos.flatMap(a => a.signatarios.map(s => s.id)));
    const nova: AssinaturaContrato = {
      id, projetoId, envelopeId: `env-${id}`, documentId: `doc-${id}`, nomeArquivo: arquivo.name,
      status: "ENVIADO", dataEnvio: nowIso(), dataAtualizacao: nowIso(),
      signatarios: sigs.map(s => ({ id: ++sid, nome: s.nome, email: s.email, status: "PENDENTE" })),
    };
    salvar([...todos, nova]);
    return nova;
  },
};
