import React, { useState, useRef, useEffect } from "react";
import bwLogo from "@/assets/brand/logo-bw-arquitetura-marcenaria.png";
import sobrePhoto from "@/assets/team/fundadores-bianca-walmir.jpeg";
import bwProject1 from "@/assets/portfolio/casa-aroeira-estante-residencial.png";
import bwProject2 from "@/assets/portfolio/apartamento-jardins-estante-adega.png";
import bwHeroBg from "@/assets/backgrounds/hero-sala-marcenaria.png";
import bwProject3 from "@/assets/portfolio/estudio-oliva-estante-comercial.png";
import bwProject4 from "@/assets/portfolio/atelier-botanico-estante-plantas.png";
import bwLoginBg from "@/assets/backgrounds/login-estante-plantas.png";
import RastreabilidadeView, { type RascunhoRastreabilidade } from "@/views/rastreabilidade/RastreabilidadeView";
import CalendarioView from "@/views/calendario/CalendarioView";
import SimulacaoView from "@/views/simulacao/SimulacaoView";
import FinanceiroView from "@/views/financeiro/FinanceiroView";
import AdminChatView from "@/views/chatbot/AdminChatView";
import FunilView from "@/views/funil/FunilView";
import AssinaturasView from "@/views/assinaturas/AssinaturasView";
import { obterFunil, type CardFunil } from "@/api/funil";
import ClienteChatView from "@/views/chatbot/ClienteChatView";
import ClienteAgendamentosView from "@/views/calendario/ClienteAgendamentosView";
import { useMinhaContaViewModel } from "@/viewmodels/minhaConta/useMinhaContaViewModel";
import { login as apiLogin, logout, getPerfilAtual, solicitarRedefinicaoSenha, redefinirSenha } from "@/api/auth";
import { cadastrarCliente, cadastrarClienteDireto, validarLinkCadastro, type CadastroPayload } from "@/api/cadastro";
import UsuariosAdminView from "@/views/administradores/UsuariosAdminView";
import ConviteAdminView from "@/views/administradores/ConviteAdminView";
import { getContaAdmin, putEmpresaAdmin, putEnderecoAdmin, putSegurancaAdmin, type ContaAdmin, type EmpresaAdminPayload, type EnderecoAdminPayload } from "@/api/contaAdmin";
import { ecopontosPrefeitura } from "@/data/ecopontosPrefeitura";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import DeleteButton from "@/components/DeleteButton";
import FeedbackMessage from "@/components/FeedbackMessage";
import { useReferenciasViewModel } from "@/viewmodels/referencias/useReferenciasViewModel";
import { createReferencia, exportReferencias, updateReferencia } from "@/api/referencias";
import type { Referencia } from "@/models/Referencia";
import { maskCpf, maskTelefone, onlyDigits } from "@/utils/assinaturaForm";
import { avaliarRegrasSenha, validarSenhaForte } from "@/utils/senha";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { flushSync } from "react-dom";
import { SwarmCursor, ShinyText, SpotlightCard, CountUpMetric, ReactBitsCarousel } from "@/components/ReactBits";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

function runViewTransition(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduce) {
    update();
    return;
  }
  try {
    doc.startViewTransition(() => {
      flushSync(() => {
        update();
      });
    });
  } catch {
    update();
  }
}

// ─── types ────────────────────────────────────────────────────────────────────
type Screen =
  | "institucional"
  | "login"
  | "esqueci-senha"
  | "redefinir-senha"
  | "cadastro"
  | "convite-admin"
  | "portal-cliente"
  | "funil"
  | "financeiro"
  | "calendario"
  | "chatbot"
  | "simulacao"
  | "tabela-precos"
  | "rastreabilidade"
  | "contratos"
  | "descarte"
  | "usuarios-admin"
  | "configuracoes";

type ClienteTipo = "pf" | "pj";

// ─── wireframe tokens ─────────────────────────────────────────────────────────
// bg:     #fff  surface: #f5f5f5  border: #d4d4d4  muted: #a3a3a3
// text:   #111  secondary: #555   placeholder: #bbb
// accent: #111 (black fills for CTAs)

const W = {
  surface: "bg-bw-areia",
  border: "border border-bw-border",
  input: "w-full px-3 py-2.5 text-sm border border-bw-border rounded-md bg-bw-white focus:outline-none focus:border-bw-dourado focus:ring-1 focus:ring-bw-dourado placeholder-bw-ph",
  label: "block text-xs font-medium text-bw-preto mb-1.5 font-mono uppercase tracking-wider",
  btnPrimary: "w-full py-2.5 bg-bw-dourado text-white text-sm font-medium rounded-md hover:bg-bw-madeira transition-colors",
  btnSecondary: "w-full py-2.5 border border-bw-border text-bw-preto text-sm font-medium rounded-md hover:bg-bw-hover transition-colors",
  btnOutline: "px-4 py-2 border border-bw-border text-bw-preto text-sm rounded-md hover:bg-bw-hover transition-colors",
  link: "text-bw-preto underline underline-offset-2 text-sm hover:text-bw-madeira transition-colors",
  muted: "text-bw-muted",
  secondary: "text-bw-madeira",
  tag: "inline-flex items-center px-2 py-0.5 rounded border border-bw-border text-xs font-mono text-bw-madeira bg-bw-areia",
};

// ─── wireframe icons (minimal strokes) ───────────────────────────────────────
const Icon = {
  Home: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M3 12l9-9 9 9M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9" /></svg>,
  Users: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>,
  Dollar: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>,
  Cal: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
  Bot: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M8 8V5a4 4 0 018 0v3M12 2v2M8 16h.01M16 16h.01" /></svg>,
  Layers: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>,
  Tag: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg>,
  Map: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>,
  Phone: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 014.24 12 19.79 19.79 0 011.17 3.4 2 2 0 013.14 1.25h3a2 2 0 012 1.72c.127.96.36 1.903.7 2.81a2 2 0 01-.45 2.11L7.09 8.68a16 16 0 006.29 6.29l.8-.8a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 16.92z" /></svg>,
  Trend: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  Chevron: () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><polyline points="9 18 15 12 9 6" /></svg>,
  Send: () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>,
  Menu: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>,
  X: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  Check: () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><polyline points="20 6 9 17 4 12" /></svg>,
  Mail: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><rect x="2" y="4" width="20" height="16" rx="2" /><polyline points="2,4 12,13 22,4" /></svg>,
  Building: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><rect x="2" y="3" width="20" height="18" rx="1" /><path d="M8 21V12h8v9M9 7h2M13 7h2M9 11h2M13 11h2" /></svg>,
  Eye: () => <svg width="18" height="18" className="w-[18px] h-[18px] shrink-0 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>,
  EyeOff: () => <svg width="18" height="18" className="w-[18px] h-[18px] shrink-0 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22" /></svg>,
  AlertCircle: () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>,
  Settings: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06a2 2 0 01-2.83 2.83l-.06-.06A1.7 1.7 0 0015 19.4a1.7 1.7 0 00-1 .6 1.7 1.7 0 00-.4 1.1V21a2 2 0 01-4 0v-.09A1.7 1.7 0 008.6 19.4a1.7 1.7 0 00-1.88.34l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.7 1.7 0 004.6 15a1.7 1.7 0 00-.6-1 1.7 1.7 0 00-1.1-.4H3a2 2 0 010-4h.09A1.7 1.7 0 004.6 8.6a1.7 1.7 0 00-.34-1.88l-.06-.06a2 2 0 012.83-2.83l.06.06A1.7 1.7 0 009 4.6a1.7 1.7 0 001-.6 1.7 1.7 0 00.4-1.1V3a2 2 0 014 0v.09A1.7 1.7 0 0015.4 4.6a1.7 1.7 0 001.88-.34l.06-.06a2 2 0 012.83 2.83l-.06.06A1.7 1.7 0 0019.4 9c.12.38.33.72.6 1 .3.28.68.42 1.1.4h.09a2 2 0 010 4h-.09a1.7 1.7 0 00-1.7.6z" /></svg>,
};

function PasswordInput({ toggleClassName = "text-white", className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { toggleClassName?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative flex w-full items-center">
      <input {...props} type={visible ? "text" : "password"} className={`${className} pr-10`} />
      <button
        type="button"
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visible}
        disabled={props.disabled}
        onClick={() => setVisible(value => !value)}
        className={`password-toggle absolute right-1 top-1/2 -translate-y-1/2 z-10 inline-flex h-8 w-8 items-center justify-center rounded p-1.5 transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40 ${toggleClassName}`}
      >
        {visible ? <Icon.EyeOff /> : <Icon.Eye />}
      </button>
    </div>
  );
}

