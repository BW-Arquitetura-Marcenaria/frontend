import axios from "axios";
import type { ApiErrorResponse } from "@/models/Assinatura";

export const onlyDigits = (v: string) => v.replace(/\D/g, "");

export function maskCpf(v: string): string {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

// Telefone nacional: (DD) 9XXXX-XXXX ou (DD) XXXX-XXXX
export function maskTelefone(v: string): string {
  let digits = onlyDigits(v);
  // O backend não aceita DDI: remove +55 colado/digitado (DDD + 8/9 dígitos = 10/11).
  if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
  const d = digits.slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function cpfValido(cpf: string): boolean {
  const d = onlyDigits(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

// Limite do backend (multipart max-file-size: 10MB e validação no service).
export const TAMANHO_MAX_BYTES = 10 * 1024 * 1024;

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export type ErroApi = {
  status: number | null;
  message: string;
  /** mensagens por campo, extraídas de details ("signatarios[0].email: mensagem") */
  detalhes: string[];
};

/** Converte erros HTTP em mensagens amigáveis. Não registra payloads nem dados pessoais. */
export function traduzirErro(err: unknown, contexto: "listar" | "enviar" = "listar"): ErroApi {
  if (!axios.isAxiosError(err)) {
    return { status: null, message: "Ocorreu um erro inesperado. Tente novamente.", detalhes: [] };
  }
  const status = err.response?.status ?? null;
  const body = (err.response?.data ?? null) as Partial<ApiErrorResponse> | null;
  const backendMsg = body && typeof body === "object" && typeof body.message === "string" ? body.message : "";
  const detalhes = body && typeof body === "object" && Array.isArray(body.details) ? body.details.filter(d => typeof d === "string") : [];

  switch (status) {
    case 400:
    case 422:
      return { status, message: backendMsg || "Dados inválidos. Revise os campos e tente novamente.", detalhes };
    case 401:
      return { status, message: "Sua sessão expirou. Faça login novamente.", detalhes: [] };
    case 403:
      return { status, message: "Você não tem permissão para realizar esta operação.", detalhes: [] };
    case 404:
      return { status, message: "Projeto ou assinatura não encontrado.", detalhes: [] };
    case 409:
      return { status, message: "O estado dos dados mudou. Atualize a lista e tente novamente.", detalhes: [] };
    case 413:
      return { status, message: "O arquivo excede o limite de 10 MB.", detalhes: [] };
    case 502:
      return {
        status,
        message: contexto === "enviar"
          ? "Não foi possível se comunicar com o serviço de assinatura. Tente novamente em instantes."
          : "Serviço de assinatura indisponível no momento.",
        detalhes: [],
      };
    default:
      return {
        status,
        message: contexto === "enviar"
          ? "Não foi possível enviar o contrato agora. Verifique sua conexão e tente novamente."
          : "Não foi possível carregar os contratos agora. Tente novamente.",
        detalhes: [],
      };
  }
}

/** "signatarios[1].email: msg" -> { index: 1, campo: "email", msg } */
export function mapearErrosDeCampo(detalhes: string[]): { geral: string[]; porCampo: Record<string, string> } {
  const porCampo: Record<string, string> = {};
  const geral: string[] = [];
  for (const d of detalhes) {
    const m = /^(?:signatarios)?\[(\d+)\]\.(\w+):\s*(.+)$/.exec(d);
    if (m) porCampo[`${m[1]}.${m[2]}`] = m[3];
    else geral.push(d);
  }
  return { geral, porCampo };
}
