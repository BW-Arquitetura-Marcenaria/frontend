import { useEffect, useId, useRef, useState } from "react";
import FeedbackMessage from "@/components/FeedbackMessage";
import { getPerfilAtual } from "@/api/auth";
import { useAssinaturasViewModel } from "@/viewmodels/assinaturas/useAssinaturasViewModel";
import type { AssinaturaContrato, AssinaturaSignatario, AssinaturaSignatarioRequest } from "@/models/Assinatura";
import {
  TAMANHO_MAX_SUGERIDO, cpfValido, emailValido, formatarData, formatarTamanho,
  mapearErrosDeCampo, maskCpf, maskTelefone, onlyDigits,
} from "@/utils/assinaturaForm";

// ── Badges ────────────────────────────────────────────────────────────────
const STATUS_CONTRATO: Record<string, { label: string; cls: string }> = {
  RASCUNHO: { label: "Rascunho", cls: "border-bw-border bg-bw-areia text-bw-madeira" },
  ENVIADO: { label: "Enviado", cls: "border-blue-300 bg-blue-50 text-blue-800" },
  CONCLUIDO: { label: "Concluído", cls: "border-green-300 bg-green-50 text-green-800" },
  CANCELADO: { label: "Cancelado", cls: "border-neutral-400 bg-neutral-100 text-neutral-600" },
  RECUSADO: { label: "Recusado", cls: "border-red-300 bg-red-50 text-red-800" },
};
const STATUS_SIGNATARIO: Record<string, { label: string; cls: string }> = {
  PENDENTE: { label: "Pendente", cls: "border-amber-300 bg-amber-50 text-amber-800" },
  ASSINADO: { label: "Assinado", cls: "border-green-300 bg-green-50 text-green-800" },
  RECUSADO: { label: "Recusado", cls: "border-red-300 bg-red-50 text-red-800" },
};
const FALLBACK = "border-bw-border bg-bw-white text-bw-muted";

