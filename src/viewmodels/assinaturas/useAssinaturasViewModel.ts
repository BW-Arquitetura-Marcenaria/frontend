import { useCallback, useEffect, useRef, useState } from "react";
import { enviarContrato, listarAssinaturas, listarProjetos } from "@/api/assinaturas";
import type { AssinaturaContrato, AssinaturaSignatarioRequest, ProjetoResumo } from "@/models/Assinatura";
import { getPerfilAtual } from "@/api/auth";
import { traduzirErro, type ErroApi } from "@/utils/assinaturaForm";

export function useAssinaturasViewModel() {
  const isAdmin = getPerfilAtual() === "ADMIN" || import.meta.env.VITE_USE_MOCK === "true";
  const [sucesso, setSucesso] = useState("");
  const [projetos, setProjetos] = useState<ProjetoResumo[]>([]);
  const [projetosErro, setProjetosErro] = useState<ErroApi | null>(null);
  const [projetosLoading, setProjetosLoading] = useState(true);
  const [projetoId, setProjetoId] = useState<number | null>(null);

  const [assinaturas, setAssinaturas] = useState<AssinaturaContrato[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ErroApi | null>(null);

  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<ErroApi | null>(null);
  const sendingRef = useRef(false); // evita double submit
  const reqId = useRef(0); // ignora respostas de projetos antigos

  useEffect(() => {
    let ativo = true;
    setProjetosLoading(true);
    listarProjetos()
      .then(p => { if (ativo) { setProjetos(p); setProjetosErro(null); } })
      .catch(e => { if (ativo) setProjetosErro(traduzirErro(e)); })
      .finally(() => { if (ativo) setProjetosLoading(false); });
    return () => { ativo = false; };
  }, []);

  const carregar = useCallback(async (id: number | null) => {
    const current = ++reqId.current;
    if (id === null) { setAssinaturas([]); setError(null); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const data = await listarAssinaturas(id);
      if (reqId.current === current) setAssinaturas(data);
    } catch (e) {
      if (reqId.current === current) setError(traduzirErro(e));
    } finally {
      if (reqId.current === current) setLoading(false);
    }
  }, []);

  useEffect(() => { setSucesso(""); void carregar(projetoId); }, [projetoId, carregar]);

  const atualizar = useCallback(() => carregar(projetoId), [carregar, projetoId]);

  const enviar = useCallback(async (arquivo: File, signatarios: AssinaturaSignatarioRequest[]) => {
    if (projetoId === null || sendingRef.current) return false;
    sendingRef.current = true;
    setSending(true);
    setSendError(null);
    try {
      await enviarContrato(projetoId, arquivo, signatarios);
      setSucesso("Contrato enviado para assinatura com sucesso.");
      await carregar(projetoId);
      return true;
    } catch (e) {
      setSendError(traduzirErro(e, "enviar"));
      return false;
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [projetoId, carregar]);

  const limparErroEnvio = useCallback(() => setSendError(null), []);
  const prepararEnvio = useCallback(() => { setSucesso(""); setSendError(null); }, []);

  return {
    projetos, projetosErro, projetosLoading, projetoId, setProjetoId,
    assinaturas, loading, error, atualizar,
    isAdmin, sucesso, sending, sendError, enviar, limparErroEnvio, prepararEnvio,
  } as const;
}
