// Tipos espelhando os DTOs do backend (AssinaturaContratoGetResponseDTO, AssinaturaSignatarioGetResponseDTO,
// AssinaturaSignatarioPostRequestDTO e ApiErrorResponse).

export type StatusAssinatura = "RASCUNHO" | "ENVIADO" | "CONCLUIDO" | "CANCELADO" | "RECUSADO";
export type StatusSignatario = "PENDENTE" | "ASSINADO" | "RECUSADO";

export type AssinaturaSignatario = {
  id: number;
  nome: string;
  email: string;
  // string para tolerar valores novos do backend sem quebrar a tela
  status: StatusSignatario | string;
};

export type AssinaturaContrato = {
  id: number;
  projetoId: number;
  envelopeId: string | null;
  documentId: string | null;
  nomeArquivo: string | null;
  status: StatusAssinatura | string;
  dataEnvio: string | null; // LocalDateTime ISO, sem fuso
  dataAtualizacao: string | null;
  signatarios: AssinaturaSignatario[];
};

export type AssinaturaSignatarioRequest = {
  nome: string;
  email: string;
  cpf?: string;
  telefone?: string;
};

export type ApiErrorResponse = {
  timestamp?: string;
  status: number;
  error?: string;
  message?: string;
  path?: string;
  details?: string[] | null;
};

export type ProjetoResumo = {
  id: number;
  clienteId: number;
  tituloProjeto: string;
  valorTotal?: number | string | null;
  status?: string;
};
