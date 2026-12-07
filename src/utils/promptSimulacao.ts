import {
  EXTRAS,
  MATERIAIS,
  MODELOS,
  PUXADORES,
  TAMPOS,
  encontrar,
} from "@/models/Simulacao";
import type { ProjetoParams } from "@/models/Simulacao";

function cm(valor: number): string {
  return `${Math.round(valor)} cm`;
}

/**
 * Converte os parâmetros do projeto em frases descritivas (pt-BR) para compor
 * o prompt enviado à IA. Não gera texto imperativo — apenas descreve o móvel.
 */
function descreverProjeto(params: ProjetoParams): string[] {
  const partes: string[] = [];

  const ambiente = params.ambienteNome?.trim();
  if (ambiente) partes.push(`Ambiente: ${ambiente}`);

  const modelo = encontrar(MODELOS, params.modelo);
  partes.push(
    `Móvel planejado: ${modelo?.label ?? "projeto sob medida"} em marcenaria sob medida`
  );

  partes.push(
    `Parede de ${cm(params.larguraParedeCm)} de largura com pé-direito de ${cm(
      params.peDireitoCm
    )}`
  );

  const frente = encontrar(MATERIAIS, params.materialFrente);
  if (frente) partes.push(`Acabamento principal em MDF ${frente.label}`);

  if (
    params.materialFrenteSuperior &&
    params.materialFrenteSuperior !== params.materialFrente
  ) {
    const sup = encontrar(MATERIAIS, params.materialFrenteSuperior);
    if (sup) partes.push(`Peças superiores em MDF ${sup.label}`);
  }

  const puxador = encontrar(PUXADORES, params.puxador);
  if (puxador) partes.push(`Puxadores: ${puxador.label}`);

  const temTampo = params.linhas.some((l) => l.tampo);
  if (temTampo) {
    const tampo = encontrar(TAMPOS, params.tampo);
    if (tampo) partes.push(`Tampo/bancada em ${tampo.label}`);
  }

  const extras = params.extras
    .map((id) => encontrar(EXTRAS, id)?.label)
    .filter((v): v is string => Boolean(v));
  if (extras.length > 0) partes.push(`Detalhes: ${extras.join(", ")}`);

  return partes;
}

/**
 * Monta o prompt final em pt-BR para a FLUX.2 [flex] a partir da foto do
 * ambiente, dos parâmetros do projeto e da descrição livre do cliente.
 */
export function montarPromptSimulacao(
  params: ProjetoParams,
  descricaoLivre: string
): string {
  const linhas: string[] = [
    "EDIÇÃO DA FOTO DE REFERÊNCIA — não crie um ambiente novo nem ignore a imagem enviada.",
    "Gere uma nova imagem fotorrealista a partir da foto original do cômodo, como se",
    "o projeto de marcenaria tivesse sido instalado fisicamente naquele mesmo local.",
    "Use a foto como referência visual obrigatória para o enquadramento e a composição:",
    "preserve o mesmo ponto de vista, perspectiva, proporções, paredes, piso, teto,",
    "portas, janelas, aberturas e elementos existentes não mencionados no projeto.",
    "Não estique, gire, recorte, espelhe ou distorça o cômodo e seus objetos.",
    "Não substitua a arquitetura nem invente outro espaço. Altere somente o necessário",
    "para inserir ou adaptar os móveis planejados pedidos, respeitando escala, posição,",
    "luz, sombras e materiais da foto. Recrie a cena com a marcenaria integrada à foto,",
    "não apenas sobreponha um desenho ou devolva a imagem original sem mudanças.",
    "",
    "Características da marcenaria a inserir:",
    ...descreverProjeto(params).map((p) => `- ${p}`),
  ];

  const observacoes = params.observacoes?.trim();
  if (observacoes) {
    linhas.push(`- Observações do projeto: ${observacoes}`);
  }

  const desejo = descricaoLivre?.trim();
  if (desejo) {
    linhas.push("", "Preferências adicionais do cliente (sem alterar a arquitetura da foto):", desejo);
  }

  linhas.push(
    "",
    "Resultado: uma nova fotografia coerente com a imagem enviada, preservando o",
    "ambiente reconhecível, com móveis e acabamentos realistas. Sem desenho técnico,",
    "textos, marcas d'água ou mudanças fora do escopo da marcenaria."
  );

  return linhas.join("\n");
}