function Badge({ value, map }: { value: string; map: Record<string, { label: string; cls: string }> }) {
  const item = map[value];
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${item?.cls ?? FALLBACK}`}>
      {item?.label ?? (value ? String(value) : "Desconhecido")}
    </span>
  );
}

function resumoSignatarios(s: AssinaturaSignatario[] | null | undefined): string {
  const lista = s ?? [];
  if (lista.length === 0) return "Sem signatários";
  const assinados = lista.filter(x => x.status === "ASSINADO").length;
  return `${assinados} de ${lista.length} assinado${lista.length > 1 ? "s" : ""}`;
}

// ── Formulário ────────────────────────────────────────────────────────────
type SigForm = { key: number; nome: string; email: string; telefone: string; cpf: string };
const novoSig = (key: number): SigForm => ({ key, nome: "", email: "", telefone: "", cpf: "" });
const inputCls = "w-full rounded-md border border-bw-border bg-bw-white px-3 py-2 text-sm placeholder-bw-ph focus:border-bw-dourado focus:outline-none focus:ring-1 focus:ring-bw-dourado aria-[invalid=true]:border-red-500";
const labelCls = "mb-1 block font-mono text-xs font-medium uppercase tracking-wider text-bw-preto";

function EnviarContratoModal({
  projetoNome, sending, serverError, onSubmit, onClose, onClearError,
}: {
  projetoNome: string;
  sending: boolean;
  serverError: { message: string; detalhes: string[] } | null;
  onSubmit: (arquivo: File, sigs: AssinaturaSignatarioRequest[]) => Promise<boolean>;
  onClose: () => void;
  onClearError: () => void;
}) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const fileInput = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const nextKey = useRef(2);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arquivoErro, setArquivoErro] = useState("");
  const [sigs, setSigs] = useState<SigForm[]>([novoSig(1)]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [tentou, setTentou] = useState(false);

  // Esc fecha (exceto enviando) e Tab fica preso no diálogo
  const sendingRef = useRef(sending);
  const closeRef = useRef(onClose);
  sendingRef.current = sending;
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>("input,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sendingRef.current) { closeRef.current(); return; }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const f = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]):not([type=hidden])"));
      if (f.length === 0) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, []);

  const validarArquivo = (f: File | null): string => {
    if (!f) return "Selecione o arquivo PDF do contrato.";
    const pdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
    if (!pdf) return "Apenas arquivos PDF são aceitos.";
    if (f.size === 0) return "O arquivo está vazio.";
    return "";
  };

  const escolherArquivo = (f: File | null) => {
    onClearError();
    if (!f) return;
    const msg = validarArquivo(f);
    setArquivoErro(msg);
    setArquivo(msg ? null : f);
    if (fileInput.current) fileInput.current.value = "";
  };

  const setSig = (key: number, patch: Partial<SigForm>) => {
    onClearError();
    setSigs(list => list.map(s => (s.key === key ? { ...s, ...patch } : s)));
  };

  const validar = (): boolean => {
    const e: Record<string, string> = {};
    const aErr = validarArquivo(arquivo);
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

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (sending) return;
    setTentou(true);
    if (!validar() || !arquivo) return;
    const payload: AssinaturaSignatarioRequest[] = sigs.map(s => {
      const item: AssinaturaSignatarioRequest = { nome: s.nome.trim(), email: s.email.trim() };
      if (s.cpf) item.cpf = maskCpf(s.cpf); // 000.000.000-00
      const tel = onlyDigits(s.telefone);
      if (tel) item.telefone = tel; // DDD + número, só dígitos
      return item;
    });
    const ok = await onSubmit(arquivo, payload);
    if (ok) onClose();
  };

  const { geral, porCampo } = mapearErrosDeCampo(serverError?.detalhes ?? []);
  const erroCampo = (i: number, campo: string) => erros[`${i}.${campo}`] || porCampo[`${i}.${campo}`] || "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/60 p-4 backdrop-blur-sm"
      onMouseDown={e => { if (e.target === e.currentTarget && !sending) onClose(); }}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-busy={sending}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-bw-border bg-bw-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-bw-border bg-bw-areia px-5 py-4">
          <div>
            <h2 id={titleId} className="text-xl font-semibold tracking-tight text-bw-preto">Enviar contrato para assinatura</h2>
            <p className="text-sm text-bw-muted">Projeto: {projetoNome}</p>
          </div>
          <button type="button" onClick={onClose} disabled={sending} aria-label="Fechar"
            className="text-sm uppercase tracking-wider text-bw-madeira hover:text-bw-preto disabled:opacity-40">Fechar</button>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col overflow-hidden">
          <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5">
            {serverError && (
              <div role="alert" className="rounded-md border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-700">
                <p>{serverError.message}</p>
                {geral.length > 0 && <ul className="mt-1 list-disc pl-5">{geral.map(g => <li key={g}>{g}</li>)}</ul>}
              </div>
            )}

            <div>
              <label htmlFor={`${uid}-arquivo`} className={labelCls}>Contrato (PDF)</label>
              <input ref={fileInput} id={`${uid}-arquivo`} type="file" accept="application/pdf,.pdf" disabled={sending}
                aria-invalid={!!arquivoErro} aria-describedby={arquivoErro ? `${uid}-arquivo-err` : undefined}
                onChange={e => escolherArquivo(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-bw-border file:bg-bw-areia file:px-3 file:py-2 file:text-sm file:text-bw-preto hover:file:bg-bw-hover" />
              {arquivo && (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-bw-border bg-bw-areia/50 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate text-bw-preto" title={arquivo.name}>{arquivo.name}</span>
                  <span className="flex shrink-0 items-center gap-3 text-bw-muted">
                    {formatarTamanho(arquivo.size)}
                    <button type="button" disabled={sending} onClick={() => { setArquivo(null); onClearError(); }}
                      aria-label="Remover arquivo selecionado" className="text-bw-madeira underline hover:text-bw-preto disabled:opacity-40">Remover</button>
                  </span>
                </div>
              )}
              {arquivo && arquivo.size > TAMANHO_MAX_SUGERIDO && (
                <p className="mt-1 text-xs text-amber-700">Arquivo acima de 1 MB: o servidor pode recusar o envio dependendo da configuração.</p>
              )}
              {arquivoErro && <p id={`${uid}-arquivo-err`} role="alert" className="mt-1 text-xs text-red-600">{arquivoErro}</p>}
            </div>

            <fieldset className="flex flex-col gap-3" disabled={sending}>
              <legend className={labelCls}>Signatários</legend>
              {sigs.map((s, i) => {
                const f = (c: string) => `${uid}-${s.key}-${c}`;
                const field = (campo: keyof Omit<SigForm, "key">, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, onChange: (v: string) => void) => {
                  const err = erroCampo(i, campo);
                  return (
                    <div>
                      <label htmlFor={f(campo)} className={labelCls}>{label}</label>
                      <input id={f(campo)} value={s[campo]} onChange={e => onChange(e.target.value)} className={inputCls}
                        aria-invalid={!!err && (tentou || !!porCampo[`${i}.${campo}`])} aria-describedby={err ? `${f(campo)}-err` : undefined} {...props} />
                      {err && <p id={`${f(campo)}-err`} role="alert" className="mt-1 text-xs text-red-600">{err}</p>}
                    </div>
                  );
                };
                return (
                  <div key={s.key} className="rounded-md border border-bw-border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium text-bw-madeira">Signatário {i + 1}</span>
                      {sigs.length > 1 && (
                        <button type="button" onClick={() => setSigs(l => l.filter(x => x.key !== s.key))}
                          aria-label={`Remover signatário ${i + 1}`} className="text-xs text-red-600 underline hover:text-red-800">Remover</button>
                      )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {field("nome", "Nome", { type: "text", autoComplete: "off", placeholder: "Nome completo" }, v => setSig(s.key, { nome: v }))}
                      {field("email", "E-mail", { type: "email", autoComplete: "off", placeholder: "email@exemplo.com" }, v => setSig(s.key, { email: v }))}
                      {field("telefone", "Telefone (opcional)", { type: "tel", inputMode: "tel", autoComplete: "off", placeholder: "(11) 99999-9999" }, v => setSig(s.key, { telefone: maskTelefone(v) }))}
                      {field("cpf", "CPF (opcional)", { type: "text", inputMode: "numeric", autoComplete: "off", placeholder: "000.000.000-00", className: `${inputCls} font-mono` }, v => setSig(s.key, { cpf: maskCpf(v) }))}
                    </div>
                  </div>
                );
              })}
              <button type="button" onClick={() => setSigs(l => [...l, novoSig(nextKey.current++)])}
                className="self-start rounded-md border border-bw-border px-3 py-1.5 text-sm text-bw-preto hover:bg-bw-hover">+ Adicionar signatário</button>
            </fieldset>
          </div>

          <div className="flex flex-col gap-3 border-t border-bw-border bg-bw-areia px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" aria-live="polite" className="text-sm text-bw-madeira">{sending ? "Enviando contrato para assinatura..." : ""}</p>
            <div className="flex gap-3">
              <button type="button" onClick={onClose} disabled={sending}
                className="rounded-md border border-bw-border px-4 py-2 text-sm text-bw-preto hover:bg-bw-hover disabled:opacity-40">Cancelar</button>
              <button type="submit" disabled={sending} aria-busy={sending}
                className="rounded-md bg-bw-dourado px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-bw-madeira disabled:cursor-wait disabled:opacity-60">
                {sending ? "Enviando..." : "Enviar para assinatura"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Card de contrato ──────────────────────────────────────────────────────
function ContratoCard({ a }: { a: AssinaturaContrato }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const sigs = a.signatarios ?? [];
  return (
    <li className="rounded-lg border border-bw-border bg-bw-white">
      <button type="button" aria-expanded={aberto} aria-controls={`${id}-det`} onClick={() => setAberto(v => !v)}
        className="flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-bw-hover sm:flex-row sm:items-center sm:justify-between">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-bw-preto">{a.nomeArquivo || `Contrato #${a.id}`}</span>
          <span className="block text-xs text-bw-muted">Enviado em {formatarData(a.dataEnvio)} · {resumoSignatarios(sigs)}</span>
        </span>
        <span className="flex items-center gap-3">
          <Badge value={a.status} map={STATUS_CONTRATO} />
          <span aria-hidden className="text-bw-muted">{aberto ? "▲" : "▼"}</span>
        </span>
      </button>
      {aberto && (
        <div id={`${id}-det`} className="border-t border-bw-border px-4 py-3 text-sm">
          <dl className="mb-3 grid gap-x-6 gap-y-1 text-bw-madeira sm:grid-cols-2">
            <div><dt className="inline text-bw-muted">Data de envio: </dt><dd className="inline">{formatarData(a.dataEnvio)}</dd></div>
            <div><dt className="inline text-bw-muted">Última atualização: </dt><dd className="inline">{formatarData(a.dataAtualizacao)}</dd></div>
          </dl>
          <h3 className="mb-2 font-mono text-xs uppercase tracking-wider text-bw-preto">Signatários</h3>
          {sigs.length === 0 ? <p className="text-bw-muted">Nenhum signatário registrado.</p> : (
            <ul className="divide-y divide-bw-border-sub rounded-md border border-bw-border">
              {sigs.map(s => (
                <li key={s.id} className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0"><span className="block truncate text-bw-preto">{s.nome}</span><span className="block truncate text-xs text-bw-muted">{s.email}</span></span>
                  <Badge value={s.status} map={STATUS_SIGNATARIO} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

// ── View ──────────────────────────────────────────────────────────────────
export default function AssinaturasView() {
  const vm = useAssinaturasViewModel();
  const isAdmin = getPerfilAtual() === "ADMIN" || import.meta.env.VITE_USE_MOCK === "true";
  const [modal, setModal] = useState(false);
  const [sucesso, setSucesso] = useState("");
  const projeto = vm.projetos.find(p => p.id === vm.projetoId) ?? null;

  useEffect(() => { setSucesso(""); }, [vm.projetoId]);

  const enviar = async (arquivo: File, sigs: AssinaturaSignatarioRequest[]) => {
    const ok = await vm.enviar(arquivo, sigs);
    if (ok) setSucesso("Contrato enviado para assinatura com sucesso.");
    return ok;
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-bw-preto sm:text-4xl">Contratos</h1>
          <p className="text-sm font-medium text-bw-muted">Assinatura eletrônica dos contratos de cada projeto</p>
        </div>
        {isAdmin && (
          <button type="button" disabled={!projeto} onClick={() => { setSucesso(""); vm.limparErroEnvio(); setModal(true); }}
            className="rounded-md bg-bw-dourado px-3 py-1.5 text-sm text-white transition-colors hover:bg-bw-madeira disabled:cursor-not-allowed disabled:opacity-50">
            + Enviar contrato
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-bw-border bg-bw-white p-3 sm:flex-row sm:items-center sm:gap-4">
        <label htmlFor="assinaturas-projeto" className="whitespace-nowrap text-sm font-medium uppercase tracking-wider text-bw-madeira">Projeto:</label>
        <select id="assinaturas-projeto" disabled={vm.projetosLoading} value={vm.projetoId ?? ""}
          onChange={e => vm.setProjetoId(e.target.value ? Number(e.target.value) : null)}
          className="flex-1 border-b border-bw-border-sub bg-transparent py-1.5 text-sm text-bw-preto outline-none transition-colors focus:border-bw-dourado">
          <option value="">{vm.projetosLoading ? "Carregando projetos..." : "Selecione um projeto"}</option>
          {vm.projetos.map(p => <option key={p.id} value={p.id}>{p.tituloProjeto}</option>)}
        </select>
        <button type="button" onClick={() => void vm.atualizar()} disabled={!projeto || vm.loading} aria-busy={vm.loading}
          className="text-sm text-bw-madeira underline hover:text-bw-preto disabled:cursor-not-allowed disabled:opacity-40">
          {vm.loading ? "Atualizando..." : "Atualizar status"}
        </button>
      </div>

      {vm.projetosErro && <FeedbackMessage message={vm.projetosErro.message} />}
      {sucesso && <FeedbackMessage tone="success" message={sucesso} />}

      {!projeto ? (
        !vm.projetosLoading && !vm.projetosErro && (
          <div className="rounded-lg border border-dashed border-bw-border p-10 text-center text-sm text-bw-muted">
            {vm.projetos.length === 0 ? "Nenhum projeto cadastrado." : "Selecione um projeto para ver os contratos."}
          </div>
        )
      ) : vm.loading && vm.assinaturas.length === 0 ? (
        <ul aria-busy="true" aria-label="Carregando contratos" className="flex flex-col gap-3">
          {[0, 1, 2].map(i => <li key={i} className="h-16 animate-pulse rounded-lg border border-bw-border bg-bw-areia" />)}
        </ul>
      ) : vm.error ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border border-red-400/40 bg-red-400/10 p-8 text-center text-sm text-red-700">
          <p>{vm.error.message}</p>
          <button type="button" onClick={() => void vm.atualizar()} className="rounded-md border border-red-400/50 px-4 py-1.5 hover:bg-red-400/10">Tentar novamente</button>
        </div>
      ) : vm.assinaturas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-bw-border p-10 text-center text-sm text-bw-muted">
          Nenhum contrato enviado para assinatura neste projeto ainda.
        </div>
      ) : (
        <ul className="flex flex-col gap-3" aria-busy={vm.loading}>
          {vm.assinaturas.map(a => <ContratoCard key={a.id} a={a} />)}
        </ul>
      )}

      {modal && projeto && (
        <EnviarContratoModal
          projetoNome={projeto.tituloProjeto}
          sending={vm.sending}
          serverError={vm.sendError}
          onSubmit={enviar}
          onClose={() => setModal(false)}
          onClearError={vm.limparErroEnvio}
        />
      )}
    </div>
  );
}
