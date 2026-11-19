# Rolês — Escopo do Produto (MVP v2)

> **Documento de escopo do desafio**  
> **Versão:** 2.1 — 17/11/2026
> **Idioma deste documento:** Português (Brasil)  
> **Stack principal:** Node.js + TypeScript + MongoDB (somente backend nesta versão)  
> **Integrações externas:** [Open-Meteo](https://open-meteo.com/)  
> **Horizonte do desafio:** 1 semana
> **Data e horário de entrega:** 24/11/2026, 17h

---

## 0. Instruções obrigatórias

Este arquivo é a **fonte de escopo funcional e restrições do produto**.

1. Criar um **repositório privado no GitHub** para a entrega e adicionar os **instrutores como colaboradores**.
 simples.
2. As **regras de negócio (seção 2)** são normativas: campos, limites e validações não podem ser alterados sem aprovação explícita. A **RN-01 é obrigatória**; as demais são opcionais e devem ser implementadas **na ordem de prioridade** (RN-02 a RN-07).
3. Quebrar o trabalho em tarefas pequenas, verificáveis, com critérios de aceite e dependências explícitas.
4. Priorizar **MVP executável e incremental**. Não adicionar microsserviços, Kubernetes, Kafka, Redis, GraphQL ou frontend nesta versão. O uso de **containers (Docker / Docker Compose) é opcional**: o projeto deve poder ser executado sem eles, com a API e o MongoDB rodando diretamente na máquina (ou o MongoDB em serviço gerenciado).
5. Manter identificadores, caminhos, contratos, variáveis de ambiente, código e testes em **inglês**. Documentação funcional pode ser em português.
6. Não criar código fictício como se fosse funcional. Capacidade não pronta deve retornar erro explícito e ficar rastreável.
7. Testes automatizados são **opcionais** nesta fase; podem usar os testes nativos do Node.js ou frameworks opinionados. As ferramentas de análise estática da seção 4.1 são **sugeridas**, não obrigatórias.
8. Antes do design, conferir ambiguidades. Se não bloquearem a entrega, documentar a suposição e seguir com a opção mais

### 0.1 Vocabulário

- **Local:** lugar com pegada de natureza, em ambiente natural ou urbano (trilha, cachoeira, parque, jardim botânico etc.).
- **Ambiente:** classificação do local em `nature` (natureza) ou `urban` (urbano).
- **Cliente da API:** qualquer consumidor da API. A autenticação é **opcional** nesta versão (seção 3.2).
- **Previsão:** condições do tempo para a coordenada de um local, obtidas no [Open-Meteo](https://open-meteo.com/).

---

## 1. Visão e problema

### 1.1 Proposta

Construir uma **API de catálogo de locais** com pegada de natureza, tanto na trilha quanto no parque do bairro, como primeira etapa de uma futura rede social temática no modelo do Letterboxd. O cliente da API cadastra, consulta, edita e exclui locais e consulta as condições do tempo antes de sair.

### 1.2 Problema pedagógico

O desafio exercita competências centrais de backend:

- modelagem e **validação** de um recurso (CRUD) com regras de negócio;
- dado **geoespacial** (GeoJSON `Point`, índice `2dsphere`) e consulta por proximidade para detectar duplicidade;
- restrição temporal simples (limite de edições por dia);
- integração com **API externa com regras de uso** (atribuição, tratamento de falhas; cache como otimização opcional).

### 1.3 Objetivo do MVP

No mínimo, provar que o cliente da API consegue **cadastrar um local** (RN-01). Com as regras opcionais, completar o ciclo:

**cadastrar local → consultar locais → editar local → consultar condições do tempo → excluir local**, com regras auditáveis.

### 1.4 Princípios

1. **Tudo público nesta versão.** Não há conteúdo privado; a autenticação é opcional.
2. **Conteúdo do cliente é não confiável.** Todo texto é validado, limitado e tratado como dado.
3. **Respeito às APIs externas.** Atribuição e tratamento de falhas do provedor são requisitos; cache é otimização opcional.
4. **Determinismo.** Mesmas entradas geram o mesmo resultado de validação e de verificação de duplicidade.

---

## 2. Público, regras de negócio e cenários

### 2.1 Público e permissões

- **Cliente da API:** pode executar todas as operações disponíveis. A autenticação é opcional; se implementada, a leitura pública (RN-02) continua disponível sem autenticação. Não há papéis nem dono do recurso nesta versão.

### 2.2 Regras de negócio por prioridade

| Prioridade | Regra | Tipo |
|---|---|---|
| 1 | RN-01 — Cadastro | Obrigatória |
| 2 | RN-02 — Leitura pública | Opcional |
| 3 | RN-03 — Duplicidade | Opcional |
| 4 | RN-04 — Edição | Opcional |
| 5 | RN-05 — Limite | Opcional (depende da RN-04) |
| 6 | RN-06 — Exclusão | Opcional |
| 7 | RN-07 — Previsão | Opcional |

### 2.3 Locais (RN-01 a RN-06)

**RN-01 — Cadastro (obrigatória).** Campos obrigatórios: nome, categoria, ambiente, coordenada (`lat`, `lon`) e descrição curta. O ambiente deve ser compatível com a categoria, conforme a tabela abaixo. A coordenada é armazenada como **GeoJSON `Point`** com índice `2dsphere`. O local recebe um identificador interno e fica disponível imediatamente após o cadastro (não há moderação).

| Categoria | Código | Ambiente |
|---|---|---|
| 🥾 Trilha | `trail` | `nature` |
| 💧 Cachoeira | `waterfall` | `nature` |
| ⛰️ Pico | `peak` | `nature` |
| 🏕️ Camping | `camp_site` | `nature` |
| 👀 Mirante | `viewpoint` | `nature` ou `urban` |
| 🏖️ Praia | `beach` | `nature` ou `urban` |
| 🦜 Reserva / área de proteção | `nature_reserve` | `nature` ou `urban` |
| 🛶 Lago / lagoa | `lake` | `nature` ou `urban` |
| 🌳 Parque | `park` | `urban` |
| 🌺 Jardim botânico | `botanical_garden` | `urban` |

**RN-02 — Leitura pública.** Locais podem ser listados e consultados individualmente sem autenticação. Paginação e filtros ficam a critério do estudante.

**RN-03 — Duplicidade.** O cadastro é recusado se existir local da **mesma categoria a até 100 m** com nome semelhante. O critério de "nome semelhante" deve ser documentado pelo estudante.

**RN-04 — Edição.** O local pode ser editado. Os campos editáveis ficam a critério do estudante, desde que respeitem as validações da RN-01. O identificador do local é imutável.

**RN-05 — Limite.** Cada local pode ser editado no máximo **1 vez por dia**. Edições adicionais no mesmo dia são recusadas. O fuso horário usado para definir o "dia" deve ser documentado.

**RN-06 — Exclusão.** O local pode ser excluído. A estratégia fica a critério do estudante; recomenda-se a **exclusão física** (*hard delete*).

### 2.4 Condições do tempo (RN-07)

**RN-07 — Previsão.** A ficha do local oferece a previsão do **Open-Meteo Forecast** para a coordenada: precipitação, temperatura, nascer e pôr do sol. A consulta é feita sob demanda pela API. Opcionalmente, como otimização, pode haver cache no MongoDB com **TTL de 1 h** por coordenada arredondada (2 casas decimais).

### 2.5 Cenário narrativo completo

1. Ana não encontra o parque do bairro e o cadastra como `park` / `urban`; o local fica disponível imediatamente (RN-01).
2. Bruno tenta cadastrar o mesmo parque, com nome parecido, a 40 m de distância; a API recusa o cadastro por duplicidade (RN-03).
3. Carla lista os locais e consulta a ficha do parque (RN-02).
4. Ana corrige a descrição do parque (RN-04); uma segunda edição no mesmo dia é recusada (RN-05).
5. No fim de semana, Ana consulta a previsão do tempo do parque antes de sair (RN-07).
6. O parque é fechado definitivamente e Ana o exclui (RN-06).

---

## 3. Limites do MVP e prioridades

### 3.1 P0 — obrigatório

- API HTTP REST em **Node.js**, documentada em OpenAPI, sem frontend.
- RN-01 — Cadastro.
- Repositório privado no GitHub com os instrutores como colaboradores (instrução 0.8).
- README reproduzível **sem depender de containers**: pré-requisitos, instalação do MongoDB (local ou serviço gerenciado), variáveis de ambiente (`.env.example`) e comandos para executar a API.

### 3.2 P1 — se houver capacidade (na ordem)

1. RN-02 — Leitura pública.
2. RN-03 — Duplicidade.
3. RN-04 — Edição.
4. RN-05 — Limite.
5. RN-06 — Exclusão.
6. RN-07 — Previsão, com atribuição do [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) e tratamento de `429`/`5xx` do provedor; cache como otimização opcional.

Itens complementares sugeridos:

- Seed de dados para demonstração.
- Autenticação.
- Testes automatizados.
- Containers (Docker / Docker Compose) para o ambiente local.
- Análise estática (seção 4.1).

### 3.3 Fora do escopo desta versão

- Frontend de qualquer tipo.
- Orquestração de containers (ex.: Kubernetes).
- Papéis, OAuth e controle de dono do recurso.
- Moderação de locais.
- Rolês, notas, reviews, nota bayesiana, dificuldade da comunidade e contadores.
- Interações sociais: seguir, feed, curtir, comentar, marcar amigos e perfil.
- Selos (Passaporte), níveis e XP.
- Alerta de cabeça d'água.
- Geocodificação (enriquecimento de endereço e busca por região) e busca por proximidade.
- Worker e fila de jobs.
- Fotos, IA, denúncia de conteúdo e notificações.
- Importação automática de locais do OpenStreetMap (Overpass).
- "Quero ir", listas e desafios.
- GPX e cálculos de distância, elevação ou dificuldade.
- Perfis privados e controle de visibilidade.
- Restrição geográfica.
- Deploy.

---

## 4. Stack técnica e decisões obrigatórias

| Camada | Escolha | Observações |
|---|---|---|
| Linguagem | **TypeScript** | — |
| Runtime | **Node.js 22 LTS ou LTS suportada no momento da implementação** | Fixar versão no repositório |
| Gerenciador de pacotes | **npm** | Projeto único, sem workspaces |
| Backend | Framework HTTP à escolha do estudante | REST; validação de payload; OpenAPI/Swagger |
| Banco principal | **MongoDB** | Locais e cache opcional da previsão; índice `2dsphere`; instalação local ou serviço gerenciado; container opcional |
| Acesso ao banco | Driver MongoDB oficial; validação por Zod | ODM opcional |
| Clima | **Open-Meteo Forecast** | Sem chave; uso não comercial; atribuição CC BY 4.0. Otimização opcional: cache com TTL |

### 4.1 Análise estática (sugestão)

| Camada | Escolha | Observações |
|---|---|---|
| Lint/formatação | **ESLint + Prettier** | Typecheck separado |
| SAST | **Semgrep** | Regras e exceções versionadas |
| Secrets | **Gitleaks** | Nenhum segredo no repositório |
| Dependências | **OSV-Scanner** e auditoria do gerenciador | Sem dependências críticas não justificadas |

As ferramentas podem ser executadas localmente ou, opcionalmente, em GitHub Actions.

### 4.2 Variáveis de ambiente esperadas

```dotenv
# Aplicação
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=roles

# Open-Meteo
OPEN_METEO_BASE_URL=https://api.open-meteo.com/v1
# Opcional: usado apenas se o cache for implementado
WEATHER_CACHE_TTL_SECONDS=3600

# Regras de negócio
DUPLICATE_RADIUS_METERS=100
```
