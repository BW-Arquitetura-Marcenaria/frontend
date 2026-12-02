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

export async function listarProjetos(): Promise<ProjetoResumo[]> {
  if (USE_MOCK) return mock.projetos();
  const resp = await axios.get<Page<ProjetoResumo>>("/v1/projetos", {
    params: { page: 0, size: 100, sort: "id,desc" },
  });
  return resp.data.content ?? [];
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