// ─── Shared primitives ────────────────────────────────────────────────────────
function WireTag({ children, status }: { children: React.ReactNode; status?: "ok" | "warn" | "error" | "info" }) {
  const st = {
    ok: "border-bw-dourado bg-bw-dourado text-white",
    warn: "border-bw-madeira bg-bw-madeira text-white",
    error: "border-[#888] bg-bw-areia text-bw-preto line-through",
    info: "border-bw-border bg-bw-white text-bw-madeira",
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono border ${st[status ?? "info"]}`}>{children}</span>;
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-bw-border rounded-lg p-4 bg-bw-white">
      <div className="text-[10px] font-mono uppercase tracking-widest text-bw-muted mb-1">{label}</div>
      <div className="text-2xl font-bold text-bw-preto tracking-tight">{value}</div>
      {sub && <div className="text-xs text-bw-muted mt-1 font-mono">{sub}</div>}
    </div>
  );
}

// ─── SCREEN: Site Institucional ───────────────────────────────────────────────
const depoimentos = [
  { nome: "Erick Sampaio", sub: "Projeto de cozinha planejada", texto: "Recebi o contrato e fiquei impressionado com o nível de detalhamento. Todo o atendimento foi incrível  nos sentimos muito acolhidos desde o primeiro contato. Escolhemos a BW por grande culpa do atendimento da equipe. Continue assim!" },
  { nome: "Verônica Lima", sub: "Dormitório e closet sob medida", texto: "Buscando uma empresa séria e com facilidade no pagamento, achei a BW no Instagram. Logo entrei em contato, marquei minha visita, fiquei muito satisfeita com o projeto, material de ótima qualidade e atendimento muito atencioso." },
  { nome: "Rafael Mendes", sub: "Escritório planejado", texto: "Projeto entregue no prazo e dentro do orçamento combinado. A equipe da BW acompanhou cada detalhe da instalação. O resultado ficou muito acima do esperado. Recomendo sem hesitar para quem busca qualidade de verdade." },
  { nome: "Juliana Costa", sub: "Sala de estar e home office", texto: "Tudo que foi prometido foi cumprido. Fiquei surpresa com a atenção ao detalhe na marcenaria. A Bianca e o Walmir são muito presentes durante todo o processo, isso faz toda a diferença na hora de confiar o seu projeto." },
];

function StarRow() {
  return (
    <div className="flex gap-0.5 mt-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 24 24" fill="#B08D57"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
      ))}
    </div>
  );
}

function SiteInstitucional({ onNav }: { onNav: (s: Screen) => void }) {
  const [dep, setDep] = useState(0);
  return (
    <div className="min-h-full bg-bw-white">
      {/* NAV */}
      <nav className="sticky top-0 z-50 bg-bw-preto border-b border-bw-sidebar-b w-full">
        <div className="w-full px-8 flex items-center justify-between h-[72px]">
          <div className="font-semibold text-bw-white tracking-tight text-2xl font-display">BW Arquitetura</div>
          <div className="hidden md:flex items-center gap-10 text-base font-medium text-bw-areia">
            {["Início","Sobre","Serviços","Portfólio","Contato"].map(l => <a key={l} href="#" className="hover:text-bw-white transition-colors">{l}</a>)}
          </div>
          <div className="flex gap-3">
            <button onClick={() => onNav("login")} className="px-5 py-2.5 border border-bw-border text-bw-areia text-sm font-medium rounded-md hover:bg-bw-white/10 transition-colors">Entrar</button>
            <button onClick={() => onNav("cadastro")} className="px-5 py-2.5 bg-bw-dourado text-white text-sm font-medium rounded-md hover:bg-bw-madeira transition-colors">Cadastrar</button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="w-full border-b border-bw-border">
        <div className="w-full px-8 py-24 grid md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="text-xs font-mono uppercase tracking-[0.2em] text-bw-muted mb-5">Arquitetura & Marcenaria</div>
            <h1 className="text-5xl md:text-6xl font-semibold text-bw-preto leading-tight tracking-tight mb-6 font-display">
              Ambientes que contam<br />a sua história
            </h1>
            <p className="text-bw-madeira leading-relaxed mb-8 max-w-lg text-base font-medium">
              Transformamos madeira e espaço em experiências únicas. Projetos personalizados de marcenaria e arquitetura de interiores.
            </p>
            <div className="flex gap-3">
              <button className="px-7 py-3 bg-bw-dourado text-white text-sm font-medium rounded-md hover:bg-bw-madeira transition-colors">Solicitar orçamento</button>
              <button className="px-7 py-3 border border-bw-border text-bw-preto text-sm font-medium rounded-md hover:bg-bw-hover transition-colors">Ver portfólio</button>
            </div>
          </div>
          <div className="hidden md:flex flex-col gap-4 max-w-md">
            <div className="border border-bw-border rounded-xl p-6 bg-bw-white shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-bw-areia border border-bw-border flex items-center justify-center text-sm font-semibold text-bw-madeira flex-shrink-0">
                  {depoimentos[dep].nome.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <div className="text-base font-semibold text-bw-preto">{depoimentos[dep].nome}</div>
                  <div className="text-xs text-bw-muted">{depoimentos[dep].sub}</div>
                  <StarRow />
                </div>
              </div>
              <p className="text-sm text-bw-madeira leading-relaxed font-medium">"{depoimentos[dep].texto}"</p>
            </div>
            <div className="flex items-center justify-between px-1">
              <div className="flex gap-2">
                {depoimentos.map((_, i) => (
                  <button key={i} onClick={() => setDep(i)} className={`h-1.5 rounded-full transition-all ${dep === i ? "bg-bw-dourado w-8" : "bg-bw-border w-5 hover:bg-bw-muted"}`} />
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setDep(d => (d - 1 + depoimentos.length) % depoimentos.length)} className="w-8 h-8 rounded-full border border-bw-border flex items-center justify-center text-bw-muted hover:border-bw-dourado hover:text-bw-dourado transition-colors">
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><polyline points="15 18 9 12 15 6" /></svg>
                </button>
                <button onClick={() => setDep(d => (d + 1) % depoimentos.length)} className="w-8 h-8 rounded-full border border-bw-border flex items-center justify-center text-bw-muted hover:border-bw-dourado hover:text-bw-dourado transition-colors">
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><polyline points="9 18 15 12 9 6" /></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SOBRE */}
      <section className="w-full border-b border-bw-border">
        <div className="w-full px-8 py-20 grid md:grid-cols-2 gap-16 items-start">
          <div className="border border-bw-border rounded-lg aspect-[4/3] bg-bw-areia flex items-center justify-center">
            <div className="text-sm font-mono text-bw-ph">[ Foto do casal / equipe ]</div>
          </div>
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-bw-muted mb-3">Sobre nós</div>
            <h2 className="text-3xl font-semibold text-bw-preto mb-5 tracking-tight font-display">Uma parceria que vai além do projeto</h2>
            <p className="text-bw-madeira text-base leading-relaxed mb-4 font-medium">Somos Bianca e Walmir, arquitetos e marceneiros apaixonados por criar ambientes que refletem a personalidade de cada cliente. Mais de 12 anos de mercado combinando técnica artesanal com design contemporâneo.</p>
            <p className="text-bw-madeira text-base leading-relaxed mb-6 font-medium">Cada projeto é único: acompanhamos da concepção à montagem, garantindo que cada detalhe esteja perfeito.</p>
            <div className="flex gap-10 pt-5 border-t border-bw-border">
              {[["100%","Madeira certificada"],["Sob medida","Todo projeto"],["12 anos","De mercado"]].map(([v,l]) => (
                <div key={l}><div className="text-lg font-bold text-bw-preto font-display">{v}</div><div className="text-xs text-bw-muted mt-0.5">{l}</div></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SERVIÇOS */}
      <section className="w-full border-b border-bw-border bg-bw-areia">
        <div className="w-full px-8 py-20">
          <div className="mb-10">
            <div className="text-xs font-mono uppercase tracking-widest text-bw-muted mb-2">O que fazemos</div>
            <h2 className="text-3xl font-semibold text-bw-preto font-display">Serviços</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[["Marcenaria Planejada","Cozinhas, dormitórios, escritórios e closets sob medida com madeira de alta qualidade."],["Arquitetura de Interiores","Projetos completos de ambientes residenciais e comerciais com assinatura exclusiva."],["Consultoria de Espaço","Análise e otimização de ambientes com simulação 3D e referências de estilo."]].map(([t,d]) => (
              <div key={t} className="border border-bw-border rounded-xl p-7 bg-bw-white">
                <h3 className="font-semibold text-bw-preto mb-3 text-base">{t}</h3>
                <p className="text-bw-madeira text-sm leading-relaxed font-medium">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PORTFÓLIO */}
      <section className="w-full border-b border-bw-border">
        <div className="w-full px-8 py-20">
          <div className="flex items-end justify-between mb-8">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-bw-muted mb-2">Nosso trabalho</div>
              <h2 className="text-3xl font-semibold text-bw-preto font-display">Portfólio</h2>
            </div>
            <a href="#" className="text-sm font-mono text-bw-madeira flex items-center gap-1 hover:text-bw-preto">Ver todos <Icon.Chevron /></a>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {["Cozinha Residencial","Dormitório Casal","Sala de Estar","Escritório","Closet Planejado","Lavabo"].map(l => (
              <div key={l} className="border border-bw-border rounded-xl aspect-square bg-bw-areia flex items-center justify-center group cursor-pointer hover:bg-bw-hover transition-colors">
                <div className="text-xs font-mono text-bw-ph group-hover:text-bw-muted transition-colors">[ {l} ]</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="w-full bg-bw-preto">
        <div className="w-full px-8 py-20 text-center">
          <h2 className="text-3xl font-semibold text-bw-white mb-3 font-display">Pronto para transformar seu espaço?</h2>
          <p className="text-bw-areia text-base mb-8 font-medium">Agende uma visita. Primeiro orçamento sem compromisso.</p>
          <button className="px-10 py-3.5 bg-bw-dourado text-white rounded-md text-sm font-medium hover:bg-bw-madeira transition-colors">Falar com a equipe</button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-bw-preto w-full" style={{ borderTop: "1px solid #2C2218" }}>
        <div className="w-full px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-bw-ph">
          <div className="font-semibold text-bw-areia text-base font-display">BW Arquitetura e Marcenaria</div>
          <div>© 2024 BW Arquitetura e Marcenaria. Todos os direitos reservados.</div>
          <div className="flex gap-6">
            {["Instagram","Houzz","WhatsApp"].map(l => <a key={l} href="#" className="hover:text-bw-areia transition-colors">{l}</a>)}
          </div>
        </div>
      </footer>
    </div>
  );
}

// ─── SCREEN: Institutional refresh ────────────────────────────────────────────
const DEP_INTERVAL = 7; // segundos que cada depoimento fica em tela

function SiteInstitucionalPremium({ onNav }: { onNav: (s: Screen) => void }) {
  const [dep, setDep] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeProject, setActiveProject] = useState<number | null>(null);
  const [activeNav, setActiveNav] = useState<string>("inicio");
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const navLockRef = useRef(false);
  const scrolledRef = useRef(false);
  const scrollTweenRef = useRef<gsap.core.Tween | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navLinksWrapRef = useRef<HTMLDivElement>(null);
  const navBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const navPillRef = useRef<HTMLSpanElement>(null);
  const navLineRef = useRef<HTMLSpanElement>(null);
  const menuOpenRef = useRef(false);
  const quoteRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const authorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const quoteSplits = useRef<SplitText[]>([]);
  const progressTween = useRef<gsap.core.Tween | null>(null);
  const depPaused = useRef(false);
  const depFirstRun = useRef(true);
  const projects = [
    { title: "Casa Aroeira", type: "Estante residencial", image: bwProject1 },
    { title: "Apartamento Jardins", type: "Estante com adega", image: bwProject2 },
    { title: "Estúdio Oliva", type: "Estante comercial", image: bwProject3 },
    { title: "Atelier Botânico", type: "Estante expositora", image: bwProject4 },
  ];

  const syncNavIndicator = (targetId: string | null, immediate = false) => {
    const pill = navPillRef.current;
    const line = navLineRef.current;
    if (!pill || !line) return;
    const btn = targetId ? navBtnRefs.current[targetId] : null;
    if (!btn) {
      gsap.to([pill, line], { autoAlpha: 0, duration: immediate ? 0 : 0.35, ease: "power2.out", overwrite: "auto" });
      return;
    }
    const x = btn.offsetLeft;
    const w = btn.offsetWidth;
    gsap.to(pill, {
      x,
      width: w,
      autoAlpha: 1,
      duration: immediate ? 0 : 0.52,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(line, {
      x: x + 14,
      width: Math.max(16, w - 28),
      autoAlpha: 1,
      duration: immediate ? 0 : 0.52,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  useEffect(() => {
    syncNavIndicator(hoveredNav ?? (activeNav === "inicio" ? null : activeNav));
  }, [hoveredNav, activeNav]);

  const scrollTo = (id: string) => {
    const target = document.getElementById(id);
    setMenuOpen(false);
    setActiveNav(id);
    if (!target) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      target.scrollIntoView({ behavior: "auto" });
      return;
    }
    scrollTweenRef.current?.kill();
    navLockRef.current = true;
    const startY = window.scrollY;
    const destY = Math.max(0, target.getBoundingClientRect().top + startY - 64);
    const distance = Math.abs(destY - startY);
    const duration = Math.min(1.05, Math.max(0.55, distance / 1800));
    const proxy = { y: startY };
    const cancelOnUserInput = () => {
      scrollTweenRef.current?.kill();
      navLockRef.current = false;
      window.removeEventListener("wheel", cancelOnUserInput);
      window.removeEventListener("touchstart", cancelOnUserInput);
    };
    window.addEventListener("wheel", cancelOnUserInput, { passive: true });
    window.addEventListener("touchstart", cancelOnUserInput, { passive: true });
    scrollTweenRef.current = gsap.to(proxy, {
      y: destY,
      duration,
      ease: "power3.inOut",
      onUpdate: () => window.scrollTo(0, proxy.y),
      onComplete: () => {
        navLockRef.current = false;
        window.removeEventListener("wheel", cancelOnUserInput);
        window.removeEventListener("touchstart", cancelOnUserInput);
      },
    });
  };
  const pauseDep = () => { depPaused.current = true; progressTween.current?.pause(); };
  const resumeDep = () => { depPaused.current = false; progressTween.current?.resume(); };
  const sobreCardRef = useRef<HTMLDivElement>(null);
  const sobreSpinDeg = useRef(0);
  const sobreSpinning = useRef(false);

  const girarSobre360 = (graus = 360) => {
    if (!sobreCardRef.current || sobreSpinning.current) return;
    sobreSpinning.current = true;
    sobreSpinDeg.current += graus;
    gsap.to(sobreCardRef.current, {
      rotateY: sobreSpinDeg.current,
      rotateX: 0,
      duration: graus === 360 ? 1.35 : 0.95,
      onComplete: () => { sobreSpinning.current = false; },
      ease: "expo.inOut",
      overwrite: "auto",
    });
  };

  const handleSobreMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sobreCardRef.current || sobreSpinning.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(sobreCardRef.current, {
      rotateY: sobreSpinDeg.current + nx * 16,
      rotateX: -ny * 12,
      duration: 0.45,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const handleSobreLeave = () => {
    if (!sobreCardRef.current || sobreSpinning.current) return;
    gsap.to(sobreCardRef.current, {
      rotateY: sobreSpinDeg.current,
      rotateX: 0,
      duration: 0.7,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  // ── Animações de entrada e de scroll ──────────────────────────────────────
  useGSAP(() => {
    // Nav: transição contínua e sedosa ao rolar (sem pulos de esconder/mostrar)
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onRefresh: self => {
        const isScrolled = self.scroll() > 36;
        scrolledRef.current = isScrolled;
        setScrolled(isScrolled);
      },
      onUpdate: self => {
        const y = self.scroll();
        const isScrolled = y > 36;
        if (scrolledRef.current !== isScrolled) {
          scrolledRef.current = isScrolled;
          setScrolled(isScrolled);
        }
        if (!navLockRef.current) {
          for (const secId of ["contato", "projetos", "metodo", "sobre", "inicio"]) {
            const el = document.getElementById(secId);
            if (el && el.getBoundingClientRect().top <= 240) {
              setActiveNav(prev => (prev === secId ? prev : secId));
              break;
            }
          }
        }
      },
    });

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // HERO — intro
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .from("[data-hero-bg]", { scale: 1.18, autoAlpha: 0, duration: 2.6, ease: "power2.out" }, 0)
        .from("[data-nav-item]", { y: -16, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.35)
        .from("[data-hero-fade]", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.12 }, 1.15)
        .from("[data-hero-card]", { y: 40, autoAlpha: 0, duration: 1.3 }, 1.25);

      SplitText.create("[data-hero-title]", {
        type: "lines",
        autoSplit: true,
        onSplit: self => gsap.from(self.lines, { yPercent: 70, autoAlpha: 0, duration: 1.5, stagger: 0.14, ease: "expo.out", delay: 0.5 }),
      });

      // HERO — parallax suavizado
      const heroScroll = { trigger: "#inicio", start: "top top", end: "bottom top", scrub: 0.65 };
      gsap.to("[data-hero-bg]", { yPercent: 18, ease: "none", scrollTrigger: heroScroll });
      gsap.to("[data-hero-copy]", { yPercent: -14, opacity: 0.25, ease: "none", scrollTrigger: heroScroll });
      gsap.to("[data-hero-card]", { yPercent: -6, ease: "none", scrollTrigger: heroScroll });

      // Títulos — linhas surgindo
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach(el => {
        SplitText.create(el, {
          type: "lines",
          autoSplit: true,
          onSplit: self => gsap.from(self.lines, {
            yPercent: 60, autoAlpha: 0, duration: 1.2, stagger: 0.1, ease: "expo.out",
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          }),
        });
      });

      // Elementos simples
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el => {
        gsap.from(el, {
          y: 32, autoAlpha: 0, duration: 1.1, ease: "power3.out",
          delay: Number(el.dataset.reveal || 0),
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      // Grupos em cascata
      gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach(group => {
        gsap.from(group.querySelectorAll("[data-stagger-item]"), {
          y: 48, autoAlpha: 0, duration: 1.1, stagger: 0.15, ease: "power3.out",
          scrollTrigger: { trigger: group, start: "top 82%", once: true },
        });
      });

      // Imagens — revelação com máscara
      gsap.utils.toArray<HTMLElement>("[data-clip]").forEach(el => {
        gsap.fromTo(el,
          { clipPath: "inset(100% 0% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut",
            delay: Number(el.dataset.clip || 0), clearProps: "clipPath",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
      });

      // Foto dos fundadores — parallax suave
      gsap.fromTo("[data-sobre-3d-card]", { rotateY: -360, scale: 0.9, autoAlpha: 0 }, {
        rotateY: 0, scale: 1, autoAlpha: 1, duration: 1.75, ease: "expo.out",
        scrollTrigger: { trigger: "#sobre", start: "top 75%", once: true },
      });
      gsap.to("[data-sobre-seal]", { rotation: 360, duration: 18, repeat: -1, ease: "none" });
      gsap.to("[data-scroll-progress]", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.15 } });
      gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach(btn => {
        const xTo = gsap.quickTo(btn, "x", { duration: 0.45, ease: "power3.out" });
        const yTo = gsap.quickTo(btn, "y", { duration: 0.45, ease: "power3.out" });
        const onMove = (e: MouseEvent) => {
          const r = btn.getBoundingClientRect();
          xTo(((e.clientX - (r.left + r.width / 2)) / r.width) * 14);
          yTo(((e.clientY - (r.top + r.height / 2)) / r.height) * 14);
        };
        const onLeave = () => { xTo(0); yTo(0); };
        btn.addEventListener("mousemove", onMove);
        btn.addEventListener("mouseleave", onLeave);
      });
      if (false) gsap.fromTo("[data-parallax-photo]", { yPercent: 6 }, {
        yPercent: -6, ease: "none",
        scrollTrigger: { trigger: "[data-parallax-photo]", start: "top bottom", end: "bottom top", scrub: true },
      });

      // Método — linha dourada desenhando
      gsap.from("[data-line]", {
        scaleX: 0, duration: 1.4, stagger: 0.18, ease: "expo.inOut",
        scrollTrigger: { trigger: "#metodo [data-stagger]", start: "top 82%", once: true },
      });

      // Contato — marca d'água
      gsap.fromTo("[data-watermark]", { yPercent: -10, rotate: -8 }, {
        yPercent: 12, rotate: 10, ease: "none",
        scrollTrigger: { trigger: "#contato", start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  }, { scope: rootRef });

  // ── Depoimentos: split por palavras (uma vez por montagem) ─────────────────
  useGSAP(() => {
    quoteSplits.current = quoteRefs.current.map(el => SplitText.create(el!, { type: "words" }));
  }, { scope: rootRef });

  // ── Depoimentos: troca automática com barra de progresso ──────────────────
  useGSAP(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const first = depFirstRun.current;
    depFirstRun.current = false;

    depoimentos.forEach((_, i) => {
      if (i === dep) return;
      const targets = [quoteRefs.current[i], authorRefs.current[i]];
      if (first || reduce) gsap.set(targets, { autoAlpha: 0 });
      else gsap.to(targets, { autoAlpha: 0, y: -10, duration: 0.45, ease: "power2.in", overwrite: true });
      gsap.set(fillRefs.current[i], { scaleX: 0 });
    });

    const quote = quoteRefs.current[dep];
    const author = authorRefs.current[dep];
    const words = quoteSplits.current[dep]?.words ?? [];
    if (reduce) {
      gsap.set([quote, author], { autoAlpha: 1, y: 0 });
    } else if (!first) {
      gsap.set(quote, { autoAlpha: 1, y: 0 });
      gsap.fromTo(words, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.016, ease: "power2.out", delay: 0.4, overwrite: true });
      gsap.fromTo(author, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.55, overwrite: true });
    }

    progressTween.current?.kill();
    progressTween.current = gsap.fromTo(fillRefs.current[dep], { scaleX: 0 }, {
      scaleX: 1, duration: DEP_INTERVAL, ease: "none",
      onComplete: () => setDep(d => (d + 1) % depoimentos.length),
    });
    if (depPaused.current) progressTween.current.pause();
    return () => { depFirstRun.current = true; };
  }, { dependencies: [dep], scope: rootRef });

  // ── Menu mobile ───────────────────────────────────────────────────────────
  useGSAP(() => {
    menuOpenRef.current = menuOpen;
    if (!menuOpen) return;
    gsap.from("[data-menu-item]", { y: -8, autoAlpha: 0, duration: 0.5, stagger: 0.06, ease: "power2.out" });
  }, { dependencies: [menuOpen], scope: rootRef });

  return <div ref={rootRef} className="min-h-full bg-bw-white selection:bg-bw-dourado selection:text-bw-white">
    <SwarmCursor />
    <main id="conteudo-principal"><section id="inicio" className="relative min-h-[100svh] overflow-hidden bg-bw-preto text-bw-white">
      <img data-hero-bg src={bwHeroBg} alt="Projeto de marcenaria BW — sala de estar sob medida" className="absolute inset-0 h-full w-full object-cover opacity-65 will-change-transform" />
      <div className="absolute inset-0 bg-gradient-to-r from-bw-preto via-bw-preto/70 to-bw-preto/15" />
      {/* NAV integrada ao hero com indicador deslizante GSAP */}
      <nav ref={navRef} className="fixed top-0 left-0 right-0 z-50 isolate bg-gradient-to-b from-bw-preto/75 via-bw-preto/25 to-transparent">
        <div
          aria-hidden
          className={`absolute inset-0 -z-10 border-b border-bw-white/10 bg-bw-preto/82 backdrop-blur-xl transition-[opacity,box-shadow,background-color] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${scrolled || menuOpen ? "opacity-100 shadow-[0_14px_40px_rgba(0,0,0,0.32)]" : "opacity-0"}`}
        />
        <span data-scroll-progress aria-hidden className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-bw-dourado/90" />
        <div className={`mx-auto flex max-w-[1600px] items-center justify-between px-5 transition-[height,padding] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-8 lg:px-12 ${scrolled ? "h-[64px]" : "h-[82px]"}`}>
          <button data-nav-item onClick={() => scrollTo("inicio")} className="text-left leading-none group flex flex-col items-start">
            <img src={bwLogo} alt="BW" className="object-contain transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]" style={{ height: scrolled ? "39px" : "44px", width: "auto", mixBlendMode: "screen", transition: "height 700ms cubic-bezier(0.16,1,0.3,1)" }} />
            <span className="mt-[3px] block font-mono text-[8px] uppercase tracking-[.22em] text-bw-areia/60 group-hover:text-bw-dourado transition-colors duration-500">Arquitetura &amp; Marcenaria</span>
          </button>
          <div
            ref={navLinksWrapRef}
            onMouseLeave={() => setHoveredNav(null)}
            className="relative hidden lg:flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[11px] font-medium uppercase tracking-[.14em] text-bw-areia backdrop-blur-md"
          >
            <span
              ref={navPillRef}
              aria-hidden
              className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full border border-bw-dourado/25 bg-bw-dourado/12 opacity-0"
              style={{ width: 0 }}
            />
            <span
              ref={navLineRef}
              aria-hidden
              className="pointer-events-none absolute bottom-[3px] left-0 h-[1.5px] rounded-full bg-bw-dourado opacity-0 shadow-[0_0_10px_rgba(176,141,87,0.75)]"
              style={{ width: 0 }}
            />
            {[["SOBRE", "sobre"], ["MÉTODO", "metodo"], ["PROJETOS", "projetos"], ["CONTATO", "contato"]].map(([label, id]) => {
              const isHighlighted = (hoveredNav ?? activeNav) === id;
              return (
                <button
                  data-nav-item
                  key={id}
                  ref={el => { navBtnRefs.current[id] = el; }}
                  onMouseEnter={() => setHoveredNav(id)}
                  onFocus={() => setHoveredNav(id)}
                  onBlur={() => setHoveredNav(null)}
                  onClick={() => scrollTo(id)}
                  className={`relative z-10 px-4 py-2 transition-colors duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isHighlighted ? "text-bw-white" : "text-bw-areia/80 hover:text-bw-white"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div data-nav-item className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => onNav("login")} className="hidden sm:block px-4 py-2.5 text-sm font-medium text-bw-areia/85 hover:text-bw-white transition-colors duration-500">Área do cliente</button>
            <button data-magnetic onClick={() => scrollTo("contato")} className="hidden bg-bw-dourado px-5 py-3 text-[12px] font-medium uppercase tracking-wider text-white hover:bg-[#c19d65] transition-colors duration-500 sm:block sm:px-6">Começar projeto</button>
            <button onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} className="grid h-10 w-10 place-items-center border border-bw-white/30 bg-bw-preto/20 text-bw-areia transition-colors duration-300 hover:border-bw-dourado lg:hidden">{menuOpen ? <Icon.X /> : <Icon.Menu />}</button>
          </div>
        </div>
        <div
          aria-hidden={!menuOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden ${menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"}`}
        >
          <div className="overflow-hidden">
            <div className="grid gap-5 border-t border-bw-white/10 bg-bw-preto/90 backdrop-blur-xl px-5 py-6 font-mono text-[13px] uppercase tracking-widest text-bw-areia">
              {[["Sobre", "sobre"], ["Método", "metodo"], ["Projetos", "projetos"], ["Contato", "contato"]].map(([label, id]) => (
                <button data-menu-item key={id} onClick={() => scrollTo(id)} className={`text-left transition-colors duration-300 ${activeNav === id ? "text-bw-dourado" : "hover:text-bw-dourado"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>
      <div className="relative z-10 mx-auto grid min-h-[100svh] max-w-[1600px] items-end gap-10 px-5 pb-10 pt-28 sm:px-8 sm:py-16 lg:grid-cols-[1.15fr_.85fr] lg:px-12">
        <div data-hero-copy className="max-w-4xl lg:pb-5">
          <h1 data-hero-title className="font-display text-[clamp(2.65rem,12vw,8.6rem)] font-medium leading-[.86] tracking-[-.045em] text-bw-white sm:leading-[.78] sm:tracking-[-.055em]">Transformamos ideias<br /><span className="font-normal text-bw-areia fg-inline-italic">em ambientes que</span><br />inspiram.</h1>
          <div className="mt-8 flex flex-col gap-5 sm:mt-10 sm:flex-row sm:items-center sm:gap-6">
            <button data-hero-fade data-magnetic onClick={() => scrollTo("contato")} className="group w-full bg-bw-dourado px-7 py-3.5 text-[11px] font-medium uppercase tracking-[.14em] text-white hover:bg-[#c19d65] transition-colors sm:w-fit">Agendar conversa <span className="ml-4 inline-block transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span></button>
            <p data-hero-fade className="max-w-xs text-sm leading-relaxed text-bw-areia/80">Projetamos espaços singulares, feitos para viver bem hoje e continuar fazendo sentido amanhã.</p>
          </div>
        </div>
        <div
          data-hero-card
          role="region"
          aria-roledescription="carrossel"
          aria-label="Depoimentos de clientes"
          onMouseEnter={pauseDep}
          onMouseLeave={resumeDep}
          onFocus={pauseDep}
          onBlur={resumeDep}
          className="hidden w-full sm:block lg:max-w-md lg:justify-self-end"
        >
          <SpotlightCard spotlightColor="rgba(176, 141, 87, 0.22)" className="border border-bw-white/20 bg-bw-preto/40 p-6 backdrop-blur-md sm:p-7">
          <div className="mb-9 flex items-start justify-between gap-5"><div className="font-mono text-[10px] uppercase tracking-[.18em] text-bw-dourado"><ShinyText>Palavras de quem vive BW</ShinyText></div><StarRow /></div>
          <div className="grid">
            {depoimentos.map((d, i) => (
              <p key={d.nome} ref={el => { quoteRefs.current[i] = el; }} aria-hidden={dep !== i} className="[grid-area:1/1] font-display text-[25px] leading-[1.08] text-bw-white sm:text-[29px]">“{d.texto}”</p>
            ))}
          </div>
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-bw-white/20 pt-5">
            <div className="grid">
              {depoimentos.map((d, i) => (
                <div key={d.nome} ref={el => { authorRefs.current[i] = el; }} aria-hidden={dep !== i} className="[grid-area:1/1] flex items-center gap-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-bw-dourado/50 bg-bw-areia/10 text-[10px] font-semibold text-bw-areia">{d.nome.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}</div>
                  <div><div className="text-xs font-medium text-bw-white">{d.nome}</div><div className="mt-0.5 text-[10px] text-bw-areia/60">{d.sub}</div></div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {depoimentos.map((_, i) => (
                <button aria-label={`Depoimento ${i + 1}`} aria-current={dep === i} key={i} onClick={() => setDep(i)} className={`group relative flex h-4 items-center transition-all duration-500 ${dep === i ? "w-8" : "w-3"}`}>
                  <span className="relative block h-px w-full overflow-hidden bg-bw-white/40 transition-colors group-hover:bg-bw-white/70">
                    <span ref={el => { fillRefs.current[i] = el; }} className="absolute inset-0 origin-left scale-x-0 bg-bw-dourado" />
                  </span>
                </button>
              ))}
              <div className="ml-1 flex items-center gap-1">
                <button type="button" aria-label="Depoimento anterior" onClick={() => setDep(d => (d - 1 + depoimentos.length) % depoimentos.length)} className="grid h-6 w-6 place-items-center border border-bw-white/20 text-[11px] text-bw-areia transition-colors hover:border-bw-dourado hover:text-bw-dourado">‹</button>
                <button type="button" aria-label="Próximo depoimento" onClick={() => setDep(d => (d + 1) % depoimentos.length)} className="grid h-6 w-6 place-items-center border border-bw-white/20 text-[11px] text-bw-areia transition-colors hover:border-bw-dourado hover:text-bw-dourado">›</button>
              </div>
            </div>
          </div>
          </SpotlightCard>
        </div>
      </div>
      {/* Indicador de rolagem */}
      <button data-hero-fade onClick={() => scrollTo("sobre")} aria-label="Rolar para a próxima seção" className="absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-3 font-mono text-[9px] uppercase tracking-[.25em] text-bw-areia/60 hover:text-bw-dourado transition-colors lg:flex">
        Role
        <span className="relative block h-10 w-px overflow-hidden bg-bw-white/15"><span className="bw-scroll-cue absolute inset-x-0 top-0 h-1/2 bg-bw-dourado" /></span>
      </button>
    </section>

    <section id="sobre" className="bg-bw-white">
      <div className="mx-auto grid max-w-[1600px] items-start gap-y-12 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:gap-x-12 lg:px-12 lg:py-36">
        <div className="lg:sticky lg:top-28 lg:col-span-5">
          <div data-reveal className="mb-6 font-mono text-[10px] uppercase tracking-[.2em] text-bw-dourado"><ShinyText>01 — Nossa assinatura</ShinyText></div>
          <h2 data-split className="font-display text-5xl leading-[.87] tracking-[-.045em] sm:text-6xl lg:text-7xl">A beleza mora na forma como um espaço acolhe.</h2>
          <div data-reveal="0.15" className="mt-10 grid grid-cols-3 gap-4 border-t border-bw-border pt-6">
            <div>
              <div className="font-display text-2xl font-semibold text-bw-preto sm:text-3xl"><CountUpMetric target={100} suffix="%" /></div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[.14em] text-bw-muted">Madeira certificada</div>
            </div>
            <div>
              <div className="font-display text-2xl font-semibold text-bw-preto sm:text-3xl"><CountUpMetric target={360} suffix="°" /></div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[.14em] text-bw-muted">Projeto &amp; execução</div>
            </div>
            <div>
              <div className="font-display text-2xl font-semibold text-bw-preto sm:text-3xl"><CountUpMetric target={12} prefix="+" suffix=" anos" /></div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[.14em] text-bw-muted">De ofício autoral</div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <div className="grid items-center gap-10 md:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr]">
            <div className="relative mx-auto w-full max-w-[360px]" style={{ perspective: "1400px" }} onMouseEnter={() => girarSobre360(360)} onMouseMove={handleSobreMove} onMouseLeave={handleSobreLeave}>
              <div aria-hidden className="pointer-events-none absolute inset-0 translate-x-3.5 translate-y-3.5 border border-bw-dourado/45 bg-bw-areia/65" />
              <div data-sobre-seal aria-hidden className="pointer-events-none absolute -right-6 -top-6 z-20 hidden h-24 w-24 sm:block">
                <svg viewBox="0 0 120 120" className="h-full w-full">
                  <defs>
                    <path id="bw-seal-circle" d="M 60,60 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
                  </defs>
                  <circle cx="60" cy="60" r="54" fill="#16130F" stroke="#B08D57" strokeWidth="1" />
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#B08D57" strokeWidth="0.6" strokeDasharray="2 3" />
                  <text fill="#E8E1D5" fontSize="7.4" fontFamily="DM Mono, monospace" letterSpacing="2.3">
                    <textPath href="#bw-seal-circle">BW ARQUITETURA &amp; MARCENARIA • 360° •</textPath>
                  </text>
                  <text x="60" y="63" textAnchor="middle" fill="#B08D57" fontSize="13" fontFamily="Cormorant Garamond, serif" fontWeight="600">BW</text>
                </svg>
              </div>
              <div
                ref={sobreCardRef}
                data-sobre-3d-card
                onClick={() => girarSobre360(360)}
                role="button"
                tabIndex={0}
                onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); girarSobre360(360); } }}
                aria-label="Girar foto dos fundadores em 360 graus"
                className="group relative aspect-[4/5] w-full cursor-pointer select-none shadow-[0_24px_50px_rgba(22,19,15,0.16)]"
                style={{ transformStyle: "preserve-3d" }}
              >
                <div className="absolute inset-0 overflow-hidden border border-bw-border bg-bw-preto" style={{ backfaceVisibility: "hidden" }}>
                  <img
                    src={sobrePhoto}
                    alt="Bianca e Walmir, fundadores da BW"
                    className="h-full w-full object-cover object-[50%_18%] contrast-[1.03] saturate-[0.96] transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bw-preto/80 via-bw-preto/10 to-transparent" />
                  <div aria-hidden className="pointer-events-none absolute inset-3 border border-bw-white/25" />
                  <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-bw-white">
                    <div>
                      <div className="font-mono text-[9px] uppercase tracking-[.2em] text-bw-dourado">Fundadores da BW</div>
                      <div className="mt-0.5 font-display text-2xl leading-none">Bianca &amp; Walmir</div>
                    </div>
                    <span className="inline-flex items-center gap-1 border border-bw-dourado/50 bg-bw-preto/75 px-2.5 py-1 text-xs font-medium text-bw-areia backdrop-blur-sm">
                      360° ↻
                    </span>
                  </div>
                </div>
                <div
                  className="absolute inset-0 flex flex-col justify-between border border-bw-dourado/50 bg-bw-preto p-7 text-bw-white"
                  style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                >
                  <div className="flex items-center justify-between border-b border-bw-white/15 pb-4">
                    <img src={bwLogo} alt="BW" className="h-9 w-auto object-contain" style={{ mixBlendMode: "screen" }} />
                    <span className="font-mono text-[9px] uppercase tracking-[.2em] text-bw-dourado">Assinatura Autoral</span>
                  </div>
                  <div className="my-auto py-4">
                    <div className="mb-3 font-mono text-[9px] uppercase tracking-[.2em] text-bw-dourado">Nosso compromisso</div>
                    <p className="font-display text-2xl leading-snug text-bw-areia">
                      “Cada móvel e cada ambiente carregam o nosso nome, o nosso traço e a nossa presença em obra.”
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-bw-white/15 pt-4 font-mono text-[9px] uppercase tracking-[.16em] text-bw-areia/70">
                    <span>Bianca &amp; Walmir</span>
                    <span className="text-bw-dourado">Voltar ↻</span>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <div data-reveal className="mb-4 font-mono text-[10px] uppercase leading-relaxed tracking-[.18em] text-bw-dourado">Arquitetura &amp; Marcenaria Autoral</div>
              <p data-reveal className="text-[17px] leading-relaxed text-bw-madeira">A BW nasce do encontro entre olhar arquitetônico e ofício. Somos Bianca e Walmir, parceiros na vida e na criação de interiores que têm presença, propósito e permanência.</p>
              <p data-reveal="0.1" className="mt-5 text-[15px] leading-relaxed text-bw-madeira">Do desenho à última regulagem da porta, cada decisão é nossa. É assim que o projeto ganha verdade — e vira parte da sua história.</p>
              <div data-reveal="0.2" className="mt-7 border-l-2 border-bw-dourado pl-4 font-display text-xl italic text-bw-preto">
                “Projetamos e fabricamos sob medida para que o resultado final seja fiel ao primeiro traço.”
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="metodo" className="border-y border-bw-border-sub bg-bw-areia">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
        <div className="mb-16 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div data-reveal className="mb-5 font-mono text-[10px] uppercase tracking-[.2em] text-bw-dourado"><ShinyText>02 — Da conversa à casa</ShinyText></div>
            <h2 data-split className="font-display text-5xl leading-[.88] tracking-[-.04em]">Um processo<br />sem ruído.</h2>
          </div>
          <p data-reveal="0.15" className="self-end text-[15px] leading-relaxed text-bw-madeira lg:col-span-4 lg:col-start-8">Clareza, proximidade e domínio técnico em cada etapa. Você acompanha o que importa — sem precisar administrar a obra.</p>
        </div>
        <div data-stagger className="grid border-t border-bw-border md:grid-cols-3">
          {[["01", "Escuta e estratégia", "Começamos pela sua rotina, referências e desejos. O briefing vira direção, não formulário."], ["02", "Projeto com matéria", "Arquitetura, detalhamento e escolha de materiais em um só desenho, pensado até o milímetro."], ["03", "Execução presente", "Produção, entrega e montagem com equipe própria acompanhando cada acabamento."]].map(([n, t, d]) => (
            <SpotlightCard key={n} spotlightColor="rgba(176, 141, 87, 0.22)" className="group relative border-b border-bw-border py-12 md:border-b-0 md:border-r md:py-14 md:px-12 last:border-0">
              <span data-line aria-hidden className="absolute -top-px left-0 h-px w-full origin-left bg-bw-dourado/70" />
              <div data-stagger-item className="mb-12 font-mono text-[22px] font-medium text-bw-dourado">{n}</div>
              <h3 data-stagger-item className="mb-4 font-display text-3xl leading-none">{t}</h3>
              <p data-stagger-item className="max-w-xs text-sm leading-relaxed text-bw-madeira">{d}</p>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>

    <div aria-hidden className="overflow-hidden border-b border-bw-border-sub bg-bw-preto py-3.5 text-bw-areia/75">
      <div className="bw-marquee-track items-center gap-10 font-mono text-[10px] uppercase tracking-[.24em]">
        {Array.from({ length: 2 }).flatMap((_, r) =>
          ["Madeira certificada", "Projeto autoral", "Execução própria", "São Paulo · SP", "Marcenaria sob medida", "Precisão milimétrica"].map((item, idx) => (
            <span key={`${r}-${idx}`} className="inline-flex items-center gap-10 whitespace-nowrap">
              <span>{item}</span>
              <span className="h-1 w-1 rounded-full bg-bw-dourado" />
            </span>
          ))
        )}
      </div>
    </div>

    <section id="projetos" className="bg-bw-white">
      <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-36">
        <div className="mb-12 flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
          <div>
            <div data-reveal className="mb-5 font-mono text-[10px] uppercase tracking-[.2em] text-bw-dourado"><ShinyText>03 — Projetos selecionados</ShinyText></div>
            <h2 data-split className="font-display text-5xl leading-none tracking-[-.045em] sm:text-6xl">Espaços que pedem<br /><em className="font-normal">para ser vividos.</em></h2>
          </div>
          <a data-reveal="0.2" href="https://www.instagram.com/bw.arquiteturaemarcenaria/" target="_blank" rel="noopener noreferrer" className="group w-fit border-b border-bw-dourado pb-2 text-left font-mono text-[11px] uppercase tracking-[.14em] text-bw-madeira hover:text-bw-preto transition-colors">Ver mais no Instagram <span className="inline-block transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span></a>
        </div>
        <ReactBitsCarousel
          items={projects}
          onSelectProject={idx => runViewTransition(() => setActiveProject(idx))}
        />
      </div>
    </section>

    {activeProject !== null && projects[activeProject] && (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={projects[activeProject].title}
        onClick={() => runViewTransition(() => setActiveProject(null))}
        className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/80 p-4 backdrop-blur-md sm:p-8"
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{ viewTransitionName: "bw-project-hero" }}
          className="grid max-h-[90svh] w-full max-w-4xl overflow-hidden border border-bw-dourado/35 bg-bw-preto text-bw-white shadow-2xl md:grid-cols-[1.05fr_.95fr]"
        >
          <div className="relative aspect-[3/4] max-h-[60svh] w-full bg-bw-sidebar md:max-h-[82svh]">
            <img src={projects[activeProject].image} alt={projects[activeProject].title} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-between p-6 sm:p-9">
            <div>
              <div className="flex items-center justify-between border-b border-bw-white/15 pb-4">
                <span className="font-mono text-[10px] uppercase tracking-[.2em] text-bw-dourado">0{activeProject + 1} / 0{projects.length} · Acervo Real BW</span>
                <button type="button" onClick={() => runViewTransition(() => setActiveProject(null))} className="font-mono text-[10px] uppercase tracking-[.16em] text-bw-areia/70 hover:text-bw-dourado">Fechar ✕</button>
              </div>
              <h3 className="mt-6 font-display text-4xl leading-none text-bw-white sm:text-5xl">{projects[activeProject].title}</h3>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[.16em] text-bw-dourado">{projects[activeProject].type}</p>
              <p className="mt-6 text-sm leading-relaxed text-bw-areia/80">
                Projeto autoral executado sob medida pela equipe BW Arquitetura &amp; Marcenaria, unindo estrutura precisa, acabamento artesanal e integração ao espaço do cliente.
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-3 border-t border-bw-white/15 pt-6">
              <button
                type="button"
                onClick={() => { runViewTransition(() => setActiveProject(null)); scrollTo("contato"); }}
                className="w-full bg-bw-dourado py-3 text-[11px] font-medium uppercase tracking-[.16em] text-white transition-colors hover:bg-[#c19d65]"
              >
                Solicitar projeto neste estilo ↗
              </button>
              <a
                href="https://www.instagram.com/bw.arquiteturaemarcenaria/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full border border-bw-white/20 py-3 text-center font-mono text-[10px] uppercase tracking-[.16em] text-bw-areia transition-colors hover:border-bw-dourado hover:text-bw-dourado"
              >
                Ver no Instagram @bw.arquiteturaemarcenaria
              </a>
            </div>
          </div>
        </div>
      </div>
    )}
    <section id="contato" className="relative overflow-hidden bg-bw-preto text-bw-white">
      <div className="pointer-events-none absolute -right-20 -top-24 select-none opacity-[.06]"><img data-watermark src={bwLogo} alt="" className="w-[520px] object-contain" /></div>
      <div className="relative mx-auto grid max-w-[1600px] items-end gap-12 px-5 py-28 sm:px-8 lg:grid-cols-12 lg:px-12 lg:py-40">
        <div className="lg:col-span-8">
          <div data-reveal className="mb-7 font-mono text-[10px] uppercase tracking-[.2em] text-bw-dourado">Vamos conversar</div>
          <h2 data-split className="font-display text-5xl leading-[.82] tracking-[-.05em] sm:text-7xl lg:text-8xl">Seu próximo<br /><em className="font-normal text-bw-areia">ambiente começa</em><br />aqui.</h2>
        </div>
        <div className="lg:col-span-3 lg:col-start-10">
          <p data-reveal="0.2" className="mb-7 text-sm leading-relaxed text-bw-areia/75">Conte um pouco sobre o que você imagina. Nós cuidamos do primeiro traço.</p>
          <button data-reveal="0.35" data-magnetic onClick={() => onNav("cadastro")} className="group w-full bg-bw-dourado py-4 text-[11px] font-medium uppercase tracking-[.14em] text-white hover:bg-[#c19d65] transition-colors">Iniciar projeto <span className="inline-block transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span></button>
        </div>
      </div>
    </section>
    </main><footer role="contentinfo" className="border-t border-bw-sidebar-b bg-bw-preto">
      <div data-reveal className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-5 px-5 py-8 font-mono text-[10px] uppercase tracking-[.1em] text-bw-muted sm:flex-row sm:items-center sm:px-8 lg:px-12">
        <div><div>© 2026 · São Paulo, Brasil</div></div>
        <div className="flex flex-col items-center"><img src={bwLogo} alt="BW" className="object-contain" style={{ height: "44px", width: "auto", mixBlendMode: "screen" }} /><span className="mt-[3px] block font-mono text-[8px] uppercase tracking-[.22em] text-bw-muted">Arquitetura &amp; Marcenaria</span></div>
        <div className="flex gap-6"><a href="https://www.instagram.com/bw.arquiteturaemarcenaria/" target="_blank" rel="noopener noreferrer" className="hover:text-bw-areia transition-colors">Instagram</a><a href="#" className="hover:text-bw-areia transition-colors">Pinterest</a></div>
      </div>
    </footer>
  </div>;
}

// ─── SCREEN: Login ────────────────────────────────────────────────────────────
type LoginTab = "pf" | "pj";
type LoginStep = "form" | "verify";

export function Login({ onNav, onClientLogin }: { onNav: (s: Screen) => void; onClientLogin: (tipo: ClienteTipo) => void }) {
  const [tab, setTab] = useState<LoginTab>("pf");
  const [step, setStep] = useState<LoginStep>("form");
  const [cnpj, setCnpj] = useState("");
  const [pfEmail, setPfEmail] = useState("");
  const [pfPassword, setPfPassword] = useState("");
  const [pjEmail, setPjEmail] = useState("");
  const [pjPassword, setPjPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function formatCNPJ(v: string) {
    const d = v.replace(/\D/g, "").slice(0, 14);
    return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")
            .replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "$1.$2.$3/$4")
            .replace(/^(\d{2})(\d{3})(\d{3})$/, "$1.$2.$3")
            .replace(/^(\d{2})(\d{3})$/, "$1.$2")
            .replace(/^(\d{2})$/, "$1");
  }

  async function handleLogin(email: string, senha: string) {
    setError(null);
    if (!email.trim() || !senha) {
      setError("Informe e-mail e senha.");
      return;
    }
    setLoading(true);
    try {
      const { perfil } = await apiLogin(email.trim(), senha);
      // Rota decidida pela role do backend (claim "perfil" do JWT), não pela aba selecionada.
      if (perfil === "ADMIN") {
        onNav("funil");
      } else {
        onClientLogin(tab);
      }
    } catch (err: any) {
      // O modo mock permite explorar a interface, mas não cria uma sessão autenticada.
      if (!err?.response && import.meta.env.VITE_USE_MOCK === "true") { if (email.toLowerCase().includes("admin") || email.toLowerCase().includes("bwtestes")) { onNav("funil"); } else { onClientLogin(tab); } return; }
      const status = err?.response?.status;
      setError(
        status === 423
          ? mensagemErroApi(err, "Esta conta está temporariamente bloqueada. Use " + "Esqueci minha senha" + " para recuperar o acesso.")
          : status === 401 || status === 403
          ? "E-mail ou senha inválidos."
          : "Não foi possível entrar. Verifique se o backend está no ar e tente novamente."
      );
    } finally {
      setLoading(false);
    }
  }

  const glassInput = "w-full bg-transparent border-0 border-b border-white/20 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-bw-dourado transition-colors";
  const glassLabel = "block text-[10px] font-mono uppercase tracking-[.18em] text-white/40 mb-1";

  return (
    <div className="relative min-h-full flex overflow-hidden bg-bw-preto">
      {/* Full-bleed background */}
      <img
        src={bwLoginBg}
        alt="Projeto de marcenaria BW"
        className="absolute inset-0 h-full w-full object-cover opacity-50"
        style={{ filter: "blur(2px)" }}
      />
      <div className="absolute inset-0 bg-bw-preto/60" />

      {/* Left: editorial copy */}
      <div className="relative z-10 hidden lg:flex flex-col justify-center px-16 xl:px-24 w-1/2">
        <button onClick={() => onNav("institucional")} className="mb-16 text-[10px] font-mono uppercase tracking-[.18em] text-white/40 hover:text-bw-dourado transition-colors flex items-center gap-2">
          <span>←</span> Voltar ao site
        </button>
        <div className="mb-6 font-mono text-[10px] uppercase tracking-[.22em] text-bw-dourado flex items-center gap-3">
          <span className="h-px w-6 bg-bw-dourado" /> Área do cliente
        </div>
        <h1 className="font-display text-[clamp(3rem,5vw,5.5rem)] font-medium leading-[.85] tracking-[-.04em] text-white mb-8">
          Bem-vindo<br /><em className="font-normal text-white/50">de volta.</em>
        </h1>
      </div>

      {/* Right: glass panel */}
      <div className="relative z-10 flex items-center justify-center w-full lg:w-1/2 px-6 py-12">
        <div className="w-full max-w-[400px]" style={{ background: "rgba(22,19,15,0.55)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "2px", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", padding: "40px 40px 36px" }}>

          {/* Logo */}
          <div className="mb-10">
            <img src={bwLogo} alt="BW Arquitetura e Marcenaria" style={{ height: "60px", width: "auto", mixBlendMode: "screen" }} />
            <div className="text-[10px] font-mono text-white/30 mt-2 uppercase tracking-[.18em]">Portal do cliente</div>
          </div>

          {step === "form" ? (
            <>
              <div className="mb-8">
                <h2 className="font-display text-3xl text-white leading-tight">Entrar</h2>
                <p className="text-[11px] font-mono text-white/35 mt-1">Selecione o tipo de cadastro</p>
              </div>

              {/* Tabs PF / PJ */}
              <div className="flex mb-8 border-b border-white/10">
                {(["pf","pj"] as LoginTab[]).map((t, i) => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`flex-1 pb-2.5 text-[10px] font-mono uppercase tracking-[.14em] transition-colors flex items-center justify-center gap-1.5 ${tab === t ? "text-bw-dourado border-b border-bw-dourado -mb-px" : "text-white/30 hover:text-white/60"}`}>
                    {i === 0 ? "Pessoa Física" : "Pessoa Jurídica"}
                  </button>
                ))}
              </div>

              {error && (
                <p className="mb-5 text-[11px] font-mono text-red-400/90 border border-red-400/30 bg-red-400/10 px-3 py-2">
                  {error}
                </p>
              )}

              {tab === "pf" ? (
                <div key="pf" className="flex flex-col gap-6">
                  <div>
                    <label className={glassLabel}>E-mail</label>
                    <input type="email" placeholder="seu@email.com" value={pfEmail} onChange={e => setPfEmail(e.target.value)} className={glassInput} />
                  </div>
                  <div>
                    <label className={glassLabel}>Senha</label>
                    <PasswordInput placeholder="••••••••" value={pfPassword} onChange={e => setPfPassword(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleLogin(pfEmail, pfPassword); }} className={glassInput} />
                    <div className="text-right mt-2">
                      <button type="button" onClick={() => onNav("esqueci-senha")} className="text-[10px] font-mono text-white/50 underline underline-offset-2 hover:text-bw-dourado transition-colors">Esqueci minha senha</button>
                    </div>
                  </div>
                  <button onClick={() => handleLogin(pfEmail, pfPassword)} disabled={loading} className="mt-2 w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                    {loading ? "Entrando…" : <>Entrar <span className="text-base leading-none">›</span></>}
                  </button>
                </div>
              ) : (
                <div key="pj" className="flex flex-col gap-6">
                  <div>
                    <label className={glassLabel}>CNPJ</label>
                    <input type="text" placeholder="00.000.000/0000-00" value={cnpj} onChange={e => setCnpj(formatCNPJ(e.target.value))} className={glassInput + " font-mono"} />
                    <p className="text-[9px] font-mono text-white/25 mt-1.5 flex items-center gap-1"><Icon.AlertCircle /> Validado na Receita Federal</p>
                  </div>
                  <div>
                    <label className={glassLabel}>E-mail corporativo</label>
                    <input type="email" placeholder="contato@empresa.com.br" value={pjEmail} onChange={e => setPjEmail(e.target.value)} className={glassInput} />
                  </div>
                  <div>
                    <label className={glassLabel}>Senha</label>
                    <PasswordInput placeholder="••••••••" value={pjPassword} onChange={e => setPjPassword(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleLogin(pjEmail, pjPassword); }} className={glassInput} />
                    <div className="text-right mt-2">
                      <button type="button" onClick={() => onNav("esqueci-senha")} className="text-[10px] font-mono text-white/50 underline underline-offset-2 hover:text-bw-dourado transition-colors">Esqueci minha senha</button>
                    </div>
                  </div>
                  <button onClick={() => handleLogin(pjEmail, pjPassword)} disabled={loading} className="mt-2 w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                    {loading ? "Entrando…" : <>Entrar <span className="text-base leading-none">›</span></>}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center">
              <div className="w-12 h-12 rounded-full border border-bw-dourado/40 flex items-center justify-center mx-auto mb-6 text-bw-dourado">
                <Icon.Mail />
              </div>
              <h2 className="font-display text-2xl text-white mb-2">Verifique seu e-mail</h2>
              <p className="text-[11px] font-mono text-white/35 mb-7 leading-relaxed">Código enviado para <span className="text-white/60">seu@email.com</span></p>
              <div className="flex gap-2 justify-center mb-7">
                {Array.from({ length: 6 }).map((_, i) => (
                  <input key={i} type="text" maxLength={1} className="w-10 h-12 bg-transparent border-b border-white/20 text-center text-lg font-mono text-white focus:outline-none focus:border-bw-dourado transition-colors" />
                ))}
              </div>
              <button onClick={() => onClientLogin(tab)} className="w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-3 mb-4">
                Verificar código <span className="text-base leading-none">›</span>
              </button>
              <p className="text-[10px] font-mono text-white/30">Não recebeu? <button className="text-white/50 hover:text-bw-dourado transition-colors underline">Reenviar</button></p>
              <button onClick={() => setStep("form")} className="mt-5 text-[10px] font-mono text-white/25 hover:text-white/50 transition-colors">← Voltar</button>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-white/8 flex items-center justify-between">
            <p className="text-[10px] font-mono text-white/25">
              Sem conta? <button onClick={() => onNav("cadastro")} className="text-white/50 hover:text-bw-dourado transition-colors underline">Criar conta</button>
            </p>
            <button onClick={() => onNav("institucional")} className="text-[10px] font-mono text-white/20 hover:text-white/40 transition-colors lg:hidden">← Site</button>
          </div>
          <div className="mt-4 text-center">
            <button onClick={() => { if (getPerfilAtual() === "ADMIN" || import.meta.env.VITE_USE_MOCK === "true") onNav("funil"); else setError("Entre com uma conta da equipe para acessar a plataforma."); }} className="text-[9px] font-mono text-white/15 hover:text-white/30 transition-colors">Acesso interno — Equipe BW ↗</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function mensagemErroApi(erro: unknown, padrao: string): string {
  const dados = (erro as { response?: { data?: unknown } })?.response?.data;
  if (typeof dados === "string" && dados.trim()) return dados;
  if (typeof dados === "object" && dados !== null && "message" in dados && typeof dados.message === "string") return dados.message;
  // ResponseStatusException do Spring é serializado como ProblemDetail.
  if (typeof dados === "object" && dados !== null && "detail" in dados && typeof dados.detail === "string") return dados.detail;
  return padrao;
}

function PublicAuthLayout({
  eyebrow,
  title,
  description,
  onBack,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-full overflow-hidden bg-bw-preto">
      <img src={bwLoginBg} alt="Projeto de marcenaria BW" className="absolute inset-0 h-full w-full object-cover opacity-50" style={{ filter: "blur(2px)" }} />
      <div className="absolute inset-0 bg-bw-preto/60" />
      <div className="relative z-10 hidden w-1/2 flex-col justify-center px-16 xl:px-24 lg:flex">
        <button onClick={onBack} className="mb-16 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-white/40 transition-colors hover:text-bw-dourado"><span>←</span> Voltar ao login</button>
        <div className="mb-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[.22em] text-bw-dourado"><span className="h-px w-6 bg-bw-dourado" /> {eyebrow}</div>
        <h1 className="mb-8 font-display text-[clamp(3rem,5vw,5.5rem)] font-medium leading-[.85] tracking-[-.04em] text-white">{title}</h1>
        <p className="max-w-md text-sm leading-relaxed text-white/55">{description}</p>
      </div>
      <div className="relative z-10 flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-[400px]" style={{ background: "rgba(22,19,15,0.55)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "2px", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", padding: "40px 40px 36px" }}>
          <div className="mb-10"><img src={bwLogo} alt="BW Arquitetura e Marcenaria" style={{ height: "60px", width: "auto", mixBlendMode: "screen" }} /><div className="mt-2 text-[10px] font-mono uppercase tracking-[.18em] text-white/30">Portal do cliente</div></div>
          {children}
          <div className="mt-8 border-t border-white/8 pt-6 text-center lg:hidden"><button onClick={onBack} className="text-[10px] font-mono text-white/35 transition-colors hover:text-bw-dourado">← Voltar ao login</button></div>
        </div>
      </div>
    </div>
  );
}

function EsqueciSenha({ onNav }: { onNav: (s: Screen) => void }) {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [segundosRestantes, setSegundosRestantes] = useState(0);

  useEffect(() => {
    if (!segundosRestantes) return;
    const temporizador = window.setTimeout(() => setSegundosRestantes(segundos => segundos - 1), 1000);
    return () => window.clearTimeout(temporizador);
  }, [segundosRestantes]);

  const enviar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviando || segundosRestantes) return;
    setEnviando(true);
    setErro("");
    try {
      await solicitarRedefinicaoSenha(email.trim());
      setEnviado(true);
      setSegundosRestantes(60);
    } catch (causa) {
      setErro(mensagemErroApi(causa, "Informe um e-mail válido."));
    } finally {
      setEnviando(false);
    }
  };

  const inputClass = "w-full border-0 border-b border-white/20 bg-transparent py-3 text-sm text-white placeholder-white/30 transition-colors focus:border-bw-dourado focus:outline-none";
  return <PublicAuthLayout eyebrow="Recuperação de acesso" title={<>Esqueceu<br /><em className="font-normal text-white/50">a senha?</em></>} description="Informe seu e-mail para receber um link seguro de redefinição de senha." onBack={() => onNav("login")}>
    <div className="mb-7"><h2 className="font-display text-3xl leading-tight text-white">Redefinir senha</h2><p className="mt-1 text-[11px] font-mono text-white/35">Enviaremos um link para o seu e-mail</p></div>
    {enviado && <p className="mb-5 border border-bw-dourado/40 bg-bw-dourado/10 px-3 py-3 text-xs leading-relaxed text-bw-areia" role="status">Se esse e-mail estiver cadastrado, enviamos um link para redefinir a senha.</p>}
    {erro && <p className="mb-5 border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200" role="alert">{erro}</p>}
    <form onSubmit={evento => void enviar(evento)} className="flex flex-col gap-6">
      <div><label className="mb-1 block text-[10px] font-mono uppercase tracking-[.18em] text-white/40">E-mail</label><input type="email" autoComplete="email" required maxLength={150} placeholder="seu@email.com" value={email} onChange={evento => { setEmail(evento.target.value); setErro(""); }} className={inputClass} /></div>
      <button type="submit" disabled={enviando || segundosRestantes > 0} className="mt-2 flex w-full items-center justify-center gap-3 border border-bw-dourado/60 bg-bw-dourado/10 py-3 text-[11px] font-mono uppercase tracking-[.18em] text-bw-dourado transition-colors hover:bg-bw-dourado/20 disabled:cursor-not-allowed disabled:opacity-50">{enviando ? "Enviando..." : segundosRestantes ? `Aguarde ${segundosRestantes}s` : enviado ? "Reenviar link" : "Enviar link"}<span className="text-base leading-none">›</span></button>
    </form>
  </PublicAuthLayout>;
}

function RedefinirSenha({ onNav }: { onNav: (s: Screen) => void }) {
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [erroLink, setErroLink] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const token = new URLSearchParams(window.location.search).get("token")?.trim() ?? "";

  useEffect(() => {
    if (!concluido) return;
    const redirecionamento = window.setTimeout(() => onNav("login"), 1800);
    return () => window.clearTimeout(redirecionamento);
  }, [concluido, onNav]);

  const enviar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!token) {
      setErro("Link inválido ou expirado.");
      setErroLink(true);
      return;
    }
    const erroSenha = validarSenhaForte(senha);
    if (erroSenha) {
      setErro(erroSenha);
      setErroLink(false);
      return;
    }
    if (senha !== confirmarSenha) {
      setErro("As senhas não conferem.");
      setErroLink(false);
      return;
    }
    setEnviando(true);
    setErro("");
    setErroLink(false);
    try {
      await redefinirSenha(token, senha, confirmarSenha);
      setConcluido(true);
    } catch (causa) {
      const mensagem = mensagemErroApi(causa, "Não foi possível alterar a senha. Tente novamente.");
      setErro(mensagem);
      setErroLink(mensagem === "Link inválido ou expirado" || mensagem === "Link inválido ou expirado.");
    } finally {
      setEnviando(false);
    }
  };

  const inputClass = "w-full border-0 border-b border-white/20 bg-transparent py-3 pr-8 text-sm text-white placeholder-white/30 transition-colors focus:border-bw-dourado focus:outline-none";
  return <PublicAuthLayout eyebrow="Segurança da conta" title={<>Uma nova<br /><em className="font-normal text-white/50">senha.</em></>} description="Defina uma senha segura para voltar a acessar o portal BW." onBack={() => onNav("login")}>
    {concluido ? <div className="flex flex-col gap-5"><div className="border border-bw-dourado/40 bg-bw-dourado/10 p-4 text-sm text-bw-areia"><div className="mb-1 font-mono text-[10px] uppercase tracking-[.16em] text-bw-dourado">Senha alterada</div>Sua conta foi desbloqueada. Você será direcionado ao login.</div><button type="button" onClick={() => onNav("login")} className="w-full border border-bw-dourado/60 bg-bw-dourado/10 py-3 text-[11px] font-mono uppercase tracking-[.18em] text-bw-dourado transition-colors hover:bg-bw-dourado/20">Ir para o login</button></div> : <>
      <div className="mb-7"><h2 className="font-display text-3xl leading-tight text-white">Criar nova senha</h2><p className="mt-1 text-[11px] font-mono text-white/35">Mín. 8 caracteres, com maiúscula, número e caractere especial</p></div>
      {erro && <p className="mb-5 border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200" role="alert">{erro}{erroLink && <button type="button" onClick={() => onNav("esqueci-senha")} className="ml-1 text-bw-dourado underline">Pedir novo link</button>}</p>}
      <form onSubmit={evento => void enviar(evento)} className="flex flex-col gap-5">
        <div>
          <label className="mb-1 block text-[10px] font-mono uppercase tracking-[.18em] text-white/40">Nova senha</label>
          <PasswordInput value={senha} onChange={evento => { setSenha(evento.target.value); setErro(""); setErroLink(false); }} autoComplete="new-password" minLength={8} maxLength={72} required placeholder="Entre 8 e 72 caracteres" className={inputClass} />
          <div className="mt-2.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {avaliarRegrasSenha(senha).map(({ label, ok }) => (
              <div key={label} className={`flex items-center gap-1.5 text-[9px] font-mono ${ok ? "text-white/70" : "text-white/25"}`}>
                <span className={ok ? "text-bw-dourado" : ""}>{ok ? "✓" : "–"}</span>{label}
              </div>
            ))}
          </div>
        </div>
        <div><label className="mb-1 block text-[10px] font-mono uppercase tracking-[.18em] text-white/40">Confirmar senha</label><PasswordInput value={confirmarSenha} onChange={evento => { setConfirmarSenha(evento.target.value); setErro(""); setErroLink(false); }} autoComplete="new-password" minLength={8} maxLength={72} required placeholder="Repita a senha" className={inputClass} /></div>
        <button type="submit" disabled={enviando} className="mt-2 flex w-full items-center justify-center gap-3 border border-bw-dourado/60 bg-bw-dourado/10 py-3 text-[11px] font-mono uppercase tracking-[.18em] text-bw-dourado transition-colors hover:bg-bw-dourado/20 disabled:cursor-not-allowed disabled:opacity-50">{enviando ? "Alterando senha..." : "Alterar senha"}<span className="text-base leading-none">›</span></button>
      </form>
    </>}
  </PublicAuthLayout>;
}

// ─── SCREEN: Cadastro ─────────────────────────────────────────────────────────
type CadTab = "pf" | "pj";
type CadStep = "dados" | "contato" | "confirmacao";

const COMO_CONHECEU_OPTIONS = [
  { value: "Site", label: "Site" },
  { value: "instagram", label: "Instagram" },
  { value: "indicacao", label: "Indicação de conhecido" },
  { value: "google", label: "Google / pesquisa" },
  { value: "houzz", label: "Houzz" },
  { value: "evento", label: "Evento ou feira" },
  { value: "outro", label: "Outro" },
];

function ComoConheceuFields({ comoConheceu, setComoConheceu, instagramUser, setInstagramUser, glassInput, glassLabel }: {
  comoConheceu: string; setComoConheceu: (v: string) => void;
  instagramUser: string; setInstagramUser: (v: string) => void;
  glassInput: string; glassLabel: string;
}) {
  return (
    <div className="pt-2 flex flex-col gap-5">
      <div className="border-t border-white/8 pt-4">
        <div className="text-[9px] font-mono uppercase tracking-[.18em] text-white/25 mb-3">Origem do contato</div>
        <div>
          <label className={glassLabel}>Como nos conheceu?</label>
          <select
            value={comoConheceu}
            onChange={e => { setComoConheceu(e.target.value); if (e.target.value !== "instagram") setInstagramUser(""); }}
            className={glassInput + " cursor-pointer bg-transparent appearance-none"}
            style={{ backgroundImage: "none" }}
          >
            <option value="" disabled style={{ background: "#16130f", color: "#fff" }}>Selecione uma opção</option>
            {COMO_CONHECEU_OPTIONS.map(o => (
              <option key={o.value} value={o.value} style={{ background: "#16130f", color: "#fff" }}>{o.label}</option>
            ))}
          </select>
        </div>
        {comoConheceu === "instagram" && (
          <div className="mt-4">
            <label className={glassLabel}>Seu perfil no Instagram</label>
            <div className="relative">
              <span className="absolute left-0 bottom-3 text-white/30 text-sm font-mono select-none">@</span>
              <input
                type="text"
                placeholder="seuperfil"
                value={instagramUser}
                onChange={e => setInstagramUser(e.target.value.replace(/^@/, "").replace(/\s/g, ""))}
                className={glassInput + " pl-4"}
              />
            </div>
            <p className="text-[9px] font-mono text-white/25 mt-1.5">Opcional — nos ajuda a entender como chegou até nós</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function Cadastro({ onNav, onClientLogin }: { onNav: (s: Screen) => void; onClientLogin: (tipo: ClienteTipo) => void }) {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const cadastroPorConvite = Boolean(token);
  const [linkValido, setLinkValido] = useState(!cadastroPorConvite);
  const [validando, setValidando] = useState(Boolean(token));
  const [erroLink, setErroLink] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroCadastro, setErroCadastro] = useState("");
  const [nome, setNome] = useState("");
  const [sobrenome, setSobrenome] = useState("");
  const [email, setEmail] = useState("");
  const [emailBloqueado, setEmailBloqueado] = useState(false);
  const [dataNascimento, setDataNascimento] = useState("");
  const [razaoSocial, setRazaoSocial] = useState("");
  const [nomeFantasia, setNomeFantasia] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [aceitou, setAceitou] = useState(false);
  const [cadastroConcluido, setCadastroConcluido] = useState(false);
  const enviandoRef = useRef(false);
  const [tab, setTab] = useState<CadTab>("pf");
  const [step, setStep] = useState<CadStep>("dados");
  const [cnpj, setCnpj] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [comoConheceu, setComoConheceu] = useState(cadastroPorConvite ? "" : "Site");
  const [instagramUser, setInstagramUser] = useState("");

  function formatCNPJ(v: string) {
    const d = v.replace(/\D/g, "").slice(0, 14);
    return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5").replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "$1.$2.$3/$4").replace(/^(\d{2})(\d{3})(\d{3})$/, "$1.$2.$3").replace(/^(\d{2})(\d{3})$/, "$1.$2").replace(/^(\d{2})$/, "$1");
  }
  const formatCPF = maskCpf;
  const formatPhone = maskTelefone;

  useEffect(() => {
    if (!token) return;
    let ativo = true;
    validarLinkCadastro(token).then(dados => {
      if (ativo) {
        setLinkValido(true);
        if (dados.nome) setNome(dados.nome);
        if (dados.email) {
          setEmail(dados.email);
          setEmailBloqueado(true);
        }
      }
    }).catch(() => { if (ativo) setErroLink("Este link de cadastro é inválido, expirou ou já foi utilizado. Solicite um novo link à equipe BW."); })
      .finally(() => { if (ativo) setValidando(false); });
    return () => { ativo = false; };
  }, [token]);

  async function concluirCadastro() {
    if (cadastroConcluido) { onNav("login"); return; }
    if (enviandoRef.current) return;
    if (!cadastroConcluido) {
      const erroSenha = validarSenhaForte(senha);
      if (erroSenha) {
        setErroCadastro(erroSenha);
        return;
      }
      if (senha !== confirmarSenha) {
        setErroCadastro("As senhas não conferem.");
        return;
      }
      if (!aceitou) {
        setErroCadastro("Aceite os Termos de Uso e a Política de Privacidade para continuar.");
        return;
      }
    }
    enviandoRef.current = true;
    setEnviando(true);
    setErroCadastro("");
    const payload: CadastroPayload = {
      token: token || undefined, tipoCliente: tab === "pf" ? "PESSOA_FISICA" : "PESSOA_JURIDICA",
      nome: nome.trim(), sobrenome: sobrenome.trim(), cpf: cpf.replace(/\D/g, ""),
      dataNascimento: dataNascimento || null, email: email.trim(), telefone: phone.replace(/\D/g, ""),
      origemContato: comoConheceu, senha, cnpj: tab === "pj" ? cnpj.replace(/\D/g, "") : null,
      razaoSocial: tab === "pj" ? razaoSocial.trim() : null, nomeFantasia: tab === "pj" ? nomeFantasia.trim() : null,
    };
    try {
      if (!cadastroConcluido) {
        if (cadastroPorConvite) {
          await cadastrarCliente(payload);
        } else {
          const { token: _, ...payloadDireto } = payload;
          await cadastrarClienteDireto(payloadDireto);
          onNav("login");
          return;
        }
        setCadastroConcluido(true);
      }
      try {
        const { perfil } = await apiLogin(payload.email, senha);
        if (perfil === "CLIENTE") onClientLogin(tab);
        else onNav("login");
      } catch {
        setErroCadastro("Cadastro concluído! O login automático não foi possível. Acesse com seu e-mail e senha.");
      }
    } catch (erro: any) {
      setErroCadastro(erro?.response?.data?.message || "Não foi possível concluir o cadastro. Confira os dados e tente novamente.");
    } finally { enviandoRef.current = false; setEnviando(false); }
  }

  const steps: CadStep[] = ["dados", "contato", "confirmacao"];

  const glassInput = "w-full bg-transparent border-0 border-b border-white/20 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-bw-dourado transition-colors";
  const glassLabel = "block text-[10px] font-mono uppercase tracking-[.18em] text-white/40 mb-1";
  const stepIdx = steps.indexOf(step);

  return (
    <div className="relative min-h-full flex overflow-hidden bg-bw-preto">
      <img
        src={bwLoginBg}
        alt="Projeto de marcenaria BW"
        className="absolute inset-0 h-full w-full object-cover opacity-50"
        style={{ filter: "blur(2px)" }}
      />
      <div className="absolute inset-0 bg-bw-preto/60" />

      {/* Left panel */}
      <div className="relative z-10 hidden lg:flex flex-col justify-center px-16 xl:px-24 w-1/2">
        <button onClick={() => onNav("institucional")} className="mb-16 text-[10px] font-mono uppercase tracking-[.18em] text-white/40 hover:text-bw-dourado transition-colors flex items-center gap-2">
          <span>←</span> Voltar ao site
        </button>
        <div className="mb-6 font-mono text-[10px] uppercase tracking-[.22em] text-bw-dourado flex items-center gap-3">
          <span className="h-px w-6 bg-bw-dourado" /> Nova conta
        </div>
        <h1 className="font-display text-[clamp(3rem,5vw,5.5rem)] font-medium leading-[.85] tracking-[-.04em] text-white mb-8">
          Crie seu<br /><em className="font-normal text-white/50">espaço.</em>
        </h1>

      </div>

      {/* Right: form panel — scrollable on small screens */}
      <div className="relative z-10 flex items-start lg:items-center justify-center w-full lg:w-1/2 px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-[420px]" style={{ background: "rgba(22,19,15,0.55)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "2px", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", padding: "40px 40px 36px" }}>

          {/* Logo */}
          <div className="mb-8">
            <img src={bwLogo} alt="BW Arquitetura e Marcenaria" style={{ height: "60px", width: "auto", mixBlendMode: "screen" }} />
            <div className="text-[10px] font-mono text-white/30 mt-2 uppercase tracking-[.18em]">Criar nova conta</div>
          </div>

          {/* Mobile step indicator */}
          <div className="flex items-center gap-1.5 mb-8 lg:hidden">
            {steps.map((s, i) => (
              <div key={s} className={`h-px flex-1 transition-colors ${stepIdx >= i ? "bg-bw-dourado" : "bg-white/15"}`} />
            ))}
          </div>

          {validando && <p role="status" className="mb-5 text-sm text-white">Validando seu link de cadastro...</p>}
          {!validando && !linkValido && <p role="alert" className="mb-5 border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">{erroLink || "Este link de cadastro é inválido ou expirou."}</p>}
          {erroCadastro && linkValido && <p role="alert" className="mb-5 border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">{erroCadastro}</p>}
          {/* STEP 1: Dados pessoais ou da empresa */}
          {linkValido && step === "dados" && (
            <>
              <div className="mb-7">
                <h2 className="font-display text-3xl text-white leading-tight">{tab === "pf" ? "Seus dados" : "Dados da empresa"}</h2>
                <p className="text-[11px] font-mono text-white/35 mt-1">Etapa 1 de {steps.length}</p>
              </div>

              {/* PF / PJ tabs */}
              <div className="flex mb-7 border-b border-white/10">
                {(["pf","pj"] as CadTab[]).map((t, i) => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`flex-1 pb-2.5 text-[10px] font-mono uppercase tracking-[.14em] transition-colors flex items-center justify-center gap-1.5 ${tab === t ? "text-bw-dourado border-b border-bw-dourado -mb-px" : "text-white/30 hover:text-white/60"}`}>
                    {i === 0 ? "Pessoa Física" : "Pessoa Jurídica"}
                  </button>
                ))}
              </div>

              {tab === "pf" ? (
                <div key="pf" className="flex flex-col gap-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={glassLabel}>Nome</label>
                      <input type="text" maxLength={100} placeholder="Nome" value={nome} onChange={e => setNome(e.target.value)} className={glassInput} />
                    </div>
                    <div>
                      <label className={glassLabel}>Sobrenome</label>
                      <input type="text" maxLength={100} placeholder="Sobrenome" value={sobrenome} onChange={e => setSobrenome(e.target.value)} className={glassInput} />
                    </div>
                  </div>
                  <div>
                    <label className={glassLabel}>CPF</label>
                    <input type="text" placeholder="000.000.000-00" value={cpf} onChange={e => setCpf(formatCPF(e.target.value))} className={glassInput + " font-mono"} />
                  </div>
                  <div>
                    <label className={glassLabel}>Data de nascimento</label>
                    <input type="date" value={dataNascimento} onChange={e => setDataNascimento(e.target.value)} className={glassInput + " font-mono bw-date-dark"} />
                  </div>
                </div>
              ) : (
                <div key="pj" className="flex flex-col gap-5">
                  <div>
                    <label className={glassLabel}>CNPJ</label>
                    <input type="text" placeholder="00.000.000/0001-00" value={cnpj} onChange={e => setCnpj(formatCNPJ(e.target.value))} className={glassInput + " font-mono"} />
                    <p className="text-[9px] font-mono text-white/25 mt-1.5 flex items-center gap-1"><Icon.AlertCircle /> CNPJ conferido ao enviar o cadastro</p>
                  </div>
                  <div>
                    <label className={glassLabel}>Razão social</label>
                    <input type="text" maxLength={150} placeholder="Nome da empresa Ltda." value={razaoSocial} onChange={e => setRazaoSocial(e.target.value)} className={glassInput} />
                  </div>
                  <div>
                    <label className={glassLabel}>Nome fantasia</label>
                    <input type="text" maxLength={150} placeholder="BW Arquitetura" value={nomeFantasia} onChange={e => setNomeFantasia(e.target.value)} className={glassInput} />
                  </div>
                </div>
              )}

              <button onClick={() => {
                 if ((tab === "pf" && (!nome.trim() || !sobrenome.trim() || cpf.replace(/\D/g, "").length !== 11)) || (tab === "pj" && (cnpj.replace(/\D/g, "").length !== 14 || !razaoSocial.trim()))) {
                   setErroCadastro(tab === "pf" ? "Preencha nome, sobrenome e um CPF válido." : "Preencha CNPJ e razão social.");
                   return;
                 }
                 setErroCadastro(""); setStep("contato");
               }} className="mt-8 w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-3">
                Continuar <span className="text-base leading-none">›</span>
              </button>
            </>
          )}

          {/* STEP 2: Contato */}
          {linkValido && step === "contato" && (
            <div className="flex flex-col gap-5">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-bw-dourado/70 border-b border-white/10 pb-4 mb-2">
                  <Icon.Check /> {tab === "pf" ? "Dados pessoais preenchidos" : "Dados da empresa preenchidos"}
                </div>
                <h2 className="font-display text-3xl text-white leading-tight mt-4">Contato</h2>
                <p className="text-[11px] font-mono text-white/35 mt-1">Etapa 2 de {steps.length}</p>
              </div>
              {tab === "pj" && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><label className={glassLabel}>Nome do responsável</label><input type="text" maxLength={100} placeholder="Nome" value={nome} onChange={e => setNome(e.target.value)} className={glassInput} /></div>
                    <div><label className={glassLabel}>Sobrenome do responsável</label><input type="text" maxLength={100} placeholder="Sobrenome" value={sobrenome} onChange={e => setSobrenome(e.target.value)} className={glassInput} /></div>
                  </div>
                  <div><label className={glassLabel}>CPF do responsável</label><input type="text" placeholder="000.000.000-00" value={cpf} onChange={e => setCpf(formatCPF(e.target.value))} className={glassInput + " font-mono"} /></div>
                </>
              )}
              <div>
                <label className={glassLabel}>{tab === "pf" ? "E-mail" : "E-mail corporativo"}</label>
                <input type="email" maxLength={150} placeholder={tab === "pf" ? "seu@email.com" : "contato@empresa.com.br"} value={email} disabled={emailBloqueado} onChange={e => setEmail(e.target.value)} className={glassInput} />
                <p className="text-[9px] font-mono text-white/25 mt-1.5 flex items-center gap-1"><Icon.AlertCircle /> {emailBloqueado ? "E-mail vinculado ao convite" : cadastroPorConvite ? "Cadastro autorizado pelo link da equipe BW" : "Seu cadastro será enviado para a equipe BW"}</p>
              </div>
              <div>
                <label className={glassLabel}>{tab === "pf" ? "Celular / WhatsApp" : "Telefone comercial"}</label>
                <input type="tel" maxLength={15} placeholder={tab === "pf" ? "(11) 99999-9999" : "(11) 3000-0000"} value={phone} onChange={e => setPhone(formatPhone(e.target.value))} className={glassInput + " font-mono"} />
              </div>
              <ComoConheceuFields comoConheceu={comoConheceu} setComoConheceu={setComoConheceu} instagramUser={instagramUser} setInstagramUser={setInstagramUser} glassInput={glassInput} glassLabel={glassLabel} />
              <button onClick={() => {
                if (!nome.trim() || !sobrenome.trim() || cpf.replace(/\D/g, "").length !== 11 || !email.includes("@") || phone.replace(/\D/g, "").length < 10 || !comoConheceu) {
                  setErroCadastro("Preencha nome, sobrenome, CPF, e-mail, telefone e origem do contato.");
                  return;
                }
                setErroCadastro(""); setStep("confirmacao");
              }} className="mt-3 w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-3">
                Continuar <span className="text-base leading-none">›</span>
              </button>
              <button onClick={() => { setErroCadastro(""); setStep("dados"); }} className="text-xs text-bw-areia underline">← Voltar</button>
            </div>
          )}

          {/* STEP 3: Senha */}
          {linkValido && step === "confirmacao" && (
            <div className="flex flex-col gap-5">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-bw-dourado/70 border-b border-white/10 pb-4 mb-2">
                  <Icon.Check /> {cadastroPorConvite ? "Link de cadastro validado" : "Dados de cadastro preenchidos"}
                </div>
                <h2 className="font-display text-3xl text-white leading-tight mt-4">Definir senha</h2>
                <p className="text-[11px] font-mono text-white/35 mt-1">Etapa 3 de {steps.length} · mínimo 8 caracteres</p>
              </div>
              <div>
                <label className={glassLabel}>Senha</label>
                <PasswordInput maxLength={72} placeholder="Entre 8 e 72 caracteres" value={senha} onChange={e => { setSenha(e.target.value); setErroCadastro(""); }} className={glassInput} />
                {(() => {
                  const regras = avaliarRegrasSenha(senha);
                  const atendidas = senha.length > 0 ? regras.filter(r => r.ok).length : 0;
                  return (
                    <>
                      <div className="flex gap-1 mt-3">
                        {[0, 1, 2, 3].map(i => (
                          <div key={i} className={`flex-1 h-px transition-colors ${i < atendidas ? "bg-bw-dourado" : "bg-white/10"}`} />
                        ))}
                      </div>
                      <div className="mt-2.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                        {regras.map(({ label, ok }) => (
                          <div key={label} className={`flex items-center gap-1.5 text-[9px] font-mono ${ok ? "text-white/70" : "text-white/25"}`}>
                            <span className={ok ? "text-bw-dourado" : ""}>{ok ? "✓" : "–"}</span>{label}
                          </div>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
              <div>
                <label className={glassLabel}>Confirmar senha</label>
                <PasswordInput maxLength={72} placeholder="Repita a senha" value={confirmarSenha} onChange={e => { setConfirmarSenha(e.target.value); setErroCadastro(""); }} className={glassInput} />
              </div>
              <div className="flex items-start gap-2.5 pt-1">
                <input type="checkbox" checked={aceitou} onChange={e => { setAceitou(e.target.checked); setErroCadastro(""); }} className="mt-0.5 accent-bw-dourado" />
                <label className="text-[10px] font-mono text-white/35 leading-relaxed">Li e aceito os <a href="#" className="text-white/60 hover:text-bw-dourado transition-colors underline">Termos de Uso</a> e a <a href="#" className="text-white/60 hover:text-bw-dourado transition-colors underline">Política de Privacidade</a></label>
              </div>
              <button onClick={() => void concluirCadastro()} disabled={enviando} className="w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-3 disabled:opacity-50">
                {enviando ? "Criando conta..." : cadastroConcluido ? "Ir para o login" : cadastroPorConvite ? "Criar conta e entrar" : "Criar conta"} <span className="text-base leading-none">›</span>
              </button>
              {!cadastroConcluido && <button onClick={() => { setErroCadastro(""); setStep("contato"); }} className="text-xs text-bw-areia underline">← Voltar ao contato</button>}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-white/8 flex items-center justify-between">
            <p className="text-[10px] font-mono text-white/25">
              Já tem conta? <button onClick={() => onNav("login")} className="text-white/50 hover:text-bw-dourado transition-colors underline">Entrar</button>
            </p>
            <button onClick={() => onNav("institucional")} className="text-[10px] font-mono text-white/20 hover:text-white/40 transition-colors lg:hidden">← Site</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PORTAL DO CLIENTE ────────────────────────────────────────────────────────
type PortalTab = "mensagens" | "agendamentos" | "conta";

function ClienteConta({ tipo }: { tipo: ClienteTipo }) {
  // estilos reutilizados
  const glassInput = "w-full bg-transparent border-0 border-b border-white/20 py-3 text-[13px] text-white placeholder-white/30 focus:outline-none focus:border-bw-dourado transition-colors";
  const glassLabel = "block text-[10px] font-mono uppercase tracking-[.18em] text-white/40 mb-1.5";
  const readOnly = "w-full bg-transparent border-0 border-b border-white/10 py-3 text-[13px] text-white/40 font-mono cursor-not-allowed select-none";

  const formatCnpjFull = (value: string) => {
    const digits = onlyDigits(value).slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  };

  // viewmodel / integração com backend
  const vm = useMinhaContaViewModel();

  const [saved, setSaved] = useState(false);
  const [erroSalvar, setErroSalvar] = useState("");

  // campos do formulário (controlados)
  const [nome, setNome] = useState("");
  const [sobrenome, setSobrenome] = useState("");
  const [dataNascimento, setDataNascimento] = useState<string | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [origemContato, setOrigemContato] = useState("");
  const [instagramUsername, setInstagramUsername] = useState("");

  // empresa / pj
  const [cnpj, setCnpj] = useState("");
  const [razaoSocial, setRazaoSocial] = useState("");
  const [nomeFantasia, setNomeFantasia] = useState("");

  // responsável legal (pj)
  const [responsavelNome, setResponsavelNome] = useState("");

  // senhas
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");

  const tipoEfetivo: ClienteTipo =
    vm.data?.tipoCliente === "PESSOA_JURIDICA"
      ? "pj"
      : vm.data?.tipoCliente === "PESSOA_FISICA"
      ? "pf"
      : tipo;
  const cpfFormatado = vm.data?.cpf ? maskCpf(vm.data.cpf) : "";

  // inicializa campos quando dados chegam do backend
  useEffect(() => {
    if (vm.data) {
      const d = vm.data;
      setNome(d.nome ?? "");
      setSobrenome(d.sobrenome ?? "");
      setDataNascimento(d.dataNascimento ?? undefined);
      setEmail(d.email ?? "");
      setTelefone(maskTelefone(d.telefone || d.empresa?.telefone || ""));
      setOrigemContato(d.origemContato ?? "");
      setInstagramUsername(d.instagramUsername ?? "");

      if (d.empresa) {
        setCnpj(formatCnpjFull(d.empresa.cnpj ?? ""));
        setRazaoSocial(d.empresa.razaoSocial ?? "");
        setNomeFantasia(d.empresa.nomeFantasia ?? "");
      }

      // responsável legal: usar nome/sobrenome do usuário como fallback
      setResponsavelNome(`${d.nome ?? ""} ${d.sobrenome ?? ""}`.trim());
    }
  }, [vm.data]);

  // salvar alterações
  const salvar = async () => {
    setErroSalvar("");
    const digitosTelefone = onlyDigits(telefone);
    if (digitosTelefone.length < 10) {
      setErroSalvar("Informe um telefone válido com DDD.");
      return;
    }

    const alterandoSenha = Boolean(senhaAtual || novaSenha || confirmarNovaSenha);
    if (alterandoSenha) {
      if (!senhaAtual) {
        setErroSalvar("Informe sua senha atual para alterar a senha.");
        return;
      }
      const erroNovaSenha = validarSenhaForte(novaSenha, "A nova senha");
      if (erroNovaSenha) {
        setErroSalvar(erroNovaSenha);
        return;
      }
      if (novaSenha !== confirmarNovaSenha) {
        setErroSalvar("A confirmação não confere com a nova senha.");
        return;
      }
    }

    let nomeFinal = nome.trim();
    let sobrenomeFinal = sobrenome.trim();
    if (tipoEfetivo === "pj" && responsavelNome.trim()) {
      const partes = responsavelNome.trim().split(/\s+/);
      nomeFinal = partes[0] ?? nomeFinal;
      sobrenomeFinal = partes.slice(1).join(" ") || sobrenomeFinal;
    }

    const payload: any = {
      nome: nomeFinal,
      sobrenome: sobrenomeFinal,
      dataNascimento: dataNascimento ?? null,
      email: email.trim(),
      telefone: digitosTelefone,
      origemContato: origemContato || null,
      instagramUsername: instagramUsername || null,
      razaoSocial: razaoSocial || null,
      nomeFantasia: nomeFantasia || null,
      senhaAtual: senhaAtual || null,
      novaSenha: novaSenha || null,
      confirmarNovaSenha: confirmarNovaSenha || null,
    };

    try {
      await vm.salvar(payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      // limpar campos de senha
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarNovaSenha("");
    } catch (err) {
      setErroSalvar(mensagemErroApi(err, "Não foi possível salvar as alterações. Confira os dados e tente novamente."));
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto rounded-sm" style={{ background: "rgba(22,19,15,0.45)", border: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)", boxShadow: "0 20px 40px rgba(0,0,0,0.2)" }}>
      <div className="sticky top-0 z-10 px-5 py-6 sm:px-8 sm:py-7" style={{ background: "rgba(22,19,15,0.85)", borderBottom: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(12px)" }}>
        <div className="flex items-center gap-3">
          <div className="text-[10px] font-mono text-bw-dourado uppercase tracking-[.22em] flex items-center gap-2"><span className="h-px w-4 bg-bw-dourado" /> {tipoEfetivo === "pf" ? "Pessoa Física" : "Pessoa Jurídica"}</div>
        </div>
        <div className="font-display text-3xl tracking-tight text-white mt-3">Minha Conta</div>
      </div>

      <div className="flex flex-col gap-10 px-5 py-6 sm:px-8 sm:py-8">
        {erroSalvar && (
          <p role="alert" className="border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">
            {erroSalvar}
          </p>
        )}
        {tipoEfetivo === "pf" ? (
          <>
            <section className="flex flex-col gap-5">
              <div className="text-[9px] font-mono uppercase tracking-[.2em] text-white/25">Dados pessoais</div>
              <div className="grid sm:grid-cols-2 gap-x-5 gap-y-5">
                <div>
                  <label className={glassLabel}>Nome</label>
                  <input type="text" value={nome} onChange={e => { setNome(e.target.value); setErroSalvar(""); }} className={glassInput} />
                </div>
                <div>
                  <label className={glassLabel}>Sobrenome</label>
                  <input type="text" value={sobrenome} onChange={e => { setSobrenome(e.target.value); setErroSalvar(""); }} className={glassInput} />
                </div>
                <div>
                  <label className={glassLabel}>CPF</label>
                  <input type="text" value={cpfFormatado} placeholder="000.000.000-00" readOnly className={readOnly} />
                  <div className="text-[9px] font-mono text-white/20 mt-1">Não editável</div>
                </div>
                <div>
                  <label className={glassLabel}>Data de nascimento</label>
                  <input type="date" value={dataNascimento ?? ""} onChange={e => setDataNascimento(e.target.value)} className={glassInput + " font-mono bw-date-dark"} />
                </div>
                <div className="col-span-2">
                  <label className={glassLabel}>E-mail</label>
                  <input type="email" value={email} onChange={e => { setEmail(e.target.value); setErroSalvar(""); }} className={glassInput} />
                </div>
                <div className="col-span-2">
                  <label className={glassLabel}>Celular / WhatsApp</label>
                  <input type="tel" inputMode="tel" maxLength={15} placeholder="(11) 99999-9999" value={telefone} onChange={e => { setTelefone(maskTelefone(e.target.value)); setErroSalvar(""); }} className={glassInput + " font-mono"} />
                </div>
              </div>
            </section>
            <section className="flex flex-col gap-4">
              <div className="text-[9px] font-mono uppercase tracking-[.2em] text-white/25">Origem do contato</div>
              <div>
                <label className={glassLabel}>Como nos conheceu?</label>
                <select value={origemContato} onChange={e => { setOrigemContato(e.target.value); if (e.target.value !== "instagram") setInstagramUsername(""); }}
                  className={glassInput + " cursor-pointer appearance-none bg-transparent"} style={{ backgroundImage: "none" }}>
                  {COMO_CONHECEU_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: "#16130f", color: "#fff" }}>{o.label}</option>)}
                </select>
              </div>
              {origemContato === "instagram" && (
                <div>
                  <label className={glassLabel}>Perfil no Instagram</label>
                  <div className="relative">
                    <span className="absolute left-0 bottom-2.5 text-white/30 text-sm font-mono select-none">@</span>
                    <input type="text" value={instagramUsername} onChange={e => setInstagramUsername(e.target.value.replace(/^@/, "").replace(/\s/g, ""))} className={glassInput + " pl-4"} />
                  </div>
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <section className="flex flex-col gap-5">
              <div className="text-[9px] font-mono uppercase tracking-[.2em] text-white/25">Dados da empresa</div>
              <div>
                <label className={glassLabel}>CNPJ</label>
                <input type="text" value={cnpj} placeholder="00.000.000/0001-00" readOnly className={readOnly} />
                <div className="text-[9px] font-mono text-white/20 mt-1">Não editável</div>
              </div>
              <div>
                <label className={glassLabel}>Razão social</label>
                <input type="text" value={razaoSocial} onChange={e => { setRazaoSocial(e.target.value); setErroSalvar(""); }} className={glassInput} />
                <div className="text-[9px] font-mono text-white/20 mt-1">Validado na Receita Federal</div>
              </div>
              <div>
                <label className={glassLabel}>Nome fantasia</label>
                <input type="text" value={nomeFantasia} onChange={e => setNomeFantasia(e.target.value)} className={glassInput} />
              </div>
              <div>
                <label className={glassLabel}>E-mail corporativo</label>
                <input type="email" value={email} onChange={e => { setEmail(e.target.value); setErroSalvar(""); }} className={glassInput} />
              </div>
              <div>
                <label className={glassLabel}>Telefone comercial</label>
                <input type="tel" inputMode="tel" maxLength={15} placeholder="(11) 3000-0000" value={telefone} onChange={e => { setTelefone(maskTelefone(e.target.value)); setErroSalvar(""); }} className={glassInput + " font-mono"} />
              </div>
            </section>
            <section className="flex flex-col gap-5">
              <div className="text-[9px] font-mono uppercase tracking-[.2em] text-white/25">Responsável legal</div>
              <div>
                <label className={glassLabel}>Nome completo</label>
                <input type="text" value={responsavelNome} onChange={e => { setResponsavelNome(e.target.value); setErroSalvar(""); }} className={glassInput} />
              </div>
              <div>
                <label className={glassLabel}>CPF do responsável</label>
                <input type="text" value={cpfFormatado} placeholder="000.000.000-00" readOnly className={readOnly} />
                <div className="text-[9px] font-mono text-white/20 mt-1">Não editável</div>
              </div>
            </section>
            <section className="flex flex-col gap-4">
              <div className="text-[9px] font-mono uppercase tracking-[.2em] text-white/25">Origem do contato</div>
              <div>
                <label className={glassLabel}>Como nos conheceu?</label>
                <select value={origemContato} onChange={e => { setOrigemContato(e.target.value); if (e.target.value !== "instagram") setInstagramUsername(""); }}
                  className={glassInput + " cursor-pointer appearance-none bg-transparent"} style={{ backgroundImage: "none" }}>
                  {COMO_CONHECEU_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: "#16130f", color: "#fff" }}>{o.label}</option>)}
                </select>
              </div>
              {origemContato === "instagram" && (
                <div>
                  <label className={glassLabel}>Perfil no Instagram</label>
                  <div className="relative">
                    <span className="absolute left-0 bottom-2.5 text-white/30 text-sm font-mono select-none">@</span>
                    <input type="text" value={instagramUsername} onChange={e => setInstagramUsername(e.target.value.replace(/^@/, "").replace(/\s/g, ""))} className={glassInput + " pl-4"} />
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        <section className="flex flex-col gap-4">
          <div className="text-[9px] font-mono uppercase tracking-[.2em] text-white/25">Segurança</div>
          <div>
            <label className={glassLabel}>Senha atual</label>
            <PasswordInput placeholder="••••••••" value={senhaAtual} onChange={e => { setSenhaAtual(e.target.value); setErroSalvar(""); }} className={glassInput} />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className={glassLabel}>Nova senha</label>
              <PasswordInput maxLength={72} placeholder="Mínimo 8 caracteres" value={novaSenha} onChange={e => { setNovaSenha(e.target.value); setErroSalvar(""); }} className={glassInput} />
              <div className="mt-2.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                {avaliarRegrasSenha(novaSenha).map(({ label, ok }) => (
                  <div key={label} className={`flex items-center gap-1.5 text-[9px] font-mono ${ok ? "text-white/70" : "text-white/25"}`}>
                    <span className={ok ? "text-bw-dourado" : ""}>{ok ? "✓" : "–"}</span>{label}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label className={glassLabel}>Confirmar nova senha</label>
              <PasswordInput maxLength={72} placeholder="Repita" value={confirmarNovaSenha} onChange={e => { setConfirmarNovaSenha(e.target.value); setErroSalvar(""); }} className={glassInput} />
            </div>
          </div>
        </section>

        <div className="pb-4">
          <button onClick={() => void salvar()}
            className="w-full py-3 border border-bw-dourado/60 bg-bw-dourado/10 text-bw-dourado text-[11px] font-mono uppercase tracking-[.18em] hover:bg-bw-dourado/20 transition-colors flex items-center justify-center gap-2">
            {vm.saving || vm.loading ? 'Salvando...' : saved ? <><Icon.Check /> Salvo</> : 'Salvar alterações'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PortalCliente({ tipo, onNav }: { tipo: ClienteTipo; onNav: (s: Screen) => void }) {
  const [tab, setTab] = useState<PortalTab>("mensagens");

  return (
    <div className="relative h-full flex flex-col overflow-hidden bg-bw-preto">
      <img src={bwLoginBg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" style={{ filter: "blur(3px)" }} />
      <div className="absolute inset-0 bg-bw-preto/75" />

      {/* Top bar */}
      <header className="relative z-10 flex h-[74px] flex-shrink-0 items-center justify-between gap-1 px-3 sm:gap-3 sm:px-8 lg:px-12" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-4">
          <img src={bwLogo} alt="BW Arquitetura" style={{ height: "40px", width: "auto", mixBlendMode: "screen" }} />
          <span className="hidden sm:block font-mono text-[10px] uppercase tracking-[.22em] text-bw-areia/60">Portal do Cliente</span>
        </div>

        {/* Nav tabs */}
        <nav className="flex items-center h-full">
          {([["mensagens","Mensagens"],["agendamentos","Calendário"],["conta","Minha Conta"]] as [PortalTab,string][]).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex h-full items-center px-2.5 font-mono text-[9px] uppercase tracking-[.1em] transition-colors sm:px-8 sm:text-[10px] sm:tracking-[.18em] ${tab === t ? "text-bw-dourado border-b-2 border-bw-dourado" : "text-white/40 hover:text-white/80"}`}>
              {label}
            </button>
          ))}
        </nav>

        {/* Sair */}
        <button onClick={() => onNav("institucional")} className="text-[10px] font-mono text-white/40 hover:text-bw-dourado transition-colors uppercase tracking-[.18em] flex items-center gap-2">
          Sair <span className="text-sm leading-none hidden sm:block">›</span>
        </button>
      </header>

      {/* Main content */}
      <div className="relative z-10 flex flex-1 items-stretch justify-center overflow-hidden px-3 py-4 sm:px-4 sm:py-8 lg:px-12 lg:py-12">
        <div className="w-full max-w-4xl xl:max-w-5xl">
          {tab === "mensagens" ? <ClienteChatView /> : tab === "agendamentos" ? <ClienteAgendamentosView /> : <ClienteConta tipo={tipo} />}
        </div>
      </div>
    </div>
  );
}

