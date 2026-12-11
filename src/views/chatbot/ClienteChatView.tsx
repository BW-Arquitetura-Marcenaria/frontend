import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  enviarMensagemAssistente,
  enviarMensagemCliente,
  listarMensagensCliente,
  marcarMensagensClienteLidas,
  obterConversaAssistente,
  type MensagemAssistente,
  type MensagemChat,
} from "@/api/chat";
import { dataHoraChat, erroChat, juntarMensagens } from "./chatUtils";

type FaseChat = "carregando" | "assistente" | "humano";

function MensagemAssistenteItem({ mensagem, indice }: { mensagem: MensagemAssistente; indice: number }) {
  const doCliente = mensagem.autor === "CLIENTE";
  return (
    <div key={`${mensagem.enviadoEm}-${indice}`} className={`flex ${doCliente ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[85%] flex-col ${doCliente ? "items-end" : "items-start"}`}>
        {!doCliente && <span className="mb-1 font-mono text-[9px] uppercase tracking-[.14em] text-bw-dourado">Assistente BW</span>}
        <p className={`whitespace-pre-wrap break-words rounded-sm px-5 py-3.5 text-[13px] leading-relaxed ${doCliente ? "bg-bw-dourado text-white" : "border border-bw-dourado/25 bg-bw-dourado/10 text-white/90"}`}>{mensagem.texto}</p>
        <span className="mt-1 font-mono text-[9px] text-white/40">{dataHoraChat(mensagem.enviadoEm)}</span>
      </div>
    </div>
  );
}

