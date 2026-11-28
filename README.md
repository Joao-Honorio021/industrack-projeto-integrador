<div align="center">

# IndusTrack Production

**Monitoramento inteligente e automação do acompanhamento da produção industrial**

![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Status](https://img.shields.io/badge/Status-Prot%C3%B3tipo-2563EB?style=flat-square)

*Visibilidade operacional, rastreabilidade de eventos e suporte à tomada de decisão.*

[Funcionalidades](#funcionalidades) · [Demonstração](#demonstração) · [Instalação](#instalação-local) · [Arquitetura](#arquitetura-e-tecnologias) · [Deploy](#deploy-na-vercel)

</div>

---

## Sobre o projeto

O **IndusTrack Production** é um protótipo independente desenvolvido para o desafio **Monitoramento Inteligente e Automação do Acompanhamento da Produção Industrial**, da Vitau Automation.

A solução centraliza informações operacionais de equipamentos, automatiza a identificação de ocorrências e transforma eventos de produção em indicadores que auxiliam gestores e operadores na tomada de decisão.

O ambiente simulado representa uma planta com **12 máquinas**, distribuídas entre **Usinagem, Conformação e Montagem**, com turno inicial das 06h às 14h de 28/11/2026.

## Funcionalidades

| Módulo | Descrição |
| --- | --- |
| Visão geral | Indicadores de utilização, distribuição de estados e comparação entre setores. |
| Monitoramento | Acompanhamento dos estados operacionais e da comunicação dos equipamentos. |
| Simulador | Controle do relógio, cenários automatizados e transições por máquina. |
| Gestão de máquinas | Cadastro, edição, transferência e desativação de equipamentos. |
| Histórico | Rastreabilidade de eventos, motivos, origens e durações. |
| Alertas | Detecção automática, reconhecimento e resolução de ocorrências. |
| Relatórios | Consolidação de indicadores por período e exportação CSV. |
| Acesso demonstrativo | Navegação por quatro perfis de usuário. |

## Modos de execução

| Modo | Persistência | Finalidade |
| --- | --- | --- |
| HTML independente | `sessionStorage` | Apresentação offline, sem instalação. |
| Web demonstrativo | `sessionStorage` | Apresentação hospedada na Vercel. |
| API local | SQLite | Desenvolvimento e validação da persistência. |

## Demonstração

Extraia o ZIP e abra **Abrir-demonstracao.html** no Chrome, Edge ou Firefox com armazenamento de sessão habilitado. O arquivo reúne a aplicação, os estilos e os dados iniciais. Funciona sem internet. A versão navegável hospedada utiliza os mesmos componentes.

### Credenciais de acesso

Entre com **admin@industrack.demo** e uma senha fictícia de sua escolha. O administrador acessa todas as telas. O formulário descarta a senha e grava só o e-mail e o perfil em `sessionStorage`.

| E-mail | Perfil | Navegação |
|---|---|---|
| admin@industrack.demo | Administrador | Todos os módulos e gestão do cadastro |
| gestor@industrack.demo | Gestor | Visão geral, monitoramento, histórico, alertas e relatórios |
| operador@industrack.demo | Operador | Monitoramento, consulta de máquinas, histórico e simulador |
| Outro e-mail válido | Visitante Demo | Visão geral, monitoramento, histórico, alertas, relatórios e simulador |

As permissões servem à apresentação. No modo local, vincule o serviço ao loopback e use apenas dados fictícios.

### Roteiro de um minuto

1. Abra **Visão geral** e observe os indicadores do turno. A planta começa pausada. Os filtros de setor e período atualizam os gráficos e os totais.
2. Abra **Simulador → Executar cenário → Iniciar cenário**. A confirmação repõe a planta inicial, inclusive seu cadastro e histórico. Em 1×, um segundo real equivale a um minuto simulado.
3. Em **14h02**, o torno US-001 entra em parada. Em **14h04**, o centro de usinagem US-002 entra em setup. Em **14h07**, a parada completa cinco minutos e gera um alerta. A sequência pausa automaticamente em **14h14**.
4. Abra **Alertas**, reconheça a ocorrência do torno e consulte **Histórico de eventos**. Filtre a máquina US-001 e o estado Parada. O evento mostra origem, motivo e duração.
5. Volte ao simulador, selecione US-001 e clique em **Retornar à produção**. O evento de parada é encerrado e o alerta de parada é resolvido. Em **Relatórios**, exporte o CSV do período.

Para explorar livremente, use **Iniciar**, **Pausar**, a velocidade de 1×, 4× ou 12× e os comandos por máquina. **Interromper comunicação** altera o sinal do posto. O estado operacional exibido permanece como a última informação conhecida.

## Instalação local

Requisitos sugeridos: Python 3.11+ e Node.js 22.12+ com npm. Abra dois terminais a partir da pasta extraída.

**Terminal 1 — API**
```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Em PowerShell, ative o ambiente com `.\.venv\Scripts\Activate.ps1`. A API cria `backend/industrack.sqlite3` ao iniciar. Para escolher outro caminho, defina `INDUSTRACK_DB` antes de iniciar. A inicialização manual, também idempotente, é `python seed.py` dentro de `backend/`.

**Terminal 2 — interface**
```bash
cd frontend
npm ci
npm run dev
```

Abra **http://localhost:5173**. O Vite encaminha `/api` ao FastAPI. O modo de desenvolvimento usa a API por padrão. Para desenvolver o modo de sessão, crie `frontend/.env.local` com `VITE_DATA_MODE=demo` e reinicie o Vite. O arquivo `.env.example` documenta a seleção do adaptador.

**Conferir o build da demonstração**
```bash
cd frontend
npm ci
npm run build
npm run preview
```

Abra **http://localhost:4173**. A produção escolhe o modo demonstrativo por padrão. Remova overrides locais de `VITE_DATA_MODE=api` ao gerar o build para apresentação. Para regenerar o HTML independente, execute `node scripts/offline.mjs` após o build, dentro de `frontend/`.

## Deploy na Vercel

Importe este projeto em um **projeto novo** da sua conta ou execute `npx vercel --prod` na raiz extraída e selecione um projeto novo. Mantenha a raiz onde está `vercel.json`. O arquivo já configura instalação, build, assets, fallback da SPA e a função Python. O modo publicado funciona com `VITE_DATA_MODE=demo` ou com a variável ausente.

| Configuração | Valor |
|---|---|
| Root Directory | Raiz do projeto |
| Install Command | npm ci --prefix frontend |
| Build Command | npm run build --prefix frontend |
| Output Directory | frontend/dist |
| Dados da demonstração | sessionStorage da aba |
| Verificação após publicar | Recarregar /monitoramento após login e consultar /api/health |

A função ASGI de `api/index.py` expõe saúde e planta inicial, sem gravar arquivos. O frontend demonstrativo funciona independentemente dela. A API local oferece o contrato de leitura e comandos com SQLite. A publicação em produção ainda precisa ser confirmada na conta de destino.

## Arquitetura e tecnologias

A organização segue uma abordagem MVC adaptada a uma SPA: modelos de domínio e persistência no backend, controllers HTTP e views React. A camada de serviços concentra as regras de negócio e separa os adaptadores de dados.

```mermaid
flowchart TD
    U[Interface React] --> R[Repository]
    R --> D[Motor demonstrativo]
    D --> S[sessionStorage]
    R --> A[API FastAPI local]
    A --> C[Controllers e schemas]
    C --> B[Serviços de domínio]
    B --> M[Models e SQLAlchemy]
    M --> DB[(SQLite)]
```

### Estrutura do projeto

| Caminho | Responsabilidade |
|---|---|
| frontend/src/pages e components | Login, visão geral, monitoramento, simulador, gestão de máquinas, histórico, alertas e relatórios |
| frontend/src/components/ui | Botão no padrão shadcn/ui com Radix Slot e variantes |
| frontend/src/styles | Tokens de cores, navegação responsiva e componentes visuais |
| frontend/src/services/repository.ts | Escolha centralizada entre api.ts e demo.ts |
| frontend/src/services/metrics.ts | Recorte temporal e cálculo dos indicadores |
| frontend/src/services/engine.ts | Aplicação das regras na sessão do navegador |
| backend/app/models | Sector, ProductionLine, Machine, OperationalEvent, Alert e SimulationSession |
| backend/app/controllers e schemas | Endpoints FastAPI e validação Pydantic |
| backend/app/services | Motor da simulação e transações SQLAlchemy |
| shared/ | Histórico inicial, setores, máquinas, limites e sequência compartilhados pelos dois motores |
| api/ e vercel.json | Função sem estado e configuração da publicação |
| backend/tests, frontend/tests e tests/ | Testes unitários, integração, paridade e navegador |

A interface utiliza React, TypeScript, Vite, Tailwind, componentes shadcn/ui, Lucide, Recharts e React Router. A referência visual foi a [demonstração IndusTrack de gestão de manutenção](https://industrack-demo.vercel.app). A aplicação reaproveita o símbolo Factory, a tipografia Inter com fallback de sistema, o azul #2563EB, a sidebar azul-marinho, as superfícies claras e os cards arredondados. O desenho da planta e as telas de produção foram criados para este desafio.

### Contrato da API

| Método | Endpoint | Finalidade |
| --- | --- | --- |
| GET | `/api/health` | Verificação de saúde |
| GET | `/api/plant` | Consulta da planta |
| POST | `/api/commands` | Comandos operacionais no modo local |

`GET /api/plant` retorna setores, linhas, máquinas, eventos, alertas e relógio. `POST /api/commands` aplica comandos no modo local. Os tipos de comando, no esquema Pydantic, cobrem execução, velocidade, cenário, transições, comunicação, cadastro, desativação e reconhecimento de alertas. A leitura devolve o estado após avançar o relógio. No SQLite, uma transação serializada impede que polls simultâneos avancem o mesmo intervalo duas vezes. Um índice único parcial limita cada máquina a um evento aberto. O evento preserva o setor histórico, inclusive após transferência.

## Indicadores e alertas

Os tempos são minutos simulados. Eventos abertos terminam provisoriamente no instante de leitura. Para um intervalo, conte a interseção de cada evento com o período selecionado. A duração considerada é `max(0, min(fim, fimDoPeríodo) - max(início, inícioDoPeríodo))`.

- **Tempo monitorado** soma as durações em produção, parada, setup e ociosidade de todos os equipamentos filtrados. Doze postos observados por uma hora acumulam doze horas-máquina.
- **Utilização** divide o tempo em produção pelo tempo monitorado e multiplica por 100. A comparação entre setores usa a mesma fórmula ponderada pelo tempo.
- **Distribuição** divide os minutos de cada estado pelo tempo monitorado. Parada, setup e ociosidade são somados separadamente.
- **Contagem de máquinas e alertas ativos** representa o instante atual. Os demais indicadores do dashboard respeitam o período escolhido. No histórico, cada linha mostra a duração integral do evento. O relatório calcula o tempo dentro da janela.
- **Alertas** surgem após 5 minutos de parada, 18 de setup ou 20 de ociosidade, imediatamente após perda de comunicação ou ao cair abaixo de 65% de utilização em uma janela completa de 60 minutos. O reconhecimento registra a leitura do alerta. A resolução ocorre quando a condição termina. Os alertas são únicos por condição ativa e máquina.
- **Falhas de comunicação** mantêm a última condição operacional conhecida para contabilização. Os sensores automáticos retomam as transições após o restabelecimento. O total de utilização não representa OEE.

## Testes reproduzíveis

Na raiz, com o ambiente Python ativo e as dependências do frontend instaladas:

```bash
python -m pip install -r backend/requirements-dev.txt
(cd backend && python -m unittest discover -s tests -v)
npm test --prefix frontend
python tests/check_parity.py
npm run build --prefix frontend
```

Para os testes ponta a ponta, instale `playwright` no Python e execute `python -m playwright install chromium`. Inicie a prévia de produção na porta 4173. Execute `python tests/browser_smoke.py`. Para validar também o modo local, inicie a API com **um arquivo de teste separado** em `INDUSTRACK_DB` e o Vite na porta 5173. Execute `python tests/browser_smoke.py --local http://localhost:5173`. O teste restaura a planta ao iniciar o cenário.

## Limites da demonstração

A planta e suas datas são fictícias. Sensores industriais, integração com CLP, qualidade das peças e desempenho nominal estão fora deste protótipo. No modo demonstrativo, recarregar a mesma aba conserva os dados. Sair ou encerrar a sessão do navegador descarta as mudanças. A API local conserva dados após reiniciar o servidor.

O simulador avança na leitura ou no comando seguinte, com limite de recuperação de 30 segundos reais por intervalo sem consultas. Esse limite evita processar horas de eventos quando uma aba suspensa é reaberta. Para fins de apresentação, o modo local e o de sessão carregam a planta completa na memória. O histórico no navegador fica sujeito à cota de armazenamento da aba.

### Verificações executadas nesta entrega

O build Vite e a checagem TypeScript passaram. Oito testes de backend e seis testes de frontend passaram. Os dois motores produziram snapshots idênticos após 104 passos. Os testes com Chromium percorreram a interface nos modos SQLite e demonstração, em larguras de 1440 e 390 px. Também verificaram navegação dos quatro perfis, CRUD, filtros, reconhecimento de alertas, CSV, recarga e saída. O HTML independente foi aberto a partir do sistema de arquivos e completou o cenário até 14h14. Os endpoints da função sem estado foram verificados com cliente ASGI local. O ambiente hospedado na Vercel permanece sem validação.
acc

## Roadmap proposto

- [ ] Autenticação real e autorização no servidor.
- [ ] Banco de dados persistente para o ambiente hospedado.
- [ ] Integração com sensores industriais e CLPs.
- [ ] Indicadores de qualidade e desempenho para cálculo de OEE.
- [ ] Validação do deploy e observabilidade em produção.

> As etapas acima são propostas de evolução, não funcionalidades implementadas.

---

<div align="center">

**IndusTrack Production** · Tecnologia aplicada à gestão da produção industrial.

</div>