// ─── PLATFORM SHELL ───────────────────────────────────────────────────────────
const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
  { id: "funil", label: "Funil de Clientes", icon: <Icon.Users /> },
  { id: "financeiro", label: "Financeiro", icon: <Icon.Dollar /> },
  { id: "calendario", label: "Calendário", icon: <Icon.Cal /> },
  { id: "chatbot", label: "Chatbot IA", icon: <Icon.Bot /> },
  { id: "simulacao", label: "Simulação de Ambiente", icon: <Icon.Layers /> },
  { id: "tabela-precos", label: "Tabela de Preços", icon: <Icon.Tag /> },
  { id: "rastreabilidade", label: "Rastreabilidade", icon: <Icon.Trend /> },
  { id: "contratos", label: "Contratos", icon: <Icon.Layers /> },
  { id: "descarte", label: "Mapa de Descarte", icon: <Icon.Map /> },
  { id: "usuarios-admin", label: "Administradores", icon: <Icon.Users /> },
  { id: "configuracoes", label: "Configurações da Conta", icon: <Icon.Settings /> },
];

function PlatformShell({ screen, onNav }: { screen: Screen; onNav: (s: Screen) => void }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rascunhoRastreabilidade, setRascunhoRastreabilidade] = useState<RascunhoRastreabilidade | null>(null);

  const renderScreen = () => {
    switch (screen) {
      case "funil": return <FunilView />;
      case "financeiro": return <FinanceiroView />;
      case "calendario": return <Calendario />;
      case "chatbot": return <AdminChatView />;
      case "simulacao": return <Simulacao onRegistrarRastreabilidade={(dados) => { setRascunhoRastreabilidade(dados); onNav("rastreabilidade"); }} />;
      case "tabela-precos": return <TabelaPrecos />;
      case "rastreabilidade": return <Rastreabilidade rascunho={rascunhoRastreabilidade} onConsumirRascunho={() => setRascunhoRastreabilidade(null)} />;
      case "contratos": return <AssinaturasView />;
      case "descarte": return <MapaDescarte />;
      case "usuarios-admin": return <UsuariosAdmin />;
      case "configuracoes": return <ConfiguracoesConta />;
      default: return <FunilView />;
    }
  };

  return (
    <div className="h-full flex bw-admin-ground">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/20 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* SIDEBAR */}
      <aside className={`fixed md:static z-40 m-0 h-full w-[17rem] bg-bw-preto/95 flex flex-col border-r border-white/5 shadow-[16px_0_50px_rgba(22,19,15,.16)] backdrop-blur-xl transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="flex h-[88px] items-center justify-between px-5" style={{ borderBottom: "1px solid #2C2218" }}>
          <img src={bwLogo} alt="BW Arquitetura e Marcenaria" className="h-14 w-auto object-contain" />
          <button className="md:hidden text-bw-ph" onClick={() => setSidebarOpen(false)}><Icon.X /></button>
        </div>
        <div className="px-5 pt-6 pb-2 font-mono text-[9px] uppercase tracking-[.22em] text-bw-dourado/80">Estúdio BW</div>
        <nav aria-label="Navegação da equipe" className="flex-1 overflow-y-auto py-2 px-3 flex flex-col gap-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { onNav(item.id); setSidebarOpen(false); }}
              className={`flex items-center gap-3 px-3.5 py-3 rounded-md text-[12px] font-medium w-full text-left transition-all duration-200 ${screen === item.id ? "bg-bw-dourado text-white shadow-[0_8px_18px_rgba(176,141,87,.18)]" : "text-bw-ph hover:bg-white/8 hover:text-bw-areia"}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="m-3 rounded-md border border-white/10 bg-white/[.035] p-3.5">
          <div className="flex items-center gap-3">
            <div className="grid h-8 w-8 place-items-center rounded-full border border-bw-dourado/40 bg-bw-dourado/10 font-mono text-[9px] text-bw-dourado">BW</div>
            <div className="min-w-0"><div className="truncate text-xs font-medium text-bw-areia">Equipe BW</div><div className="mt-0.5 text-[9px] font-mono uppercase tracking-wider text-bw-ph">Administrador</div></div>
          </div>
          <button onClick={() => onNav("institucional")} className="mt-3 text-[10px] font-mono uppercase tracking-[.14em] text-bw-ph transition-colors hover:text-bw-dourado">Sair da plataforma ↗</button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-[72px] border-b border-bw-border-sub flex items-center justify-between px-5 sm:px-7 gap-3 flex-shrink-0 bg-bw-white/70 backdrop-blur-xl">
          <button className="md:hidden text-bw-madeira" onClick={() => setSidebarOpen(true)}><Icon.Menu /></button>
          <div className="flex items-center gap-3"><span className="hidden h-2 w-2 rounded-full bg-bw-dourado shadow-[0_0_0_4px_rgba(176,141,87,.12)] sm:block" /><span className="text-[10px] font-mono uppercase tracking-[.18em] text-bw-muted">{navItems.find(n => n.id === screen)?.label}</span></div>
          <div className="hidden items-center gap-2 text-[10px] font-mono text-bw-muted sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-bw-dourado" /> Operação em dia</div>
        </header>
        <main className={`flex-1 min-h-0 px-3 sm:px-6 lg:px-8 ${screen === "funil" || screen === "calendario" || screen === "simulacao" ? "overflow-y-auto py-4 sm:overflow-hidden sm:py-4" : "overflow-y-auto py-5 sm:py-8"}`}>
          {renderScreen()}
        </main>
      </div>
    </div>
  );
}