export default function ClienteChatView() {
  const [historicoAssistente, setHistoricoAssistente] = useState<MensagemAssistente[]>([]);
  const [mensagensHumanas, setMensagensHumanas] = useState<MensagemChat[]>([]);
  const [fase, setFase] = useState<FaseChat>("carregando");
  const [rascunho, setRascunho] = useState("");
  const [carregandoHumano, setCarregandoHumano] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroAssistente, setErroAssistente] = useState("");
  const [erroHumano, setErroHumano] = useState("");
  const [erroEnvio, setErroEnvio] = useState("");
  const maiorIdRef = useRef(0);
  const enviandoRef = useRef(false);
  const fimRef = useRef<HTMLDivElement>(null);

  const carregarHumano = useCallback(async (inicial = false) => {
    try {
      if (inicial) {
        setCarregandoHumano(true);
        maiorIdRef.current = 0;
      }
      const novas = await listarMensagensCliente(inicial ? 0 : maiorIdRef.current);
      if (novas.length) {
        maiorIdRef.current = Math.max(maiorIdRef.current, ...novas.map(mensagem => mensagem.id));
        setMensagensHumanas(atuais => juntarMensagens(inicial ? [] : atuais, novas));
        if (novas.some(mensagem => mensagem.remetente === "ADMIN")) await marcarMensagensClienteLidas();
      } else if (inicial) {
        setMensagensHumanas([]);
      }
      setErroHumano("");
    } catch (causa) {
      setErroHumano(erroChat(causa, "Não foi possível atualizar as mensagens da equipe."));
    } finally {
      if (inicial) setCarregandoHumano(false);
    }
  }, []);

  const carregarAssistente = useCallback(async () => {
    try {
      const conversa = await obterConversaAssistente();
      setHistoricoAssistente(conversa.mensagens);
      setFase(conversa.concluido ? "humano" : "assistente");
      setErroAssistente("");
    } catch (causa) {
      // Sem o histórico da IA, o atendimento humano continua disponível.
      setErroAssistente(erroChat(causa, "O histórico do assistente não pôde ser carregado."));
      setFase("humano");
    }
  }, []);

  useEffect(() => { void carregarAssistente(); }, [carregarAssistente]);

  useEffect(() => {
    if (fase !== "humano") return;
    void carregarHumano(true);
    const intervalo = window.setInterval(() => { void carregarHumano(); }, 5000);
    return () => window.clearInterval(intervalo);
  }, [fase, carregarHumano]);

  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [historicoAssistente, mensagensHumanas, fase, enviando]);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const conteudo = rascunho.trim();
    if (!conteudo || enviandoRef.current) return;
    if (conteudo.length > 2000) {
      setErroEnvio("A mensagem deve ter no máximo 2.000 caracteres.");
      return;
    }
    enviandoRef.current = true;
    setEnviando(true);
    setErroEnvio("");
    try {
      if (fase === "assistente") {
        setHistoricoAssistente(atuais => [...atuais, { autor: "CLIENTE", texto: conteudo, enviadoEm: new Date().toISOString() }]);
        setRascunho("");
        const resposta = await enviarMensagemAssistente(conteudo);
        setHistoricoAssistente(atuais => [...atuais, { autor: "ASSISTENTE", texto: resposta.resposta, enviadoEm: new Date().toISOString() }]);
        if (resposta.concluido) setFase("humano");
        return;
      }
      const mensagem = await enviarMensagemCliente(conteudo);
      maiorIdRef.current = Math.max(maiorIdRef.current, mensagem.id);
      setMensagensHumanas(atuais => juntarMensagens(atuais, [mensagem]));
      setRascunho(atual => atual.trim() === conteudo ? "" : atual);
    } catch (causa) {
      if (fase === "assistente") {
        setHistoricoAssistente(atuais => atuais.slice(0, -1));
        setRascunho(conteudo);
      }
      setErroEnvio(erroChat(causa, fase === "assistente" ? "Não foi possível falar com o assistente. Tente novamente." : "Não foi possível enviar a mensagem."));
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  const mostrandoHumano = fase === "humano";
  const temHistoricoAssistente = historicoAssistente.length > 0;
  const titulo = mostrandoHumano ? "Equipe BW Arquitetura" : "Assistente BW";
  const subtitulo = mostrandoHumano ? "Atendimento por mensagens" : "Planejamento do seu projeto";

  return (
    <div className="flex h-full w-full flex-col rounded-sm border border-white/10 bg-[#16130f]/45 shadow-xl backdrop-blur-xl">
      <div className="flex items-center gap-4 border-b border-white/10 px-6 py-5">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-bw-dourado/30 bg-bw-dourado/10 text-bw-dourado" aria-hidden="true">BW</div>
        <div><h2 className="font-display text-base tracking-wide text-white">{titulo}</h2><p className="mt-0.5 font-mono text-[9px] uppercase tracking-[.18em] text-white/40">{subtitulo}</p></div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-6" aria-live="polite">
        {fase === "carregando" && <p className="text-xs text-white/50" role="status">Carregando conversa...</p>}
        {erroAssistente && <p className="border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/65" role="alert">{erroAssistente} <button className="text-bw-dourado underline" onClick={() => void carregarAssistente()}>Tentar novamente</button></p>}

        {temHistoricoAssistente && (
          <section className="flex flex-col gap-5" aria-label="Histórico com o assistente BW">
            {mostrandoHumano && <p className="font-mono text-[9px] uppercase tracking-[.18em] text-white/40">Histórico com o assistente</p>}
            {historicoAssistente.map((mensagem, indice) => <MensagemAssistenteItem key={`${mensagem.enviadoEm}-${indice}`} mensagem={mensagem} indice={indice} />)}
          </section>
        )}

        {mostrandoHumano && (
          <>
            {temHistoricoAssistente && <div className="flex items-center gap-3 py-2 text-[9px] font-mono uppercase tracking-[.16em] text-bw-dourado before:h-px before:flex-1 before:bg-bw-dourado/30 after:h-px after:flex-1 after:bg-bw-dourado/30">Atendimento com a equipe BW</div>}
            {carregandoHumano && <p className="text-xs text-white/50" role="status">Carregando mensagens...</p>}
            {erroHumano && <p className="text-xs text-red-300" role="alert">{erroHumano} <button className="underline" onClick={() => void carregarHumano(true)}>Tentar novamente</button></p>}
            {!carregandoHumano && !erroHumano && !mensagensHumanas.length && <p className="text-center text-xs text-white/50">Envie uma mensagem para começar a conversa com a equipe.</p>}
            {mensagensHumanas.map(mensagem => {
              const doCliente = mensagem.remetente === "CLIENTE";
              return <div key={mensagem.id} className={`flex ${doCliente ? "justify-end" : "justify-start"}`}><div className={`flex max-w-[85%] flex-col ${doCliente ? "items-end" : "items-start"}`}><p className={`whitespace-pre-wrap break-words rounded-sm px-5 py-3.5 text-[13px] leading-relaxed ${doCliente ? "bg-bw-dourado text-white" : "border border-white/10 bg-white/5 text-white/90"}`}>{mensagem.conteudo}</p><span className="mt-1 font-mono text-[9px] text-white/40">{dataHoraChat(mensagem.criadoEm)}</span></div></div>;
            })}
          </>
        )}
        {!mostrandoHumano && !temHistoricoAssistente && fase !== "carregando" && <p className="text-center text-xs text-white/50">Conte um pouco sobre o ambiente que deseja transformar.</p>}
        <div ref={fimRef} />
      </div>

      {fase !== "carregando" && (
        <form onSubmit={evento => void enviar(evento)} className="border-t border-white/10 bg-white/[.02] px-5 py-5">
          {erroEnvio && <p className="mb-2 text-xs text-red-300" role="alert">{erroEnvio}</p>}
          <div className="flex items-end gap-3"><input aria-label={mostrandoHumano ? "Mensagem para a equipe BW" : "Mensagem para o assistente BW"} value={rascunho} onChange={evento => setRascunho(evento.target.value)} maxLength={2000} disabled={enviando} placeholder={mostrandoHumano ? "Escreva sua mensagem..." : "Conte sobre o seu projeto..."} className="min-w-0 flex-1 border-0 border-b border-white/20 bg-transparent py-2.5 text-[13px] text-white placeholder-white/30 transition-colors focus:border-bw-dourado focus:outline-none disabled:cursor-wait disabled:opacity-50" /><button type="submit" aria-label="Enviar mensagem" disabled={enviando || !rascunho.trim()} className="flex h-10 flex-shrink-0 items-center justify-center border border-bw-dourado/40 bg-bw-dourado/10 px-3 text-xs text-bw-dourado transition-colors hover:bg-bw-dourado hover:text-white disabled:cursor-not-allowed disabled:opacity-40">{enviando ? (mostrandoHumano ? "Enviando..." : "Aguarde...") : "Enviar"}</button></div>
          <p className="mt-1 text-right font-mono text-[9px] text-white/40">{rascunho.length}/2000</p>
        </form>
      )}
    </div>
  );
}
