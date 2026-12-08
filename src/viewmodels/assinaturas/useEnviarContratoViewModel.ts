import { useCallback, useState } from "react";
import type { AssinaturaSignatarioRequest } from "@/models/Assinatura";
import {
  TAMANHO_MAX_BYTES, cpfValido, emailValido, mapearErrosDeCampo, maskCpf, maskTelefone, onlyDigits,
} from "@/utils/assinaturaForm";

export type SignatarioForm = { key: number; nome: string; email: string; telefone: string; cpf: string };
export type CampoSignatario = "nome" | "email" | "telefone" | "cpf";

const novoSig = (key: number): SignatarioForm => ({ key, nome: "", email: "", telefone: "", cpf: "" });

export function validarArquivoPdf(f: File | null): string {
  if (!f) return "Selecione o arquivo PDF do contrato.";
  const pdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
  if (!pdf) return "Apenas arquivos PDF são aceitos.";
  if (f.size === 0) return "O arquivo está vazio.";
  if (f.size > TAMANHO_MAX_BYTES) return "O contrato deve ter no máximo 10 MB.";
  return "";
}

type Params = {
  serverError: { message: string; detalhes: string[] } | null;
  onSubmit: (arquivo: File, sigs: AssinaturaSignatarioRequest[]) => Promise<boolean>;
  onClearError: () => void;
};

/** ViewModel do formulário de envio: estado, máscaras, validação e montagem do payload. */
export function useEnviarContratoViewModel({ serverError, onSubmit, onClearError }: Params) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arquivoErro, setArquivoErro] = useState("");
  const [sigs, setSigs] = useState<SignatarioForm[]>([novoSig(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [tentou, setTentou] = useState(false);

  const escolherArquivo = useCallback((f: File | null) => {
    onClearError();
    if (!f) return;
    const msg = validarArquivoPdf(f);
    setArquivoErro(msg);
    setArquivo(msg ? null : f);
  }, [onClearError]);

  const removerArquivo = useCallback(() => { setArquivo(null); onClearError(); }, [onClearError]);

  const setCampo = useCallback((key: number, campo: CampoSignatario, valor: string) => {
    onClearError();
    const v = campo === "cpf" ? maskCpf(valor) : campo === "telefone" ? maskTelefone(valor) : valor;
    setSigs(list => list.map(s => (s.key === key ? { ...s, [campo]: v } : s)));
  }, [onClearError]);

  const adicionarSignatario = useCallback(() => {
    setSigs(l => [...l, novoSig(nextKey)]);
    setNextKey(k => k + 1);
  }, [nextKey]);

  const removerSignatario = useCallback((key: number) => {
    setSigs(l => (l.length > 1 ? l.filter(s => s.key !== key) : l)); // mantém no mínimo 1
  }, []);

  const validar = (): boolean => {
    const e: Record<string, string> = {};
    const aErr = validarArquivoPdf(arquivo);
    setArquivoErro(aErr);
    sigs.forEach((s, i) => {
      if (!s.nome.trim()) e[`${i}.nome`] = "Informe o nome.";
      if (!s.email.trim()) e[`${i}.email`] = "Informe o e-mail.";
      else if (!emailValido(s.email)) e[`${i}.email`] = "E-mail inválido.";
      if (s.cpf && !cpfValido(s.cpf)) e[`${i}.cpf`] = "CPF inválido.";
      const t = onlyDigits(s.telefone);
      if (t && (t.length < 10 || t.length > 11)) e[`${i}.telefone`] = "Telefone deve ter DDD + número.";
    });
    setErros(e);
    return !aErr && Object.keys(e).length === 0;
  };

  /** Retorna true quando o envio foi concluído com sucesso. */
  const submit = async (): Promise<boolean> => {
    setTentou(true);
    if (!validar() || !arquivo) return false;
    const payload: AssinaturaSignatarioRequest[] = sigs.map(s => {
      const item: AssinaturaSignatarioRequest = { nome: s.nome.trim(), email: s.email.trim() };
      if (s.cpf) item.cpf = maskCpf(s.cpf); // 000.000.000-00
      const tel = onlyDigits(s.telefone);
      if (tel) item.telefone = tel; // DDD + número, só dígitos
      return item;
    });
    return onSubmit(arquivo, payload);
  };

  const { geral, porCampo } = mapearErrosDeCampo(serverError?.detalhes ?? []);
  const erroCampo = (i: number, campo: CampoSignatario) => erros[`${i}.${campo}`] || porCampo[`${i}.${campo}`] || "";
  const campoInvalido = (i: number, campo: CampoSignatario) => !!erroCampo(i, campo) && (tentou || !!porCampo[`${i}.${campo}`]);

  return {
    arquivo, arquivoErro,
    sigs, erroCampo, campoInvalido, errosGerais: geral,
    escolherArquivo, removerArquivo, setCampo, adicionarSignatario, removerSignatario, submit,
  } as const;
}