// ─── SCREEN: Calendário ───────────────────────────────────────────────────────
function useOpcoesFunil(): CardFunil[] {
  const [cards, setCards] = useState<CardFunil[]>([]);
  useEffect(() => {
    let ativo = true;
    void obterFunil().then(quadro => {
      if (ativo) setCards(quadro.colunas.flatMap(coluna => coluna.cards));
    }).catch(() => { /* Outras telas continuam utilizáveis sem as opções do funil. */ });
    return () => { ativo = false; };
  }, []);
  return cards;
}

type CalEvento = { id: number; date: string; title: string; time: string; tipo: string; leadId: number | ""; };
type CalForm = { id: number | null; date: string; title: string; time: string; tipo: string; leadId: number | ""; };

function Calendario() {
  const cards = useOpcoesFunil();
  return <CalendarioView leads={cards.map(card => ({ id: card.clienteId, nome: card.nome, score: card.score ?? undefined }))} />;
}
function CalendarioLegacy() {
  const pad = (n: number) => String(n).padStart(2, "0");
  const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const now = new Date();
  const hojeISO = toISO(now.getFullYear(), now.getMonth(), now.getDate());
  const meses = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  const tipos: Record<string, string> = { reuniao: "Reunião / Apresentação", visita: "Visita Técnica", entrega: "Montagem / Entrega", outro: "Outro" };

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const seed = (offset: number, title: string, time: string, tipo: string): Omit<CalEvento, "id"> => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return { date: toISO(d.getFullYear(), d.getMonth(), d.getDate()), title, time, tipo, leadId: "" };
  };
  const [events, setEvents] = useState<CalEvento[]>([
    seed(0, "Oliveira — Montagem", "09:00", "entrega"),
    seed(3, "Silva — Entrega", "14:00", "entrega"),
    seed(5, "Visita Costa", "10:30", "visita"),
    seed(7, "Carvalho — Instalação", "08:00", "entrega"),
    seed(10, "Reunião fornecedor", "15:00", "reuniao"),
    seed(12, "Entrega Lima", "11:00", "entrega"),
  ].map((e, i) => ({ id: i + 1, ...e })));
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<CalForm | null>(null);
  const [nextId, setNextId] = useState(100);

  const selected = events.find(e => e.id === selectedId) || null;
  const inputCls = "bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors";

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const trailing = (7 - ((firstWeekday + daysInMonth) % 7)) % 7;
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const changeMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };
  const goToday = () => { setViewYear(now.getFullYear()); setViewMonth(now.getMonth()); };
  const fmtLong = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${meses[m - 1].toLowerCase()} de ${y}`; };

  const openNew = (date: string) => { setSelectedId(null); setForm({ id: null, date, title: "", time: "", tipo: "", leadId: "" }); };
  const openEdit = (ev: CalEvento) => { setSelectedId(null); setForm({ ...ev }); };
  const excluir = (id: number) => {
    if (!window.confirm("Excluir este evento?")) return;
    setEvents(prev => prev.filter(e => e.id !== id));
    setSelectedId(null);
  };
  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (form.id === null) {
      setEvents(prev => [...prev, { id: nextId, date: form.date, title: form.title, time: form.time, tipo: form.tipo, leadId: form.leadId }]);
      setNextId(n => n + 1);
    } else {
      setEvents(prev => prev.map(ev => ev.id === form.id ? { ...ev, date: form.date, title: form.title, time: form.time, tipo: form.tipo, leadId: form.leadId } : ev));
    }
    // Navega para o mês do evento salvo
    const [y, m] = form.date.split("-").map(Number);
    setViewYear(y); setViewMonth(m - 1);
    setForm(null);
  };

  const svgProps = { viewBox: "0 0 24 24", className: "w-4 h-4", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h1 className="text-2xl font-semibold text-bw-preto font-display">Calendário de Entregas</h1><p className="text-[10px] font-mono text-bw-muted">Compartilhado com a equipe — clique em um dia para agendar ou em um evento para editar/excluir</p></div>
        <button onClick={() => openNew(hojeISO)} className="px-3 py-1.5 bg-bw-dourado text-white rounded-md text-xs hover:bg-bw-madeira transition-colors">+ Agendar</button>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={goToday} className="px-3 py-1.5 border border-bw-border text-bw-madeira rounded-md text-xs hover:bg-bw-hover transition-colors">Hoje</button>
        <button onClick={() => changeMonth(-1)} aria-label="Mês anterior" className="p-1.5 rounded-md border border-bw-border text-bw-madeira hover:bg-bw-hover transition-colors">
          <svg {...svgProps}><path d="M15 6l-6 6 6 6"/></svg>
        </button>
        <button onClick={() => changeMonth(1)} aria-label="Próximo mês" className="p-1.5 rounded-md border border-bw-border text-bw-madeira hover:bg-bw-hover transition-colors">
          <svg {...svgProps}><path d="M9 6l6 6-6 6"/></svg>
        </button>
        <select value={viewMonth} onChange={e => setViewMonth(Number(e.target.value))} aria-label="Mês" className="bg-transparent border-b border-bw-border-sub text-bw-preto text-sm font-semibold py-1 outline-none focus:border-bw-dourado">
          {meses.map((m, i) => <option key={m} value={i}>{m}</option>)}
        </select>
        <input type="number" value={viewYear} onChange={e => setViewYear(Number(e.target.value) || now.getFullYear())} aria-label="Ano" className="w-20 bg-transparent border-b border-bw-border-sub text-bw-preto text-sm font-semibold py-1 outline-none focus:border-bw-dourado" />
      </div>

      <div className="overflow-x-auto rounded-lg border border-bw-border bg-bw-white">
        <div className="min-w-[42rem]">
        <div className="grid grid-cols-7 border-b border-bw-border bg-bw-areia">
          {["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(d=><div key={d} className="py-2 text-center text-[10px] font-mono text-bw-muted uppercase">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {[...Array(firstWeekday)].map((_,i)=><div key={`e${i}`} className="h-24 border-r border-b border-bw-border-sub" />)}
          {days.map(d=>{
            const iso = toISO(viewYear, viewMonth, d);
            const isHoje = iso === hojeISO;
            return (
            <div key={d} onClick={() => openNew(iso)} className={`h-24 p-1.5 border-r border-b border-bw-border-sub overflow-hidden cursor-pointer hover:bg-bw-hover transition-colors ${isHoje?"bg-bw-areia":""}`}>
              <div className={`text-[10px] font-mono mb-1 ${isHoje?"font-bold text-bw-preto":"text-bw-muted"}`}>{d}{isHoje && " · Hoje"}</div>
              {events.filter(ev => ev.date === iso).sort((a,b)=>a.time.localeCompare(b.time)).map(ev => (
                <button key={ev.id} onClick={(e) => { e.stopPropagation(); setSelectedId(ev.id); }} className="block w-full text-left text-[9px] rounded px-1 py-0.5 truncate font-mono mb-0.5 border border-bw-border border-l-2 border-l-bw-dourado bg-bw-areia text-bw-madeira hover:bg-bw-dourado hover:text-white transition-colors">
                  {ev.time} {ev.title}
                </button>
              ))}
            </div>
            );
          })}
          {[...Array(trailing)].map((_,i)=><div key={`f${i}`} className="h-24 border-r border-b border-bw-border-sub" />)}
        </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/40 p-4" onClick={() => setSelectedId(null)}>
          <div className="w-full max-w-sm rounded-lg border border-bw-border bg-bw-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-bw-border bg-bw-areia px-4 py-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-bw-madeira">Detalhes do evento</span>
              <div className="flex items-center gap-1 text-bw-muted">
                <button onClick={() => openEdit(selected)} title="Editar" aria-label="Editar evento" className="p-1.5 rounded hover:bg-bw-hover hover:text-bw-madeira transition-colors">
                  <svg {...svgProps}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
                </button>
                <button onClick={() => excluir(selected.id)} title="Excluir" aria-label="Excluir evento" className="p-1.5 rounded hover:bg-bw-hover hover:text-red-600 transition-colors">
                  <svg {...svgProps}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>
                </button>
                <button onClick={() => setSelectedId(null)} title="Fechar" aria-label="Fechar" className="p-1.5 rounded hover:bg-bw-hover transition-colors">
                  <svg {...svgProps}><path d="M6 6l12 12M18 6L6 18"/></svg>
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="text-lg font-semibold text-bw-preto font-display">{selected.title}</div>
              <div className="text-xs text-bw-madeira font-mono">{fmtLong(selected.date)} · {selected.time}</div>
              <div className="text-xs text-bw-preto">{tipos[selected.tipo] || "—"}</div>
              <div className="text-xs text-bw-muted">Lead: {"Evento vinculado"}</div>
            </div>
          </div>
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/60 backdrop-blur-sm p-4">
          <div className="relative max-h-[calc(100svh-2rem)] w-full max-w-md overflow-y-auto border border-bw-dourado/20 bg-bw-preto/90 p-5 shadow-2xl backdrop-blur-md sm:p-8">
            <button onClick={() => setForm(null)} className="absolute top-4 right-5 text-bw-areia hover:text-white transition-colors">
              <span className="font-mono text-[10px] uppercase tracking-wider">Fechar</span>
            </button>

            <div className="mb-8">
              <h2 className="font-display text-2xl text-bw-white">{form.id === null ? "Novo Agendamento" : "Editar Evento"}</h2>
              <p className="font-mono text-[10px] text-bw-dourado uppercase tracking-widest mt-1">{form.id === null ? "Marcar evento ou visita" : "Alterar dados do evento"}</p>
            </div>

            <form className="flex flex-col gap-5" onSubmit={salvar}>
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Título do Evento</label>
                <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={inputCls} required placeholder="Ex: Visita técnica" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia flex justify-between items-end">
                  <span>Vincular a um Lead (Opcional)</span>
                  <span className="text-bw-dourado/60 text-[8px]">Funil de vendas</span>
                </label>
                <select value={form.leadId} onChange={e => setForm({ ...form, leadId: e.target.value ? Number(e.target.value) : "" })} className={`${inputCls} appearance-none rounded-none`}>
                  <option value="" className="bg-bw-preto text-bw-white">Nenhum (Evento interno)</option>
                  {([] as { id: number; nome: string; etapa: string; score: number }[]).map(lead => (
                    <option key={lead.id} value={lead.id} className="bg-bw-preto text-bw-white">
                      {lead.nome} — {lead.etapa} ({lead.score} pts)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Data</label>
                  <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={`${inputCls} [color-scheme:dark]`} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Horário</label>
                  <input type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} className={`${inputCls} [color-scheme:dark]`} required />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Tipo de Evento</label>
                <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className={`${inputCls} appearance-none rounded-none`} required>
                  <option value="" disabled hidden className="bg-bw-preto text-bw-white">Selecione...</option>
                  {Object.entries(tipos).map(([k, v]) => <option key={k} value={k} className="bg-bw-preto text-bw-white">{v}</option>)}
                </select>
              </div>

              <div className="mt-4 flex gap-3">
                {form.id !== null && (
                  <button type="button" onClick={() => { const id = form.id as number; setForm(null); excluir(id); }} className="px-4 border border-red-500/60 text-red-400 py-3 text-xs uppercase tracking-wider hover:bg-red-500/10 transition-colors">
                    Excluir
                  </button>
                )}
                <button type="submit" className="flex-1 bg-bw-dourado text-bw-preto font-semibold py-3 text-xs uppercase tracking-wider hover:bg-bw-areia transition-colors">
                  {form.id === null ? "Agendar Evento" : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SCREEN: Simulação ────────────────────────────────────────────────────────
function Simulacao({ onRegistrarRastreabilidade }: { onRegistrarRastreabilidade?: (dados: RascunhoRastreabilidade) => void }) {
  const cards = useOpcoesFunil();
  return <SimulacaoView leads={cards.map(card => ({ id: card.clienteId, nome: card.nome, score: card.score ?? undefined }))} onRegistrarRastreabilidade={onRegistrarRastreabilidade} />;
}
function SimulacaoLegacy() {
  const [room, setRoom] = useState("Residencial");
  const [style, setStyle] = useState("Contemporâneo");
  const [furniture, setFurniture] = useState("");
  const [photoUploaded, setPhotoUploaded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  const handleGenerate = () => {
    if (!photoUploaded) {
      alert("Por favor, envie uma foto do ambiente primeiro.");
      return;
    }
    setIsGenerating(true);
    setGeneratedImage(null);
    
    // Simulate API delay
    setTimeout(() => {
      setIsGenerating(false);
      // Faking an AI generated interior (Unsplash placeholder matching typical interior output)
      setGeneratedImage("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop");
    }, 2500);
  };

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
      <div>
        <h1 className="text-2xl font-semibold text-bw-preto font-display">Simulação de Ambiente (IA)</h1>
        <p className="text-[10px] font-mono text-bw-muted">Redesenhe espaços instantaneamente para encantar o cliente</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Painel de Configuração Simples */}
        <div className="bg-bw-white border border-bw-border rounded-lg p-5 flex flex-col gap-5">
          <div>
            <div className="text-[10px] font-mono text-bw-muted uppercase tracking-wider mb-2">1. Foto do Cliente</div>
            {!photoUploaded ? (
              <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-bw-dourado/30 rounded cursor-pointer hover:border-bw-dourado/60 hover:bg-bw-hover transition-colors bg-bw-white">
                <span className="mb-2 text-bw-madeira opacity-50"><Icon.Layers /></span>
                <span className="text-[10px] uppercase font-semibold tracking-wider text-bw-preto">Fazer Upload</span>
                <input type="file" className="hidden" accept="image/*" onChange={() => setPhotoUploaded(true)} />
              </label>
            ) : (
              <div className="relative h-28 rounded overflow-hidden border border-bw-border group">
                <img src="https://images.unsplash.com/photo-1584622650111-993a426fbf0a?q=80&w=2070&auto=format&fit=crop" alt="Upload" className="w-full h-full object-cover grayscale opacity-80" />
                <div className="absolute inset-0 bg-bw-preto/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setPhotoUploaded(false)} className="text-[9px] uppercase font-mono text-bw-white border border-bw-white/50 px-2 py-1 rounded">Trocar foto</button>
                </div>
              </div>
            )}
          </div>

          {[{label:"2. Tipo de Ambiente",opts:["Residencial","Empresarial","Varejo","Consultório"],val:room,set:setRoom},{label:"3. Estilo Desejado",opts:["Contemporâneo","Minimalista","Clássico","Industrial"],val:style,set:setStyle}].map(g=>(
            <div key={g.label}>
              <div className="text-[10px] font-mono text-bw-muted uppercase tracking-wider mb-2">{g.label}</div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {g.opts.map(o=><button key={o} onClick={()=>g.set(o)} className={`px-2 py-1.5 rounded text-[10px] text-center transition-colors border ${g.val===o?"bg-bw-dourado text-white border-bw-dourado":"border-bw-border text-bw-madeira hover:bg-bw-hover"}`}>{o}</button>)}
              </div>
            </div>
          ))}

          <div>
            <div className="text-[10px] font-mono text-bw-muted uppercase tracking-wider mb-2">4. Móvel Principal (Foco)</div>
            <input 
              type="text" 
              value={furniture} 
              onChange={e => setFurniture(e.target.value)} 
              placeholder="Ex: Mesa de reunião, Armário..." 
              className="w-full bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-preto text-sm py-1.5 outline-none transition-colors"
            />
          </div>

          <button 
            onClick={handleGenerate}
            disabled={isGenerating || !photoUploaded}
            className={`w-full py-3 text-xs uppercase tracking-wider font-semibold rounded-md transition-colors ${!photoUploaded ? "bg-bw-areia text-bw-muted cursor-not-allowed" : isGenerating ? "bg-bw-preto text-bw-areia animate-pulse" : "bg-bw-preto text-bw-dourado hover:bg-bw-dourado hover:text-bw-preto"}`}
          >
            {isGenerating ? "Processando..." : "Gerar Simulação"}
          </button>
        </div>

        {/* Visualização do Resultado */}
        <div className="md:col-span-2 flex flex-col gap-4">
          <div className="border border-bw-border rounded-lg aspect-video bg-[#faf9f8] flex items-center justify-center relative overflow-hidden">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-bw-dourado border-t-transparent rounded-full animate-spin"></div>
                <div className="text-[10px] font-mono text-bw-muted uppercase tracking-wider">A IA está desenhando seu ambiente...</div>
              </div>
            ) : generatedImage ? (
              <>
                <img src={generatedImage} alt="Gerado por IA" className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className="bg-bw-preto/80 backdrop-blur text-bw-white px-2 py-1 rounded text-[9px] font-mono uppercase tracking-wider">{room}</span>
                  <span className="bg-bw-dourado/90 backdrop-blur text-bw-preto px-2 py-1 rounded text-[9px] font-mono font-bold uppercase tracking-wider">{style}</span>
                </div>
              </>
            ) : (
              <div className="text-center text-bw-muted p-8">
                <span className="mb-3 block opacity-20"><Icon.Layers /></span>
                <div className="text-sm font-semibold text-bw-preto">Nenhuma simulação gerada</div>
                <div className="text-[10px] mt-1 max-w-[200px] mx-auto">Faça o upload da foto original, escolha o estilo e clique em gerar para ver o resultado.</div>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button disabled={!generatedImage} className={`flex-1 py-2 border border-bw-dourado/40 text-bw-madeira rounded-md text-xs font-semibold hover:border-bw-dourado transition-colors ${!generatedImage && "opacity-50 cursor-not-allowed"}`}>
              Baixar Imagem
            </button>
            <button disabled={!generatedImage} className={`flex-1 py-2 bg-bw-dourado text-bw-preto rounded-md text-xs font-semibold hover:bg-bw-areia transition-colors ${!generatedImage && "opacity-50 cursor-not-allowed"}`}>
              Salvar no Projeto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN: Tabela de Preços ─────────────────────────────────────────────────
function TabelaPrecos() {
  const { data, loading, deleting, error, remove, refresh, fetchPage } = useReferenciasViewModel({ page: 0, size: 10, sort: "id,desc" });
  const [formError, setFormError] = useState("");
  const [exportError, setExportError] = useState("");
  const [saving, setSaving] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isNewItemModalOpen, setIsNewItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<{id:number, desc:string, unit:string, material:string, price:number, cat:string} | null>(null);
  const [editingPrice, setEditingPrice] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Referencia | null>(null);
  const priceFormatter = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formatPrice = (value: number) => priceFormatter.format(value);
  const normalizePriceInput = (value: string) => {
    const sanitized = value.replace(/[^\d,]/g, "");
    const [integer = "", decimal = ""] = sanitized.split(",", 2);
    const integerPart = integer.replace(/^0+(?=\d)/, "").slice(0, 10);
    return sanitized.includes(",") ? `${integerPart || "0"},${decimal.slice(0, 2)}` : integerPart;
  };
  const parsePrice = (value: string) => {
    if (!value || value === ",") return null;
    const price = Number(value.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(price) && price >= 0 ? price : null;
  };
  const editablePrice = (value: string) => {
    const price = parsePrice(value);
    return price === null ? "" : String(price).replace(".", ",");
  };
  const secoes = Object.entries((data?.content ?? []).reduce<Record<string, Referencia[]>>((acc, item) => {
    const categoria = item.categoria || "OUTROS";
    (acc[categoria] ??= []).push(item);
    return acc;
  }, {}));

  const formatCategoria = (categoria: string) => categoria
    .toLocaleLowerCase("pt-BR")
    .replace(/_/g, " ")
    .replace(/(^|\s)\S/g, (letra: string) => letra.toLocaleUpperCase("pt-BR"));

  const excluirItem = async () => {
    if (!deleteTarget) return;
    const deleted = await remove(deleteTarget.id);
    if (deleted) {
      setDeleteTarget(null);
      if (data?.content.length === 1 && (data.number ?? 0) > 0) void fetchPage({ page: data.number - 1 });
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full relative">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h1 className="text-2xl font-semibold text-bw-preto font-display">Tabela de Preços de Referência</h1><p className="text-[10px] font-mono text-bw-muted">Padronização para orçamentos</p></div>
        <div className="flex gap-2">
          <button onClick={() => { setExportError(""); setIsExportModalOpen(true); }} className="px-3 py-1.5 border border-bw-border text-bw-madeira rounded-md text-xs hover:bg-bw-hover transition-colors">Exportar PDF</button>
          <button onClick={() => { setFormError(""); setNewPrice(""); setIsNewItemModalOpen(true); }} className="px-3 py-1.5 bg-bw-dourado text-white rounded-md text-xs hover:bg-bw-madeira transition-colors">+ Novo item</button>
        </div>
      </div>
      {error && !deleteTarget && <FeedbackMessage message={error.message} />}
      {loading && <div className="rounded-lg border border-bw-border bg-bw-white p-8 text-center text-sm text-bw-muted">Carregando referências...</div>}
      {!loading && !error && secoes.length === 0 && <div className="rounded-lg border border-bw-border bg-bw-white p-8 text-center text-sm text-bw-muted">Nenhuma referência encontrada.</div>}
      {!loading && !error && secoes.map(([categoria, items])=>(
        <div key={categoria} className="overflow-x-auto rounded-lg border border-bw-border bg-bw-white">
          <div className="px-4 py-3 border-b border-bw-border bg-bw-areia"><span className="text-xs font-semibold text-bw-madeira">{formatCategoria(categoria)}</span></div>
          <table className="w-full min-w-[42rem] text-xs">
            <thead className="border-b border-bw-border-sub">
              <tr>{["Descrição","Unidade","Material base","Preço referência","",""].map((h,hi)=><th key={hi} className="text-left px-4 py-2.5 font-mono text-bw-muted text-[10px] uppercase">{h}</th>)}</tr>
            </thead>
            <tbody>
              {items.map(item=>(
                <tr key={item.id} className="border-b border-bw-border-sub last:border-0 hover:bg-bw-hover">
                  <td className="px-4 py-3 text-bw-preto">{item.descricao}</td>
                  <td className="px-4 py-3 font-mono text-bw-muted">{item.unidade}</td>
                  <td className="px-4 py-3 text-bw-muted">{item.materialBase}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-bw-preto">R$ {formatPrice(Number(item.precoReferencia))}</td>
                  <td className="px-4 py-3"><button type="button" className="text-xs text-bw-madeira underline hover:text-bw-preto" onClick={() => { setFormError(""); setEditingPrice(formatPrice(Number(item.precoReferencia))); setEditingItem({id: item.id, desc: item.descricao, unit: item.unidade, material: item.materialBase, price: Number(item.precoReferencia), cat: item.categoria}); }}>Editar</button></td>
                  <td className="px-2 py-3 text-bw-muted">
                    <DeleteButton onClick={() => setDeleteTarget(item)} disabled={deleting} title="Excluir item" aria-label={`Excluir ${item.descricao}`} />

                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {data && data.totalPages > 1 && <nav aria-label="Páginas de referências" className="flex items-center justify-between rounded-lg border border-bw-border bg-bw-white px-4 py-3 text-sm text-bw-madeira">
        <button type="button" disabled={loading || data.number === 0} onClick={() => void fetchPage({ page: data.number - 1 })} className="underline disabled:opacity-40">Anterior</button>
        <span>Página {data.number + 1} de {data.totalPages} · {data.totalElements} itens</span>
        <button type="button" disabled={loading || data.number >= data.totalPages - 1} onClick={() => void fetchPage({ page: data.number + 1 })} className="underline disabled:opacity-40">Próxima</button>
      </nav>}

      {editingItem && (
        <div role="dialog" aria-modal="true" aria-label="Editar referência" className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/60 backdrop-blur-sm p-4">
          <div className="relative max-h-[calc(100svh-2rem)] w-full max-w-md overflow-y-auto border border-bw-dourado/20 bg-bw-preto/90 p-5 shadow-2xl backdrop-blur-md sm:p-8">
            <button 
              onClick={() => { setEditingItem(null); setEditingPrice(""); }}
              className="absolute top-4 right-5 text-bw-areia hover:text-white transition-colors"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider">Fechar</span>
            </button>

            <div className="mb-8">
              <h2 className="font-display text-2xl text-bw-white">Editar Item</h2>
              <p className="font-mono text-[10px] text-bw-dourado uppercase tracking-widest mt-1">Atualizar tabela de preços</p>
            </div>

            <form className="flex flex-col gap-5" onSubmit={async e => {
                e.preventDefault();
                if (!editingItem) return;
                const form = e.currentTarget as HTMLFormElement;
                const fd = new FormData(form);
                const precoReferencia = parsePrice(editingPrice);
                if (precoReferencia === null) {
                  setFormError("Informe um preço de referência válido.");
                  return;
                }
                const payload = {
                  categoria: (fd.get('categoria') as string) ?? editingItem.cat,
                  descricao: (fd.get('descricao') as string) ?? editingItem.desc,
                  materialBase: (fd.get('materialBase') as string) ?? editingItem.material,
                  unidade: (fd.get('unidade') as string) ?? editingItem.unit,
                  precoReferencia,
                };
                setSaving(true);
                setFormError("");
                try {
                  await updateReferencia(editingItem.id, payload);
                  void refresh();
                  setEditingItem(null);
                  setEditingPrice("");
                } catch (err:any) {
                  setFormError(err?.response?.data?.message || "Não foi possível atualizar a referência. Tente novamente.");
                } finally { setSaving(false); }
              }}>
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Categoria</label>
                <select name="categoria" defaultValue={editingItem.cat} className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors appearance-none rounded-none" required>
                  <option value="MARCENARIA_PLANEJADA" className="bg-bw-preto text-bw-white">Marcenaria Planejada</option>
                  <option value="DORMITORIO_E_CLOSSET" className="bg-bw-preto text-bw-white">Dormitório & Closet</option>
                  <option value="MAO_DE_OBRA" className="bg-bw-preto text-bw-white">Mão de Obra</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Descrição do item</label>
                <input name="descricao" type="text" defaultValue={editingItem.desc} className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors" required />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Material Base</label>
                <input name="materialBase" type="text" defaultValue={editingItem.material} className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors" required />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Unidade</label>
                  <select name="unidade" defaultValue={editingItem.unit} className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors appearance-none rounded-none" required>
                    <option value="UNIDADE" className="bg-bw-preto text-bw-white">un (Unidade)</option>
                    <option value="METRO_QUADRADO" className="bg-bw-preto text-bw-white">m² (Metro quadrado)</option>
                    <option value="METRO_LINEAR" className="bg-bw-preto text-bw-white">ml (Metro linear)</option>
                    <option value="HORA" className="bg-bw-preto text-bw-white">h (Hora)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Preço Ref. (R$)</label>
                  <input name="precoReferencia" type="text" inputMode="decimal" autoComplete="off" value={editingPrice} onFocus={() => setEditingPrice(editablePrice(editingPrice))} onChange={event => setEditingPrice(normalizePriceInput(event.target.value))} onBlur={() => { const price = parsePrice(editingPrice); if (price !== null) setEditingPrice(formatPrice(price)); }} placeholder="0,00" maxLength={16} className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors" required />
                </div>
              </div>

              {formError && <FeedbackMessage message={formError} className="!text-red-200" />}
              <div className="mt-4 flex gap-3">
                <button type="button" disabled={saving} onClick={() => { setEditingItem(null); setEditingPrice(""); }} className="flex-1 border border-bw-dourado/30 text-bw-areia font-semibold py-3 text-xs uppercase tracking-wider hover:bg-bw-dourado/10 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="flex-1 bg-bw-dourado text-bw-preto font-semibold py-3 text-xs uppercase tracking-wider hover:bg-bw-areia transition-colors disabled:opacity-50">
                  {saving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewItemModalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Nova referência" className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/60 backdrop-blur-sm p-4">
          <div className="relative max-h-[calc(100svh-2rem)] w-full max-w-md overflow-y-auto border border-bw-dourado/20 bg-bw-preto/90 p-5 shadow-2xl backdrop-blur-md sm:p-8">
            <button 
              onClick={() => { setIsNewItemModalOpen(false); setNewPrice(""); }}
              className="absolute top-4 right-5 text-bw-areia hover:text-white transition-colors"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider">Fechar</span>
            </button>

            <div className="mb-8">
              <h2 className="font-display text-2xl text-bw-white">Novo Item</h2>
              <p className="font-mono text-[10px] text-bw-dourado uppercase tracking-widest mt-1">Adicionar à tabela de preços</p>
            </div>

            <form className="flex flex-col gap-5" onSubmit={async e => {
                e.preventDefault();
                const form = e.currentTarget as HTMLFormElement;
                const fd = new FormData(form);
                const precoReferencia = parsePrice(newPrice);
                if (precoReferencia === null) {
                  setFormError("Informe um preço de referência válido.");
                  return;
                }
                const payload = {
                  categoria: fd.get('categoria') as string,
                  descricao: fd.get('descricao') as string,
                  materialBase: fd.get('materialBase') as string,
                  unidade: fd.get('unidade') as string,
                  precoReferencia,
                };
                setSaving(true);
                setFormError("");
                try {
                  await createReferencia(payload);
                  void fetchPage({ page: 0 });
                  setIsNewItemModalOpen(false);
                  setNewPrice("");
                } catch (err:any) {
                  setFormError(err?.response?.data?.message || "Não foi possível criar a referência. Tente novamente.");
                } finally { setSaving(false); }
              }}>
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Categoria</label>
                <select name="categoria" defaultValue="" className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors appearance-none rounded-none" required>
                  <option value="" disabled hidden className="bg-bw-preto text-bw-white">Selecione...</option>
                  <option value="MARCENARIA_PLANEJADA" className="bg-bw-preto text-bw-white">Marcenaria Planejada</option>
                  <option value="DORMITORIO_E_CLOSSET" className="bg-bw-preto text-bw-white">Dormitório & Closet</option>
                  <option value="MAO_DE_OBRA" className="bg-bw-preto text-bw-white">Mão de Obra</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Descrição do item</label>
                <input name="descricao" type="text" className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors" required placeholder="Ex: Módulo aéreo especial" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Material Base</label>
                <input name="materialBase" type="text" className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors" required placeholder="Ex: MDF 15mm Branco" />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Unidade</label>
                  <select name="unidade" className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors appearance-none rounded-none" required>
                    <option value="UNIDADE" className="bg-bw-preto text-bw-white">un (Unidade)</option>
                    <option value="METRO_QUADRADO" className="bg-bw-preto text-bw-white">m² (Metro quadrado)</option>
                    <option value="METRO_LINEAR" className="bg-bw-preto text-bw-white">ml (Metro linear)</option>
                    <option value="HORA" className="bg-bw-preto text-bw-white">h (Hora)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-bw-areia">Preço Ref. (R$)</label>
                  <input name="precoReferencia" type="text" inputMode="decimal" autoComplete="off" value={newPrice} onFocus={() => setNewPrice(editablePrice(newPrice))} onChange={event => setNewPrice(normalizePriceInput(event.target.value))} onBlur={() => { const price = parsePrice(newPrice); if (price !== null) setNewPrice(formatPrice(price)); }} placeholder="0,00" maxLength={16} className="bg-transparent border-b border-bw-dourado/30 focus:border-bw-dourado text-bw-white text-sm py-1.5 outline-none transition-colors" required />
                </div>
              </div>

              {formError && <FeedbackMessage message={formError} className="!text-red-200" />}
              <div className="mt-4">
                <button type="submit" disabled={saving} className="w-full bg-bw-dourado text-bw-preto font-semibold py-3 text-xs uppercase tracking-wider hover:bg-bw-areia transition-colors disabled:opacity-50">
                  {saving ? "Salvando..." : "Salvar Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isExportModalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Exportar referências" className="fixed inset-0 z-50 flex items-center justify-center bg-bw-preto/60 backdrop-blur-sm p-4">
          <div className="relative max-h-[calc(100svh-2rem)] w-full max-w-sm overflow-y-auto border border-bw-dourado/20 bg-bw-preto/90 p-5 text-center shadow-2xl backdrop-blur-md sm:p-8">
            <button 
              onClick={() => setIsExportModalOpen(false)}
              className="absolute top-4 right-5 text-bw-areia hover:text-white transition-colors"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider">Fechar</span>
            </button>

            <div className="w-16 h-16 mx-auto bg-bw-areia/10 border border-bw-dourado/30 rounded-full flex items-center justify-center mb-5 text-bw-dourado">
              <Icon.Tag />
            </div>

            <h2 className="font-display text-2xl text-bw-white mb-2">Exportar Tabela</h2>
            <p className="text-xs text-bw-muted mb-6">Selecione o formato para download do referencial de preços atualizado.</p>

            <div className="flex flex-col gap-3">
              {exportError && <FeedbackMessage message={exportError} className="!text-red-200" />}
              <button 
                onClick={async () => {
                  try {
                    await exportReferencias('pdf');
                    setIsExportModalOpen(false);
                  } catch {
                    setExportError('Não foi possível exportar o PDF. Tente novamente.');
                  }
                }}
                className="w-full bg-bw-dourado text-bw-preto font-semibold py-3 text-xs uppercase tracking-wider hover:bg-bw-areia transition-colors"
              >
                Gerar PDF
              </button>
              <button 
                onClick={async () => {
                  try {
                    await exportReferencias('excel');
                    setIsExportModalOpen(false);
                  } catch {
                    setExportError('Não foi possível exportar a planilha. Tente novamente.');
                  }
                }}
                className="w-full border border-bw-dourado/40 text-bw-areia font-semibold py-3 text-xs uppercase tracking-wider hover:bg-bw-dourado/10 transition-colors"
              >
                Exportar para Excel (.xlsx)
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          title="Excluir referência?"
          itemName={deleteTarget.descricao}
          description="Este item será removido permanentemente da tabela de preços de referência. Essa ação não poderá ser desfeita."
          loading={deleting}
          error={error?.message}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void excluirItem()}
        />
      )}
    </div>
  );
}

// ─── SCREEN: Rastreabilidade ──────────────────────────────────────────────────
function Rastreabilidade({ rascunho, onConsumirRascunho }: { rascunho?: RascunhoRastreabilidade | null; onConsumirRascunho?: () => void }) {
  const cards = useOpcoesFunil();
  return <RastreabilidadeView projetos={cards.map(card => ({ id: card.clienteId, nome: card.nome, tipo: card.tipoProjeto ?? undefined }))} rascunho={rascunho} onConsumirRascunho={onConsumirRascunho} />;
}

// ─── SCREEN: Mapa de Descarte ─────────────────────────────────────────────────
function MapaDescarte() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [places, setPlaces] = useState<any[]>([]);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const markersRef = useRef<any[]>([]);
  const infoWindowRef = useRef<any>(null);

  // Google Maps API key should be provided via Vite env: VITE_GOOGLE_MAPS_KEY
  const API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_KEY ?? "").toString();
  const [mapsAvailable, setMapsAvailable] = useState<boolean>(false);

  // fallback static ecopontos (used when Google API is not configured)
  const defaultPontos = [
    { nome: "Ecoponto Morumbi", end: "R. Princesa Isabel, 150", dist: "2,3 km", horario: "Seg–Sáb 8h–18h", aceita: ["MDF", "Aglomerado", "Aparas"] },
    { nome: "Cooperativa Madeira Verde", end: "Av. das Nações Unidas, 5.400", dist: "8,1 km", horario: "Seg–Sex 7h–17h", aceita: ["Madeira sólida", "Paletes", "Estruturas"] },
    { nome: "Aterro Industrial Classe II", end: "Rod. dos Imigrantes, km 22", dist: "24 km", horario: "Ter, Qui, Sáb", aceita: ["MDF", "Laminado", "Resíduos"] },
    { nome: "Empresa Recicla Móveis", end: "R. Funchal, 418 — Vila Olímpia", dist: "4,7 km", horario: "Seg–Sex 8h–18h", aceita: ["Móveis", "MDF", "Ferragens"] },
  ];
  const [cepInput, setCepInput] = useState<string>((loadAccountData()?.cep ?? "").toString());

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);

      if (!API_KEY) {
        // Google API not configured — fallback to static list and decorative map
        setMapsAvailable(false);
        const mapped = defaultPontos.map((p, i) => ({ id: `d-${i}`, name: p.nome, address: p.end, distanceKm: parseFloat((p.dist ?? "").toString().replace(',', '.').replace(/[^0-9\.]/g, '')) || null, opening_hours: null, types: p.aceita }));
        setPlaces(mapped);
        setLoading(false);
        return;
      }

      try {
        await loadGoogleMapsScript(API_KEY);
        setMapsAvailable(true);
      } catch (e) {
        // fallback to static data
        setMapsAvailable(false);
        const mapped = defaultPontos.map((p, i) => ({ id: `d-${i}`, name: p.nome, address: p.end, distanceKm: parseFloat((p.dist ?? "").toString().replace(',', '.').replace(/[^0-9\.]/g, '')) || null, opening_hours: null, types: p.aceita }));
        setPlaces(mapped);
        setLoading(false);
        return;
      }

      const account = loadAccountData();
      const cep = (account?.cep ?? "").trim();

      const geocoder = new (window as any).google.maps.Geocoder();

      const fallbackToBrowser = () => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              if (cancelled) return;
              const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
              setUserLocation(coords);
              initMap(coords);
              searchNearbyWithFallback(coords);
              setLoading(false);
            },
            () => {
              if (cancelled) return;
              setError("Não foi possível obter sua localização. Informe o CEP em Minha Conta.");
              setLoading(false);
            }
          );
        } else {
          setError("Seu navegador não suporta geolocalização. Informe o CEP em Minha Conta.");
          setLoading(false);
        }
      };

      if (cep) {
        geocoder.geocode({ address: `${cep}, Brasil` }, (results: any, status: string) => {
          if (cancelled) return;
          if (status === "OK" && results && results[0] && results[0].geometry && results[0].geometry.location) {
            const loc = results[0].geometry.location;
            const coords = { lat: loc.lat(), lng: loc.lng() };
            setUserLocation(coords);
            initMap(coords);
            searchNearbyWithFallback(coords);
            setLoading(false);
          } else {
            // fallback to browser geolocation
            fallbackToBrowser();
          }
        });
      } else {
        fallbackToBrowser();
      }

      return () => {
        cancelled = true;
        clearMarkers();
      };
    }

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadGoogleMapsScript(key: string) {
    const src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places`;
    return new Promise<void>((resolve, reject) => {
      // Already loaded
      if ((window as any).google && (window as any).google.maps) return resolve();
      // Check existing tag
      const existing = document.querySelector(`script[src^="https://maps.googleapis.com/maps/api/js"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("google-maps-load-error")));
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("google-maps-load-error"));
      document.head.appendChild(s);
    });
  }

  // Enhanced search that tries nearbySearch first, then falls back to textSearch
  // Official data published by Sao Paulo City Hall, bundled to avoid CORS failures
  // from the public data portal when Google Places does not index an ecoponto.
  async function fetchOfficialEcopoints(coords: { lat: number; lng: number }) {
    return ecopontosPrefeitura.map((point, index) => ({
      id: `prefeitura-${index}`,
      name: `Ecoponto ${point.nome}`,
      address: point.endereco,
      lat: point.lat,
      lng: point.lng,
      distanceKm: haversineKm(coords.lat, coords.lng, point.lat, point.lng),
      opening_hours: null,
      types: ["Ecoponto municipal", "Resíduos recicláveis"],
    })).sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
  }

  // OpenStreetMap fallback for locations outside the official São Paulo dataset.
  async function fetchOverpass(coords: { lat: number; lng: number }, radius = 30000) {
    try {
      const query = `
        [out:json][timeout:25];
        (
          node(around:${radius},${coords.lat},${coords.lng})[amenity=recycling];
          way(around:${radius},${coords.lat},${coords.lng})[amenity=recycling];
          relation(around:${radius},${coords.lat},${coords.lng})[amenity=recycling];
          node(around:${radius},${coords.lat},${coords.lng})[recycling];
          way(around:${radius},${coords.lat},${coords.lng})[recycling];
          relation(around:${radius},${coords.lat},${coords.lng})[recycling];
          node(around:${radius},${coords.lat},${coords.lng})[name~"(?i)ecoponto|ponto de coleta|coleta seletiva|coleta de recicláveis"]; 
          way(around:${radius},${coords.lat},${coords.lng})[name~"(?i)ecoponto|ponto de coleta|coleta seletiva|coleta de recicláveis"]; 
          relation(around:${radius},${coords.lat},${coords.lng})[name~"(?i)ecoponto|ponto de coleta|coleta seletiva|coleta de recicláveis"]; 
        );
        out center;`;

      const resp = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: query, headers: { "Content-Type": "text/plain" } });
      if (!resp.ok) return [];
      const data = await resp.json();
      if (!data || !Array.isArray(data.elements)) return [];

      const places = data.elements.map((el: any) => {
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        const tags = el.tags ?? {};
        const name = tags.name ?? tags.operator ?? "Ecoponto";
        const addressParts = [tags["addr:street"], tags["addr:housenumber"], tags["addr:neighbourhood"], tags["addr:city"], tags["addr:state"]].filter(Boolean);
        const address = addressParts.join(", ") || tags.address || "";
        const opening = tags.opening_hours ?? null;
        const types = Object.keys(tags).filter(k => k.startsWith("recycling") || k === "amenity" || k === "operator");
        const dist = (lat && lng) ? haversineKm(coords.lat, coords.lng, lat, lng) : null;
        return { id: `osm-${el.type}-${el.id}`, name, address, lat, lng, distanceKm: dist, opening_hours: opening ? { open_now: false } : null, types };
      }).filter((p: any) => p.lat && p.lng);

      // sort by distance
      places.sort((a: any, b: any) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
      return places;
    } catch (e) {
      return [];
    }
  }

  function searchNearbyWithFallback(coords: { lat: number; lng: number }, addressHint?: string) {
    const map = (mapRef as any).currentMap;
    if (!map) return;
    const service = new (window as any).google.maps.places.PlacesService(map);

    const keywords = ["ecoponto", "ponto de coleta", "ponto de reciclagem", "reciclagem", "coleta de recicláveis"];
    let combined: any[] = [];
    let done = 0;

    const handleResults = (items: any[]) => {
      const mapped = items.map(p => {
        // Official and OSM fallbacks already return normalized coordinates.
        if (Number.isFinite(p.lat) && Number.isFinite(p.lng)) {
          return { ...p, types: p.types || [] };
        }
        const lat = p.geometry?.location?.lat?.() ?? p.geometry?.location?.lat;
        const lng = p.geometry?.location?.lng?.() ?? p.geometry?.location?.lng;
        const dist = haversineKm(coords.lat, coords.lng, lat, lng);
        return { id: p.place_id, name: p.name, address: p.vicinity ?? p.formatted_address, lat, lng, distanceKm: dist, opening_hours: p.opening_hours, types: p.types || [] };
      }).sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

      clearMarkers();
      mapped.slice(0, 20).forEach(pl => {
        const marker = new (window as any).google.maps.Marker({ position: { lat: pl.lat, lng: pl.lng }, map, title: pl.name });
        marker.addListener("click", () => {
          if (infoWindowRef.current) {
            const content = `<div style="min-width:180px"><strong>${escapeHtml(pl.name)}</strong><div style="font-size:13px;margin-top:6px;">${escapeHtml(pl.address || "")}${pl.distanceKm ? `<div style=\\"margin-top:6px;font-size:12px;color:#666\\">${pl.distanceKm} km</div>` : ""}</div></div>`;
            infoWindowRef.current.setContent(content);
            infoWindowRef.current.open(map, marker);
          }
        });
        markersRef.current.push(marker);
      });

      try {
        const bounds = new (window as any).google.maps.LatLngBounds();
        markersRef.current.forEach(m => bounds.extend(m.getPosition()));
        bounds.extend(new (window as any).google.maps.LatLng(coords.lat, coords.lng));
        map.fitBounds(bounds);
      } catch (e) {}

      setPlaces(mapped.slice(0, 20));
      setLoading(false);
    };

    keywords.forEach(k => {
      service.nearbySearch({ location: coords, radius: 30000, keyword: k }, (results: any, status: string) => {
        if (status === (window as any).google.maps.places.PlacesServiceStatus.OK && results && results.length) {
          combined = combined.concat(results);
        }
        done++;
        if (done === keywords.length) {
          const uniq = combined.filter((v, i, a) => a.findIndex(t => t.place_id === v.place_id) === i);
          if (uniq.length > 0) {
            handleResults(uniq);
            return;
          }

          // fallback text search
          const textQueries = ["ecoponto", "ponto de coleta", "ponto de reciclagem", "reciclagem"];
          let textDone = 0;
          let textCombined: any[] = [];
          textQueries.forEach(q => {
            service.textSearch({ query: q, location: coords, radius: 30000 }, (tResults: any, tStatus: string) => {
              if (tStatus === (window as any).google.maps.places.PlacesServiceStatus.OK && tResults && tResults.length) {
                textCombined = textCombined.concat(tResults);
              }
              textDone++;
              if (textDone === textQueries.length) {
                const uniq2 = textCombined.filter((v, i, a) => a.findIndex(t => t.place_id === v.place_id) === i);
                if (uniq2.length > 0) {
                  handleResults(uniq2);
                } else {
                  // If we have an address hint (from ViaCEP), try a targeted textSearch like "ecoponto <street>"
                  if (addressHint) {
                    service.textSearch({ query: `ecoponto ${addressHint}`, location: coords, radius: 5000 }, (addrRes: any, addrStatus: string) => {
                      if (addrStatus === (window as any).google.maps.places.PlacesServiceStatus.OK && addrRes && addrRes.length) {
                        const uniqAddr = addrRes.filter((v: any, i: number, a: any[]) => a.findIndex(t => t.place_id === v.place_id) === i);
                        if (uniqAddr.length > 0) {
                          handleResults(uniqAddr);
                          return;
                        }
                      }
                      // Use São Paulo City's official layer before the generic OSM fallback.
                      fetchOfficialEcopoints(coords).then(officialPlaces => {
                        if (officialPlaces.length > 0) {
                          handleResults(officialPlaces);
                          return;
                        }
                        fetchOverpass(coords).then(osmPlaces => {
                          if (osmPlaces.length > 0) handleResults(osmPlaces);
                          else { setPlaces([]); setLoading(false); }
                        }).catch(() => { setPlaces([]); setLoading(false); });
                      }).catch(() => { setPlaces([]); setLoading(false); });
                    });
                  } else {
                    // First use the official city layer, then try Overpass for other cities.
                    fetchOfficialEcopoints(coords).then(officialPlaces => {
                      if (officialPlaces.length > 0) {
                        handleResults(officialPlaces);
                        return;
                      }
                      fetchOverpass(coords).then(osmPlaces => {
                        if (osmPlaces.length > 0) handleResults(osmPlaces);
                        else { setPlaces([]); setLoading(false); }
                      }).catch(() => { setPlaces([]); setLoading(false); });
                    }).catch(() => { setPlaces([]); setLoading(false); });
                  }
                }
              }
            });
          });
        }
      });
    });
  }

  async function applyCepHandler() {
    const raw = (cepInput || "").toString();
    const cepOnly = raw.replace(/\D/g, "");
    if (!cepOnly) {
      setError("Informe um CEP válido.");
      return;
    }
    // persist to localStorage so other parts of the app (Minha Conta) can read it
    try {
      const acc = loadAccountData();
      const newAcc = { ...acc, cep: cepOnly };
      localStorage.setItem("bw-account", JSON.stringify(newAcc));
    } catch (e) {
      // ignore
    }

    setError(null);
    setLoading(true);
    setPlaces([]);
    let addressHint: string | undefined = undefined;
    try {
      const viaResp = await fetch(`https://viacep.com.br/ws/${cepOnly}/json/`);
      if (viaResp.ok) {
        const viaData = await viaResp.json();
        if (!viaData.erro) {
          addressHint = [viaData.logradouro, viaData.bairro, viaData.localidade, viaData.uf].filter(Boolean).join(', ');
        }
      }
    } catch (e) {
      // ignore viaCEP errors here; we'll still try geocoder
    }
    if (!mapsAvailable || !(window as any).google) {
      // fallback to suggestions
      const mapped = defaultPontos.map((p, i) => ({ id: `d-${i}`, name: p.nome, address: p.end, lat: 0, lng: 0, distanceKm: null, opening_hours: null, types: p.aceita }));
      setPlaces(mapped);
      setLoading(false);
      return;
    }

    // BrasilAPI provides coordinates for Brazilian CEPs, avoiding unreliable text geocoding.
    try {
      const brasilResponse = await fetch(`https://brasilapi.com.br/api/cep/v2/${cepOnly}`);
      if (brasilResponse.ok) {
        const brasilData = await brasilResponse.json();
        const latitude = Number(brasilData?.location?.coordinates?.latitude);
        const longitude = Number(brasilData?.location?.coordinates?.longitude);
        if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
          const coords = { lat: latitude, lng: longitude };
          setUserLocation(coords);
          initMap(coords);
          searchNearbyWithFallback(coords, addressHint);
          return;
        }
      }
    } catch (e) {
      // Continue to Google/Nominatim fallbacks.
    }

    const geocoder = new (window as any).google.maps.Geocoder();
    geocoder.geocode({ address: `${cepOnly}, Brasil` }, async (results: any, status: string) => {
      if (status === "OK" && results && results[0] && results[0].geometry && results[0].geometry.location) {
        const loc = results[0].geometry.location;
        const coords = { lat: loc.lat(), lng: loc.lng() };
        setUserLocation(coords);
        initMap(coords);
        searchNearbyWithFallback(coords, addressHint);
        return;
      }

      // Geocoder failed — try ViaCEP -> Nominatim (OpenStreetMap) as fallback to obtain lat/lng from address
      try {
        const viaResp = await fetch(`https://viacep.com.br/ws/${cepOnly}/json/`);
        if (!viaResp.ok) throw new Error("viacep-failed");
        const viaData = await viaResp.json();
        if (viaData.erro) throw new Error("viacep-not-found");

        const parts = [viaData.logradouro, viaData.bairro, viaData.localidade, viaData.uf].filter(Boolean).join(", ");
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(parts)}&limit=1&addressdetails=0`;
        const nomResp = await fetch(nomUrl, { headers: { 'Accept': 'application/json' } });
        if (!nomResp.ok) throw new Error("nominatim-failed");
        const nomData = await nomResp.json();
        if (Array.isArray(nomData) && nomData.length > 0 && nomData[0].lat && nomData[0].lon) {
          const coords = { lat: parseFloat(nomData[0].lat), lng: parseFloat(nomData[0].lon) };
          setUserLocation(coords);
          initMap(coords);
          searchNearbyWithFallback(coords, addressHint);
          return;
        }

        setLoading(false);
        setError("Não foi possível localizar o CEP informado via Geocoder nem via fallback. Verifique e tente novamente.");
      } catch (err) {
        setLoading(false);
        setError("Não foi possível localizar o CEP informado. Verifique e tente novamente.");
      }
    });
  }

  function initMap(coords: { lat: number; lng: number }) {
    if (!mapRef.current) return;
    const map = new (window as any).google.maps.Map(mapRef.current, { center: coords, zoom: 12 });
    infoWindowRef.current = new (window as any).google.maps.InfoWindow();
    // user marker
    new (window as any).google.maps.Marker({
      position: coords,
      map,
      title: "Sua localização",
      icon: {
        path: (window as any).google.maps.SymbolPath.CIRCLE,
        scale: 7,
        fillColor: "#B08D57",
        fillOpacity: 1,
        strokeWeight: 0,
      },
    });
    // store map instance on ref for later
    (mapRef as any).currentMap = map;
  }

  function clearMarkers() {
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];
  }

  function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    if ([lat1, lon1, lat2, lon2].some(v => v == null)) return null;
    const R = 6371; // km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }
  function toRad(n: number) { return (n * Math.PI) / 180; }

  function searchNearby(coords: { lat: number; lng: number }) {
    const map = (mapRef as any).currentMap;
    if (!map) return;
    const service = new (window as any).google.maps.places.PlacesService(map);

    // Try a few keywords commonly used for ecopontos in BR
    const keywords = ["ecoponto", "ponto de coleta", "ponto de reciclagem", "reciclagem", "coleta de recicláveis"];
    let combined: any[] = [];
    let done = 0;

    keywords.forEach(k => {
      service.nearbySearch({ location: coords, radius: 30000, keyword: k }, (results: any, status: string) => {
        done++;
        if (status === (window as any).google.maps.places.PlacesServiceStatus.OK && results && results.length) {
          combined = combined.concat(results);
        }
        if (done === keywords.length) {
          // dedupe
          const uniq = combined.filter((v, i, a) => a.findIndex(t => t.place_id === v.place_id) === i);
          const mapped = uniq.map(p => {
            const lat = p.geometry?.location?.lat?.() ?? p.geometry?.location?.lat;
            const lng = p.geometry?.location?.lng?.() ?? p.geometry?.location?.lng;
            const dist = haversineKm(coords.lat, coords.lng, lat, lng);
            return { id: p.place_id, name: p.name, address: p.vicinity ?? p.formatted_address, lat, lng, distanceKm: dist, opening_hours: p.opening_hours, types: p.types };
          }).sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
          clearMarkers();
          // add markers
          mapped.slice(0, 20).forEach(pl => {
            const marker = new (window as any).google.maps.Marker({ position: { lat: pl.lat, lng: pl.lng }, map, title: pl.name });
            marker.addListener("click", () => {
              if (infoWindowRef.current) {
                const content = `<div style="min-width:180px"><strong>${escapeHtml(pl.name)}</strong><div style="font-size:13px;margin-top:6px;">${escapeHtml(pl.address || "")}${pl.distanceKm ? `<div style=\"margin-top:6px;font-size:12px;color:#666\">${pl.distanceKm} km</div>` : ""}</div></div>`;
                infoWindowRef.current.setContent(content);
                infoWindowRef.current.open(map, marker);
              }
            });
            markersRef.current.push(marker);
          });

          // fit map to markers and user location
          try {
            const bounds = new (window as any).google.maps.LatLngBounds();
            markersRef.current.forEach(m => bounds.extend(m.getPosition()));
            bounds.extend(new (window as any).google.maps.LatLng(coords.lat, coords.lng));
            map.fitBounds(bounds);
          } catch (e) {
            // ignore fitBounds errors
          }

          setPlaces(mapped.slice(0, 20));
        }
      });
    });
  }

  function retrySearch() {
    setError(null);
    setPlaces([]);
    setLoading(true);
    if (!mapsAvailable) {
      setLoading(false);
      setError('Chave da API do Google não configurada ou indisponível. Verifique VITE_GOOGLE_MAPS_KEY.');
      return;
    }
    if (userLocation) {
      searchNearbyWithFallback(userLocation);
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        initMap(coords);
        searchNearbyWithFallback(coords);
      }, (err) => {
        setLoading(false);
        setError('Não foi possível obter sua localização via navegador. Verifique seu CEP em Minha Conta.');
      });
    } else {
      setLoading(false);
      setError('Seu navegador não suporta geolocalização. Informe o CEP em Minha Conta.');
    }
  }

  function escapeHtml(s: string) { return (s || "").toString().replace(/[&<>\"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' } as any)[c]); }

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full relative">
      <div>
        <div><h1 className="text-2xl font-semibold text-bw-preto font-display">Mapa de Descarte Adequado</h1><p className="text-[10px] font-mono text-bw-muted">Locais e formas corretas de descarte de resíduos (próximos ao CEP cadastrado)</p></div>
      </div>

      {mapsAvailable ? (
        <div className="bg-bw-white border border-bw-border rounded-lg h-64 overflow-hidden relative">
          <div ref={mapRef} className="w-full h-64" />
        </div>
      ) : (
        <div className="bg-bw-white border border-bw-border rounded-lg h-64 overflow-hidden relative group">
          <img
            src="https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2074&auto=format&fit=crop"
            alt="Mapa da região"
            className="w-full h-full object-cover opacity-60 grayscale contrast-125 mix-blend-multiply transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bw-white/80 via-transparent to-transparent pointer-events-none"></div>
          <div className="absolute top-4 left-4 bg-bw-white/90 backdrop-blur-sm px-3 py-2 border border-bw-border rounded shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-bw-dourado"></span>
              <span className="text-[10px] font-mono font-semibold text-bw-preto uppercase tracking-wider">Região Ativa (SP)</span>
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center gap-3">
        <input value={cepInput} onChange={e => setCepInput(e.target.value)} placeholder="CEP (ex: 01315-010)" className="w-44 px-3 py-2 border border-bw-border rounded-md bg-white text-sm" />
        <button onClick={() => applyCepHandler()} className="px-3 py-2 bg-bw-dourado text-bw-preto rounded-md hover:bg-bw-areia transition-colors">Aplicar CEP</button>
        <button onClick={() => { setPlaces(defaultPontos.map((p, i) => ({ id: `d-${i}`, name: p.nome, address: p.end, lat: 0, lng: 0, distanceKm: null, opening_hours: null, types: p.aceita }))); setError(null); setLoading(false); }} className="px-3 py-2 border border-bw-border rounded-md hover:bg-bw-hover">Mostrar sugestões</button>
      </div>

      <div className="mt-3">
        {loading && <div className="text-[13px] font-mono text-bw-muted">Buscando ecopontos próximos…</div>}
        {error && <div className="text-[13px] font-mono text-red-500">{error}</div>}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {places.length === 0 && !loading && !error && (
          <div>
            <div className="text-[13px] text-bw-muted">Nenhum local encontrado. Verifique seu CEP em Minha Conta ou tente novamente mais tarde.</div>
            <div className="mt-3 flex gap-3">
              <button onClick={() => retrySearch()} className="px-3 py-2 text-sm bg-bw-dourado text-bw-preto rounded-md hover:bg-bw-areia transition-colors">Tentar novamente</button>
              <button onClick={() => setPlaces(defaultPontos.map((p, i) => ({ id: `d-${i}`, name: p.nome, address: p.end, lat: 0, lng: 0, distanceKm: null, opening_hours: null, types: p.aceita })))} className="px-3 py-2 text-sm border border-bw-border rounded-md hover:bg-bw-hover">Mostrar sugestões</button>
            </div>
            <div className="mt-6 grid md:grid-cols-2 gap-4">
              {defaultPontos.map((p, i) => (
                <div key={`s-${i}`} className="bg-bw-white border border-bw-border rounded-lg p-4 transition-all hover:border-bw-dourado hover:shadow-sm">
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-sm font-medium text-bw-preto">{p.nome}</span>
                    <WireTag status="ok">Sugestão</WireTag>
                  </div>
                  <div className="text-[10px] font-mono text-bw-muted mb-1">{p.end} · {p.dist}</div>
                  <div className="text-[10px] text-bw-muted mb-3">⏰ {p.horario}</div>
                  <div className="flex flex-wrap gap-1">
                    {p.aceita.map((a: string) => <WireTag key={a}>{a}</WireTag>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {places.map((p, i) => (
          <div key={p.id || i} className="bg-bw-white border border-bw-border rounded-lg p-4 transition-all hover:border-bw-dourado hover:shadow-sm">
            <div className="flex items-start justify-between mb-2">
              <span className="text-sm font-medium text-bw-preto">{p.name}</span>
              <WireTag status="ok">Ativo</WireTag>
            </div>
            <div className="text-[10px] font-mono text-bw-muted mb-1">{p.address} {p.distanceKm ? `· ${p.distanceKm} km` : ""}</div>
            <div className="text-[10px] text-bw-muted mb-3">{p.opening_hours?.open_now ? "Aberto agora" : "Horário não disponível"}</div>
            <div className="flex flex-wrap gap-1">
              {(p.types || []).slice(0, 4).map((t: string) => <WireTag key={t}>{t}</WireTag>)}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <a
                href={p.lat && p.lng ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' ' + (p.address || ''))}`}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] px-3 py-1.5 bg-bw-dourado text-bw-preto font-semibold rounded-md hover:bg-bw-areia transition-colors"
              >
                Traçar rota
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' ' + (p.address || ''))}`}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] px-3 py-1.5 border border-bw-border text-bw-preto rounded-md hover:bg-bw-hover transition-colors"
              >
                Ver no Maps
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SCREEN: Configurações da Conta ──────────────────────────────────────────
type AccountSection = "perfil" | "endereco" | "seguranca";

type ViaCepResponse = {
  erro?: boolean;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
};

const defaultAccountData = {
  empresa: "BW Arquitetura e Marcenaria",
  responsavel: "Bianca & Walmir",
  email: "",
  telefone: "",
  documento: "12.345.678/0001-95",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "São Paulo",
  estado: "SP",
};

const defaultAccountNotifications = {
  oportunidades: true,
  agenda: true,
  resumo: false,
};

function loadAccountData() {
  try {
    const stored = JSON.parse(localStorage.getItem("bw-account") ?? "{}");
    return { ...defaultAccountData, ...stored, documento: stored.documento || defaultAccountData.documento };
  } catch {
    return defaultAccountData;
  }
}

function loadAccountNotifications() {
  try {
    return { ...defaultAccountNotifications, ...JSON.parse(localStorage.getItem("bw-account-notifications") ?? "{}") };
  } catch {
    return defaultAccountNotifications;
  }
}

type AdminUser = {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  funcao: string;
  status: "Ativo" | "Convite enviado" | "Inativo";
};

const initialAdminUsers: AdminUser[] = [
  { id: 1, nome: "Bianca Alves", email: "bianca@bwarquitetura.com.br", cpf: "***.482.***-**", funcao: "Administradora", status: "Ativo" },
  { id: 2, nome: "Walmir Santos", email: "walmir@bwarquitetura.com.br", cpf: "***.715.***-**", funcao: "Administrador", status: "Ativo" },
  { id: 3, nome: "Lívia Moraes", email: "livia@bwarquitetura.com.br", cpf: "***.039.***-**", funcao: "Operações", status: "Convite enviado" },
];

function UsuariosAdmin() {
  return <UsuariosAdminView />;
}

function UsuariosAdminLegacy() {
  const [users, setUsers] = useState<AdminUser[]>(initialAdminUsers);
  const [form, setForm] = useState({ nome: "", email: "", cpf: "", funcao: "Administradora" });
  const [message, setMessage] = useState("");
  const cpfDigits = form.cpf.replace(/\D/g, "");
  const formatCpf = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    return digits
      .replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")
      .replace(/^(\d{3})(\d{3})(\d{3})$/, "$1.$2.$3")
      .replace(/^(\d{3})(\d{3})$/, "$1.$2")
      .replace(/^(\d{3})$/, "$1");
  };
  const maskCpf = (value: string) => `***.${value.slice(3, 6)}.***-**`;
  const addUser = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.nome.trim() || !form.email.trim() || cpfDigits.length !== 11) {
      setMessage("Preencha nome, e-mail e um CPF válido com 11 dígitos.");
      return;
    }
    if (users.some(user => user.email.toLowerCase() === form.email.trim().toLowerCase())) {
      setMessage("Já existe um acesso administrativo para este e-mail.");
      return;
    }
    setUsers(current => [...current, {
      id: Date.now(),
      nome: form.nome.trim(),
      email: form.email.trim().toLowerCase(),
      cpf: maskCpf(cpfDigits),
      funcao: form.funcao,
      status: "Convite enviado",
    }]);
    setForm({ nome: "", email: "", cpf: "", funcao: "Administradora" });
    setMessage("Convite enviado. A pessoa receberá as instruções de acesso por e-mail.");
  };
  const toggleUser = (id: number) => {
    setUsers(current => current.map(user => user.id === id && user.status !== "Convite enviado" ? { ...user, status: user.status === "Ativo" ? "Inativo" : "Ativo" } : user));
  };
  const fieldClass = "w-full border-0 border-b border-bw-border-sub bg-transparent px-0 py-2.5 text-sm text-bw-preto outline-none transition-colors placeholder:text-bw-ph focus:border-bw-dourado";
  const labelClass = "font-mono text-[9px] uppercase tracking-[.14em] text-bw-muted";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col justify-between gap-5 border-b border-bw-border pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 font-mono text-[9px] uppercase tracking-[.18em] text-bw-dourado">Acesso interno</div>
          <h1 className="font-display text-4xl leading-none tracking-[-.04em] text-bw-preto">Administradores</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-bw-muted">Gerencie quem pode acessar a operação BW. Cada acesso administrativo é pessoal e identificado por CPF.</p>
        </div>
        <div className="flex items-center gap-2 border border-bw-dourado/25 bg-bw-dourado/10 px-3 py-2 text-[10px] font-mono uppercase tracking-[.12em] text-bw-madeira"><Icon.Users /> {users.filter(user => user.status === "Ativo").length} acessos ativos</div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden border border-bw-border bg-bw-white bw-panel">
          <div className="flex items-center justify-between gap-4 border-b border-bw-border px-5 py-4 sm:px-6">
            <div><h2 className="font-display text-2xl text-bw-preto">Equipe com acesso</h2><p className="mt-1 text-xs text-bw-muted">Acesso é liberado individualmente e pode ser desativado a qualquer momento.</p></div>
          </div>
          <div className="divide-y divide-bw-border-sub">
            {users.map(user => (
              <article key={user.id} className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-bw-dourado/30 bg-bw-areia font-mono text-[10px] font-medium text-bw-madeira">{user.nome.split(" ").slice(0, 2).map(part => part[0]).join("")}</div>
                  <div className="min-w-0"><div className="truncate text-sm font-medium text-bw-preto">{user.nome}</div><div className="mt-0.5 truncate text-[11px] text-bw-muted">{user.email}</div><div className="mt-1 font-mono text-[9px] uppercase tracking-[.12em] text-bw-madeira">CPF {user.cpf} · {user.funcao}</div></div>
                </div>
                <div className="flex shrink-0 items-center gap-3"><span className={`inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[.1em] ${user.status === "Ativo" ? "text-bw-dourado" : "text-bw-muted"}`}><span className={`h-1.5 w-1.5 rounded-full ${user.status === "Ativo" ? "bg-bw-dourado" : "bg-bw-muted"}`} />{user.status}</span>{user.status !== "Convite enviado" && <button onClick={() => toggleUser(user.id)} className="border border-bw-border px-3 py-2 text-[10px] font-medium uppercase tracking-wider text-bw-madeira transition-colors hover:border-bw-dourado hover:bg-bw-hover">{user.status === "Ativo" ? "Desativar" : "Reativar"}</button>}</div>
              </article>
            ))}
          </div>
        </section>

        <aside className="self-start border border-bw-dourado/25 bg-bw-preto p-5 text-bw-white shadow-xl">
          <div className="mb-6 border-b border-white/10 pb-5"><div className="mb-2 font-mono text-[9px] uppercase tracking-[.18em] text-bw-dourado">Novo acesso</div><h2 className="font-display text-2xl">Adicionar administrador</h2><p className="mt-2 text-xs leading-relaxed text-bw-areia/60">O cadastro administrativo aceita somente CPF. O CNPJ permanece exclusivo da conta BW.</p></div>
          <form onSubmit={addUser} className="flex flex-col gap-5">
            <label className="flex flex-col gap-1.5"><span className="font-mono text-[9px] uppercase tracking-[.14em] text-bw-areia/55">Nome completo</span><input value={form.nome} onChange={event => { setForm(current => ({ ...current, nome: event.target.value })); setMessage(""); }} placeholder="Nome da pessoa" className="border-0 border-b border-white/20 bg-transparent px-0 py-2.5 text-sm text-white outline-none placeholder:text-white/25 focus:border-bw-dourado" /></label>
            <label className="flex flex-col gap-1.5"><span className="font-mono text-[9px] uppercase tracking-[.14em] text-bw-areia/55">E-mail profissional</span><input type="email" value={form.email} onChange={event => { setForm(current => ({ ...current, email: event.target.value })); setMessage(""); }} placeholder="nome@empresa.com" className="border-0 border-b border-white/20 bg-transparent px-0 py-2.5 text-sm text-white outline-none placeholder:text-white/25 focus:border-bw-dourado" /></label>
            <label className="flex flex-col gap-1.5"><span className="font-mono text-[9px] uppercase tracking-[.14em] text-bw-areia/55">CPF</span><input inputMode="numeric" value={form.cpf} onChange={event => { setForm(current => ({ ...current, cpf: formatCpf(event.target.value) })); setMessage(""); }} placeholder="000.000.000-00" className="border-0 border-b border-white/20 bg-transparent px-0 py-2.5 text-sm text-white outline-none placeholder:text-white/25 focus:border-bw-dourado" /><span className="text-[9px] leading-relaxed text-bw-areia/45">CPF é obrigatório para vincular uma pessoa ao acesso interno.</span></label>

            {message && <div role="status" className={`flex items-start gap-2 border px-3 py-2.5 text-[10px] leading-relaxed ${message.startsWith("Convite") ? "border-bw-dourado/40 bg-bw-dourado/10 text-bw-areia" : "border-white/20 bg-white/5 text-bw-areia/75"}`}>{message.startsWith("Convite") ? <Icon.Check /> : <Icon.AlertCircle />}{message}</div>}
            <button type="submit" className="mt-1 bg-bw-dourado px-4 py-3 text-[10px] font-medium uppercase tracking-[.16em] text-white transition-colors hover:bg-[#c19d65]">Enviar convite ↗</button>
          </form>
        </aside>
      </div>
    </div>
  );
}

function accountError(error: unknown) {
  const response = (error as { response?: { status?: number; data?: { message?: string } } })?.response;
  if (response?.status === 401 || response?.status === 403) return "Acesso administrativo necessário. Entre com uma conta de administrador.";
  return response?.data?.message || "Não foi possível acessar a conta. Verifique a conexão e tente novamente.";
}

function ConfiguracoesConta() {
  const [section, setSection] = useState<AccountSection>("perfil");
  const accountRequest = useRef(0);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [account, setAccount] = useState<ContaAdmin | null>(null);
  const [empresa, setEmpresa] = useState<EmpresaAdminPayload>({ nome: "", nomeFantasia: "", telefone: "" });
  const [endereco, setEndereco] = useState<EnderecoAdminPayload>({ cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" });
  const [cepEdited, setCepEdited] = useState(false);
  const [cepLookupStatus, setCepLookupStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [cepLookupMessage, setCepLookupMessage] = useState("");
  const [cnpjVerification, setCnpjVerification] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const normalizeDocument = (value: string) => value.replace(/\D/g, "");
  const cepDigits = normalizeDocument(endereco.cep);
  const maskCnpj = (value: string) => {
    const digits = normalizeDocument(value);
    return digits.length === 14 ? `${digits.slice(0, 2)}.***.***/****-${digits.slice(-2)}` : "**.***.***/****-**";
  };
  const formatCnpj = (value: string) => {
    const digits = normalizeDocument(value).slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  };
  const cnpjDigits = normalizeDocument(cnpjVerification);
  const isCnpjValid = (value: string) => {
    if (!/^\d{14}$/.test(value) || /^(\d)\1{13}$/.test(value)) return false;
    const calculateDigit = (base: string) => {
      const weights = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      const remainder = base.split("").reduce((sum, digit, index) => sum + Number(digit) * weights[index], 0) % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    };
    return calculateDigit(value.slice(0, 12)) === Number(value[12]) && calculateDigit(value.slice(0, 13)) === Number(value[13]);
  };
  const cnpjIsValid = isCnpjValid(cnpjDigits);
  const isCnpjVerified = cnpjIsValid && Boolean(account?.empresa.cnpj) && cnpjDigits === normalizeDocument(account?.empresa.cnpj ?? "");

  useEffect(() => {
    if (!cepEdited || cepDigits.length !== 8) {
      setCepLookupStatus("idle");
      setCepLookupMessage("");
      return;
    }

    const controller = new AbortController();
    const lookupCep = async () => {
      setCepLookupStatus("loading");
      setCepLookupMessage("Consultando CEP...");
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cepDigits}/json/`, { signal: controller.signal });
        const data = await response.json() as ViaCepResponse;
        if (controller.signal.aborted) return;
        if (!response.ok) throw new Error("via-cep-request-failed");
        if (data.erro) {
          setCepLookupStatus("error");
          setCepLookupMessage("CEP não encontrado. Confira os números e tente novamente.");
          return;
        }
        setEndereco(current => normalizeDocument(current.cep) === cepDigits ? {
          ...current,
          logradouro: data.logradouro,
          complemento: data.complemento,
          bairro: data.bairro,
          cidade: data.localidade,
          uf: data.uf,
        } : current);
        setSaved(false);
        setCepLookupStatus("success");
        setCepLookupMessage("Endereço preenchido automaticamente.");
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
        setCepLookupStatus("error");
        setCepLookupMessage("Não foi possível consultar o CEP. Preencha o endereço manualmente.");
      }
    };

    void lookupCep();
    return () => controller.abort();
  }, [cepDigits, cepEdited]);

  const loadConta = async () => {
    const version = ++accountRequest.current;
    setLoading(true);
    setError("");
    try {
      const data = await getContaAdmin();
      if (version !== accountRequest.current) return;
      setAccount(data);
      setEmpresa({ nome: data.empresa.nome ?? "", nomeFantasia: data.empresa.nomeFantasia ?? "", telefone: data.empresa.telefone ?? "" });
      setEndereco({ cep: data.endereco?.cep ?? "", logradouro: data.endereco?.logradouro ?? "", numero: data.endereco?.numero ?? "", complemento: data.endereco?.complemento ?? "", bairro: data.endereco?.bairro ?? "", cidade: data.endereco?.cidade ?? "", uf: data.endereco?.uf ?? "" });
      setCepEdited(false);
    } catch (err) {
      if (version === accountRequest.current) setError(accountError(err));
    } finally {
      if (version === accountRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    void loadConta();
    return () => { accountRequest.current++; };
  }, []);

  const saveChanges = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!account || saving) return;
    setSaved(false);
    setError("");
    if (section === "seguranca") {
      if (!cnpjIsValid) {
        setError("Informe um CNPJ válido com 14 dígitos.");
        return;
      }
      if (!isCnpjVerified) {
        setError("O CNPJ informado não corresponde ao cadastro da empresa.");
        return;
      }
      if (!currentPassword) {
        setError("Informe sua senha atual.");
        return;
      }
      const erroNovaSenha = validarSenhaForte(newPassword, "A nova senha");
      if (erroNovaSenha) {
        setError(erroNovaSenha);
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("A confirmação não confere com a nova senha.");
        return;
      }
    }
    if (section === "endereco" && (!/^\d{8}$/.test(normalizeDocument(endereco.cep)) || !/^[A-Z]{2}$/.test(endereco.uf))) {
      setError("Informe um CEP de 8 dígitos e uma UF válida com 2 letras.");
      return;
    }
    setSaving(true);
    try {
      if (section === "perfil") {
        const data = await putEmpresaAdmin(empresa);
        setAccount(data);
        setEmpresa({ nome: data.empresa.nome, nomeFantasia: data.empresa.nomeFantasia ?? "", telefone: data.empresa.telefone });
      } else if (section === "endereco") {
        const data = await putEnderecoAdmin(endereco);
        setAccount(data);
        setEndereco({ cep: data.endereco?.cep ?? "", logradouro: data.endereco?.logradouro ?? "", numero: data.endereco?.numero ?? "", complemento: data.endereco?.complemento ?? "", bairro: data.endereco?.bairro ?? "", cidade: data.endereco?.cidade ?? "", uf: data.endereco?.uf ?? "" });
      } else {
        await putSegurancaAdmin({ cnpj: cnpjDigits, senhaAtual: currentPassword, novaSenha: newPassword, confirmarNovaSenha: confirmPassword });
        setCnpjVerification("");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
      setSaved(true);
    } catch (err) {
      setError(accountError(err));
    } finally {
      setSaving(false);
    }
  };
  const cancelChanges = () => {
    if (account) {
      setEmpresa({ nome: account.empresa.nome, nomeFantasia: account.empresa.nomeFantasia ?? "", telefone: account.empresa.telefone });
      setEndereco({ cep: account.endereco?.cep ?? "", logradouro: account.endereco?.logradouro ?? "", numero: account.endereco?.numero ?? "", complemento: account.endereco?.complemento ?? "", bairro: account.endereco?.bairro ?? "", cidade: account.endereco?.cidade ?? "", uf: account.endereco?.uf ?? "" });
      setCepEdited(false);
    }
    setCnpjVerification("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSaved(false);
  };
  const fieldClass = "w-full border-0 border-b border-bw-border-sub bg-transparent px-0 py-2.5 text-sm text-bw-preto outline-none transition-colors placeholder:text-bw-ph focus:border-bw-dourado";
  const labelClass = "font-mono text-[9px] uppercase tracking-[.14em] text-bw-muted";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-bw-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div>
          <div className="mb-1 font-mono text-[9px] uppercase tracking-[.18em] text-bw-dourado">Conta BW</div>
          <h1 className="font-display text-4xl leading-none tracking-[-.04em] text-bw-preto">Informações da conta</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-bw-muted">Consulte e atualize os dados da empresa, endereço e senha de acesso à plataforma.</p>
        </div>
        {saved && (
          <div className="flex shrink-0 items-center gap-2 border border-bw-dourado/30 bg-bw-dourado/10 px-3 py-2 text-[10px] font-medium text-bw-madeira">
            <Icon.Check /> Alterações salvas
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="self-start border border-bw-dourado/20 bg-bw-preto/95 p-5 shadow-xl backdrop-blur-md">
          <div className="mb-6 flex items-center gap-3 border-b border-bw-dourado/20 pb-5">
            <div className="flex h-11 w-11 items-center justify-center border border-bw-dourado/40 bg-bw-areia/10 font-display text-lg text-bw-areia">BW</div>
            <div>
              <div className="text-sm font-medium text-bw-white">BW Arquitetura</div>
              <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-bw-dourado">Conta administrativa</div>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {([
              ["perfil", "Dados da empresa"],
              ["endereco", "Endereço"],
              ["seguranca", "Segurança"],
            ] as [AccountSection, string][]).map(([id, label]) => (
              <button
                key={id}
                onClick={() => { setSection(id); setSaved(false); setError(""); setCnpjVerification(""); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); }}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs transition-colors ${section === id ? "bg-bw-dourado text-white" : "text-bw-areia hover:bg-white/10"}`}
              >
                {label}
                <Icon.Chevron />
              </button>
            ))}
          </div>
        </aside>

        <form onSubmit={saveChanges} className="border border-bw-border bg-bw-white p-6 shadow-sm sm:p-8">
          {error && <div role="alert" className="mb-5 border border-red-300 bg-red-50 p-3 text-xs text-red-800">{error}{!account && <button type="button" onClick={() => void loadConta()} className="ml-3 underline">Tentar novamente</button>}</div>}
          {loading && <p role="status" className="text-sm text-bw-muted">Carregando dados da conta...</p>}
          {!loading && account && section === "perfil" && (
            <div>
              <div className="mb-7 border-b border-bw-border pb-5">
                <h2 className="font-display text-2xl text-bw-preto">Dados da empresa</h2>
                <p className="mt-1 text-xs text-bw-muted">Informações utilizadas para identificar a conta da BW.</p>
              </div>
              <div className="grid gap-x-7 gap-y-6 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className={labelClass}>Nome da empresa</span>
                  <input value={empresa.nome} onChange={event => { setEmpresa(current => ({ ...current, nome: event.target.value })); setSaved(false); }} maxLength={150} required className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Nome fantasia</span>
                  <input value={empresa.nomeFantasia ?? ""} onChange={event => { setEmpresa(current => ({ ...current, nomeFantasia: event.target.value })); setSaved(false); }} maxLength={150} className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>CNPJ</span>
                  <input value={maskCnpj(account.empresa.cnpj)} readOnly aria-readonly="true" className={`${fieldClass} cursor-not-allowed bg-bw-areia/50 text-bw-muted`} />
                  <span className="mt-1 text-[9px] leading-relaxed text-bw-muted">Este dado não pode ser alterado pela plataforma. Em caso de correção, entre em contato com o suporte.</span>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Telefone</span>
                  <input value={empresa.telefone} onChange={event => { setEmpresa(current => ({ ...current, telefone: event.target.value })); setSaved(false); }} maxLength={20} required placeholder="(00) 00000-0000" className={fieldClass} />
                </label>
              </div>
            </div>
          )}

          {!loading && account && section === "endereco" && (
            <div>
              <div className="mb-7 border-b border-bw-border pb-5">
                <h2 className="font-display text-2xl text-bw-preto">Endereço comercial</h2>
                <p className="mt-1 text-xs text-bw-muted">Mantenha os dados de localização e correspondência atualizados.</p>
              </div>
              <div className="grid gap-x-7 gap-y-6 sm:grid-cols-6">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className={labelClass}>CEP</span>
                  <input
                    required
                    maxLength={9}
                    inputMode="numeric"
                    value={endereco.cep}
                    onChange={event => {
                      const digits = normalizeDocument(event.target.value).slice(0, 8);
                      const cep = digits.replace(/^(\d{5})(\d)/, "$1-$2");
                      setEndereco(current => ({ ...current, cep }));
                      setCepEdited(true);
                      setSaved(false);
                    }}
                    placeholder="00000-000"
                    aria-describedby={cepLookupMessage ? "cep-lookup-status" : undefined}
                    className={fieldClass}
                  />
                  {cepLookupMessage && <span id="cep-lookup-status" role="status" aria-live="polite" className={`text-[9px] leading-relaxed ${cepLookupStatus === "error" ? "text-red-700" : cepLookupStatus === "success" ? "text-bw-dourado" : "text-bw-muted"}`}>{cepLookupMessage}</span>}
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-4">
                  <span className={labelClass}>Endereço</span>
                  <input required maxLength={150} value={endereco.logradouro} onChange={event => { setEndereco(current => ({ ...current, logradouro: event.target.value })); setSaved(false); }} placeholder="Rua, avenida ou alameda" className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className={labelClass}>Número</span>
                  <input required maxLength={20} value={endereco.numero} onChange={event => { setEndereco(current => ({ ...current, numero: event.target.value })); setSaved(false); }} placeholder="Número" className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-4">
                  <span className={labelClass}>Complemento</span>
                  <input maxLength={100} value={endereco.complemento ?? ""} onChange={event => { setEndereco(current => ({ ...current, complemento: event.target.value })); setSaved(false); }} placeholder="Sala, conjunto ou referência" className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className={labelClass}>Bairro</span>
                  <input required maxLength={100} value={endereco.bairro} onChange={event => { setEndereco(current => ({ ...current, bairro: event.target.value })); setSaved(false); }} placeholder="Bairro" className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-3">
                  <span className={labelClass}>Cidade</span>
                  <input required maxLength={100} value={endereco.cidade} onChange={event => { setEndereco(current => ({ ...current, cidade: event.target.value })); setSaved(false); }} className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-1">
                  <span className={labelClass}>UF</span>
                  <input required value={endereco.uf} maxLength={2} onChange={event => { setEndereco(current => ({ ...current, uf: event.target.value.toUpperCase() })); setSaved(false); }} className={fieldClass} />
                </label>
              </div>
            </div>
          )}

          {!loading && account && section === "seguranca" && (
            <div>
              <div className="mb-7 border-b border-bw-border pb-5">
                <h2 className="font-display text-2xl text-bw-preto">Segurança</h2>
                <p className="mt-1 text-xs text-bw-muted">Altere a senha do seu acesso administrativo.</p>
              </div>
              <div className="mb-7 border border-bw-dourado/25 bg-bw-dourado/5 p-4">
                <div className="mb-1 font-mono text-[9px] uppercase tracking-[.14em] text-bw-dourado">Verificação da empresa</div>
                <p className="mb-4 text-xs leading-relaxed text-bw-muted">Para liberar a alteração de senha, informe o CNPJ cadastrado na conta.</p>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>CNPJ da empresa</span>
                  <input
                    value={cnpjVerification}
                    onChange={event => {
                      setCnpjVerification(formatCnpj(event.target.value));
                      setError("");
                      setSaved(false);
                    }}
                    placeholder="00.000.000/0000-00"
                    inputMode="numeric"
                    maxLength={18}
                    aria-invalid={Boolean(cnpjVerification) && !cnpjIsValid}
                    className={fieldClass}
                  />
                </label>
                {cnpjVerification && (
                  <div className={`mt-3 flex items-center gap-2 text-[10px] ${isCnpjVerified ? "text-bw-dourado" : cnpjIsValid ? "text-bw-muted" : "text-red-700"}`}>
                    {isCnpjVerified ? <Icon.Check /> : <Icon.AlertCircle />}
                    {isCnpjVerified ? "CNPJ confirmado. A alteração de senha foi liberada." : cnpjIsValid ? "O CNPJ informado não corresponde ao cadastro." : "Informe um CNPJ válido com 14 dígitos."}
                  </div>
                )}
              </div>
              <div className="grid gap-x-7 gap-y-6 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className={labelClass}>Senha atual</span>
                  <PasswordInput value={currentPassword} onChange={event => { setCurrentPassword(event.target.value); setError(""); }} disabled={!isCnpjVerified} autoComplete="current-password" placeholder={isCnpjVerified ? "Digite sua senha atual" : "Confirme o CNPJ primeiro"} className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-50`} toggleClassName="text-bw-madeira" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Nova senha</span>
                  <PasswordInput maxLength={72} value={newPassword} onChange={event => { setNewPassword(event.target.value); setError(""); }} disabled={!isCnpjVerified} autoComplete="new-password" placeholder="Mínimo de 8 caracteres" className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-50`} toggleClassName="text-bw-madeira" />
                  <div className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                    {avaliarRegrasSenha(newPassword).map(({ label, ok }) => (
                      <div key={label} className={`flex items-center gap-1.5 text-[9px] font-mono ${ok ? "text-bw-madeira" : "text-bw-muted"}`}>
                        <span className={ok ? "text-bw-dourado font-semibold" : ""}>{ok ? "✓" : "–"}</span>{label}
                      </div>
                    ))}
                  </div>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Confirmar nova senha</span>
                  <PasswordInput value={confirmPassword} onChange={event => { setConfirmPassword(event.target.value); setError(""); }} disabled={!isCnpjVerified} autoComplete="new-password" placeholder="Repita a nova senha" className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-50`} toggleClassName="text-bw-madeira" />
                </label>
              </div>
            </div>
          )}

          {!loading && account && <div className="mt-9 flex flex-col gap-3 border-t border-bw-border pt-5 sm:flex-row sm:items-center sm:justify-end">
            <button type="button" disabled={saving} onClick={cancelChanges} className="w-full border border-bw-border px-5 py-2.5 text-[10px] font-medium uppercase tracking-wider text-bw-madeira transition-colors hover:bg-bw-hover disabled:opacity-50 sm:w-auto">Cancelar</button>
            <button type="submit" disabled={saving} className="w-full bg-bw-dourado px-5 py-2.5 text-[10px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-bw-madeira disabled:opacity-50 sm:w-auto">{saving ? "Salvando..." : section === "seguranca" ? "Alterar senha" : "Salvar alterações"}</button>
          </div>}
        </form>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
const platformScreens: Screen[] = ["funil","financeiro","calendario","chatbot","simulacao","tabela-precos","rastreabilidade","contratos","descarte","usuarios-admin","configuracoes"];

export default function App() {
  const [perfil, setPerfil] = useState(() => getPerfilAtual());
  const [screen, setScreen] = useState<Screen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (window.location.pathname === "/convite-admin" || params.get("acao") === "recusar") return "convite-admin";
    if (window.location.pathname === "/cadastro") return "cadastro";
    if (window.location.pathname === "/esqueci-senha") return "esqueci-senha";
    if (window.location.pathname === "/redefinir-senha") return "redefinir-senha";
    if (import.meta.env.VITE_USE_MOCK === "true") {
      const tela = sessionStorage.getItem("mockTelaAtual") as Screen | null;
      if (tela === "portal-cliente" || (tela !== null && platformScreens.includes(tela))) return tela;
    }
    const atual = getPerfilAtual();
    if (atual === "ADMIN") return "funil";
    if (atual === "CLIENTE") return "portal-cliente";
    return "institucional";
  });
  const [clienteTipo, setClienteTipo] = useState<ClienteTipo>(() => sessionStorage.getItem("authClienteTipo") === "pj" ? "pj" : "pf");

  useEffect(() => {
    const redirecionarParaLogin = () => {
      logout();
      setPerfil(null);
      setScreen("login");
    };
    window.addEventListener("bw:unauthorized", redirecionarParaLogin);
    return () => window.removeEventListener("bw:unauthorized", redirecionarParaLogin);
  }, []);

  function navegar(destino: Screen) {
    if (destino === "institucional" && (screen === "portal-cliente" || platformScreens.includes(screen))) {
      logout();
      setPerfil(null);
    }
    const rotasPublicas: Partial<Record<Screen, string>> = {
      cadastro: "/cadastro",
      "esqueci-senha": "/esqueci-senha",
      "redefinir-senha": "/redefinir-senha",
      "convite-admin": "/convite-admin",
    };
    const rotaDestino = rotasPublicas[destino];
    if (rotaDestino && window.location.pathname !== rotaDestino) {
      window.history.pushState(null, "", rotaDestino);
    } else if (!rotaDestino && ["/cadastro", "/convite-admin", "/esqueci-senha", "/redefinir-senha"].includes(window.location.pathname)) {
      window.history.replaceState(null, "", "/");
    }
    if (destino === "portal-cliente" && (perfil ?? getPerfilAtual()) !== "CLIENTE" && import.meta.env.VITE_USE_MOCK !== "true") return setScreen("login");
    if (platformScreens.includes(destino) && (perfil ?? getPerfilAtual()) !== "ADMIN" && import.meta.env.VITE_USE_MOCK !== "true") return setScreen("login");
    if (import.meta.env.VITE_USE_MOCK === "true") {
      if (destino === "portal-cliente" || platformScreens.includes(destino)) sessionStorage.setItem("mockTelaAtual", destino);
      else sessionStorage.removeItem("mockTelaAtual");
    }
    setScreen(destino);
  }

  function handleClientLogin(tipo: ClienteTipo) {
    setClienteTipo(tipo);
    if (window.location.pathname === "/cadastro") window.history.replaceState(null, "", "/");
    if (getPerfilAtual() === "CLIENTE") sessionStorage.setItem("authClienteTipo", tipo);
    setPerfil(getPerfilAtual());
    if (import.meta.env.VITE_USE_MOCK === "true") sessionStorage.setItem("mockTelaAtual", "portal-cliente");
    setScreen("portal-cliente");
  }

  function handleLoginNav(destino: Screen) {
    if (destino === "funil") setPerfil(getPerfilAtual());
    navegar(destino);
  }

  if (screen === "institucional") return <SiteInstitucionalPremium onNav={navegar} />;
  if (screen === "login") return <Login onNav={handleLoginNav} onClientLogin={handleClientLogin} />;
  if (screen === "esqueci-senha") return <EsqueciSenha onNav={navegar} />;
  if (screen === "redefinir-senha") return <RedefinirSenha onNav={navegar} />;
  if (screen === "cadastro") return <Cadastro onNav={navegar} onClientLogin={handleClientLogin} />;
  if (screen === "convite-admin") return <ConviteAdminView onGoLogin={() => navegar("login")} onGoHome={() => navegar("institucional")} onAdminAuthenticated={() => handleLoginNav("funil")} />;
  if (screen === "portal-cliente") return <PortalCliente tipo={clienteTipo} onNav={navegar} />;
  if (platformScreens.includes(screen)) return <PlatformShell screen={screen} onNav={navegar} />;
  return <SiteInstitucionalPremium onNav={navegar} />;
}
