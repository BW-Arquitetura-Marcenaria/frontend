# Relatório E2E — Frontend BW

**Data:** 06/12/2026  
**Ferramenta:** Playwright MCP (`@playwright/mcp@latest --headless`)  
**URL:** `http://localhost:8443/`  
**Modo:** mock (`VITE_USE_MOCK=true`, API mock em `http://localhost:4000`)  
**Escopo:** somente frontend; backend não foi executado nem validado.

## Resultado geral

A rodada E2E foi concluída cobrindo a navegação pública, autenticação/entradas, todas as áreas disponíveis da plataforma, fluxos de formulário, persistência local da simulação e responsividade mobile.

O resultado funcional é **aprovado para navegação e validações locais em modo mock**, com ressalvas para endpoints de mock ausentes e para a geração real de IA, que foi deliberadamente não acionada para evitar consumo/custo do serviço Foundry.

## Cobertura executada

### Site público e autenticação

- Página institucional carregada e navegação pública verificada.
- Acesso à Área do cliente.
- Login sem credenciais: exibiu `Informe e-mail e senha.`.
- Entrada interna da equipe.
- Logout da plataforma e retorno ao site público.
- Navegação para criação de conta: exibiu a orientação de cadastro enviado pela equipe BW.
- Navegação para `Esqueci minha senha`.

### Áreas da plataforma

As seguintes telas foram abertas e tiveram título/estado principal verificados:

- Funil de Clientes
- Financeiro
- Calendário
- Chatbot IA
- Simulação de Ambiente
- Tabela de Preços
- Rastreabilidade
- Mapa de Descarte
- Administradores
- Configurações da Conta

### Simulação de Ambiente

- Aba `Simulação` aberta.
- Aba `Com IA (Flux)` aberta.
- Aba `Salvos` aberta.
- Projeto padrão salvo com sucesso: `Projeto salvo com sucesso.`.
- Contador alterado para `Salvos (1)`.
- Projeto salvo aberto novamente.
- Geração real com Flux/Foundry **não executada**; o teste validou a entrada da funcionalidade, a aba e o estado do botão em modo mock.

### Mapa de Descarte

- Lista de ecopontos carregada.
- Aplicação de CEP vazio validada: `Informe um CEP válido.`.

### Calendário

- Calendário mensal e eventos mock exibidos.
- Modal `Novo Agendamento (Admin)` aberto.
- Envio sem título/data validado: formulário permaneceu aberto e os campos obrigatórios ficaram inválidos.

### Tabela de Preços

- Tabela e itens mock exibidos.
- Modal `Novo Item` aberto.
- Salvamento sem dados validado: modal permaneceu aberto e os campos obrigatórios ficaram inválidos.

### Rastreabilidade

- Lotes e materiais mock exibidos.
- Modal `Registrar Uso de Material` aberto.
- Vinculação sem dados validada: modal permaneceu aberto e os campos obrigatórios ficaram inválidos.

### Responsividade mobile

- Viewport: `390 × 844`.
- Aba `Com IA (Flux)` acessada em mobile.
- `document.documentElement.scrollWidth === 390`: não houve overflow horizontal.
- Sidebar mobile confirmou largura de 272px e comportamento off-canvas (`-translate-x-full`).
- Screenshot full-page da tela de simulação com IA capturado.

## Ressalvas encontradas

O servidor mock inicializado com `npm run mock:server` não implementa todos os endpoints consumidos pelas telas administrativas. Foram observados HTTP 404 para:

- `/v1/admin/funil`
- `/v1/financeiros/kpis`
- `/v1/financeiros/receitas-despesas-mensal`
- `/v1/financeiros`
- `/v1/admin/chat/conversas`
- `/v1/admin/administradores`
- `/v1/admin/conta`

Por isso, Funil, Financeiro, Chatbot, Administradores e Configurações exibiram estado de erro/alerta de operação em vez de dados completos. Isso é uma limitação do conjunto de mocks usado na rodada, não uma conclusão sobre o backend real.

Também foi registrado `favicon.ico` com HTTP 404. O navegador registrou ainda o aviso de acessibilidade do campo de senha fora de um elemento `<form>`.

## Evidências

As evidências ficam versionadas no próprio projeto:

- **Relatório:** `docs/E2E-REPORT-PLAYWRIGHT.md`
- **Screenshot mobile:** `docs/evidence/simulacao-ia-mobile.png`
- **Snapshots Playwright MCP:** `docs/evidence/playwright-mcp/page-*.yml`
- **Log de console:** `docs/evidence/playwright-mcp/console-*.log`

Os snapshots contêm os estados acessíveis capturados durante a execução. O log de console contém os erros HTTP e avisos registrados pelo navegador. A lista de requisições de rede foi coletada durante a sessão Playwright; os 404 relevantes estão reproduzidos neste relatório e no log de console.

## Recomendação para uma segunda rodada

Para validar os dados completos das áreas administrativas, repetir a rodada com `npm run mock:all` (ou com os servidores dedicados de Funil, Financeiro, Chat e Cadastro) antes de iniciar o frontend. A geração real de IA pode ser testada separadamente somente com autorização explícita para usar a chave/serviço Foundry.
