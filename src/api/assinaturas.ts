import axios from "@/api/axios";
import type { Page } from "@/models/Referencia";
import type {
  AssinaturaContrato,
  AssinaturaSignatarioRequest,
  ProjetoResumo,
} from "@/models/Assinatura";

import { assinaturasMock as mock } from "@/api/mocks/assinaturasMock";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

// Apenas rotas internas do backend BW. Toda a orquestração da Clicksign é responsabilidade do backend.

const PROJETOS_POR_PAGINA = 100;
const PROJETOS_MAX_PAGINAS = 20; // trava de segurança (até 2.000 projetos)

// Carrega todas as páginas de /v1/projetos (o backend pagina; padrão = 10 por página).
export async function listarProjetos(): Promise<ProjetoResumo[]> {
  if (USE_MOCK) return mock.projetos();
  const todos: ProjetoResumo[] = [];
  for (let page = 0; page < PROJETOS_MAX_PAGINAS; page++) {
    const resp = await axios.get<Page<ProjetoResumo>>("/v1/projetos", {
      params: { page, size: PROJETOS_POR_PAGINA, sort: "id,desc" },
    });
    todos.push(...(resp.data.content ?? []));
    if (page + 1 >= (resp.data.totalPages ?? 1)) break;
  }
  return todos;
}

export async function listarAssinaturas(projetoId: number): Promise<AssinaturaContrato[]> {
  if (USE_MOCK) return mock.list(projetoId);
  const resp = await axios.get<AssinaturaContrato[]>(`/v1/projetos/${projetoId}/assinaturas`);
  return resp.data;
}

export async function buscarAssinatura(projetoId: number, id: number): Promise<AssinaturaContrato> {
  if (USE_MOCK) return mock.get(projetoId, id);
  const resp = await axios.get<AssinaturaContrato>(`/v1/projetos/${projetoId}/assinaturas/${id}`);
  return resp.data;
}

export async function enviarContrato(
  projetoId: number,
  arquivo: File,
  signatarios: AssinaturaSignatarioRequest[],
): Promise<AssinaturaContrato> {
  if (USE_MOCK) return mock.send(projetoId, arquivo, signatarios);
  const form = new FormData();
  form.append("arquivo", arquivo, arquivo.name);
  // @RequestPart("signatarios") List<DTO>: a parte precisa declarar application/json.
  form.append("signatarios", new Blob([JSON.stringify(signatarios)], { type: "application/json" }));
  // Sem Content-Type manual: o navegador gera o boundary. Timeout maior pois o backend executa várias etapas na Clicksign.
  const resp = await axios.post<AssinaturaContrato>(`/v1/projetos/${projetoId}/assinaturas`, form, {
    timeout: 120_000,
  });
  return resp.data;
}
