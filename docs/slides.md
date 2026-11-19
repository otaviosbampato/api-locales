---
marp: true
theme: default
paginate: true
lang: pt-BR
title: Desafio Rolês — Fase 1
---

<!-- _class: lead -->

# Rolês 🌿 📍

### Desafio de backend — Fase 1

Catálogo de locais com pegada de natureza

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Objetivo do desafio 🎯 🧭

Construir uma API REST para cadastrar locais e, se houver capacidade, completar o ciclo:

```text
cadastrar → consultar → editar → ver previsão → excluir
```

- **Mínimo obrigatório:** cadastro de um local válido (RN-01).
- **Sem frontend:** o produto desta fase é uma API documentada em OpenAPI.
- As regras opcionais são implementadas na ordem de prioridade definida.

---

<!-- _class: lead -->

# 1. Visão do produto 🌳 🗺️

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Um catálogo para sair de casa 🥾 🌱

Uma API pública de locais com pegada de natureza:

- da trilha e da cachoeira ao parque do bairro;
- clientes cadastram, consultam, editam e excluem locais;
- quem vai sair pode consultar as condições do tempo;
- catálogo para descobrir e consultar locais com pegada de natureza.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## O que vamos exercitar 🧠 🛠️

- Modelagem e validação de um recurso de API.
- Dados geoespaciais: GeoJSON `Point` e índice `2dsphere`.
- Verificação de duplicidade por categoria, nome e distância.
- Regra temporal para limitar edições.
- Integração externa com atribuição e tratamento de falhas; cache como otimização opcional.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Quatro princípios do MVP 🔎 🧱

- Tudo público; autenticação é opcional.
- Conteúdo recebido é dado não confiável: validar e limitar textos.
- Respeitar as APIs externas: atribuição e tratamento de falhas; cache é otimização opcional.
- Dadas as mesmas entradas, validações e duplicidade devem ser determinísticas.

---

<!-- _class: lead -->

# 2. Regras de negócio 📋 ✅

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Prioridade define o que entregar 🥇 🪜

| Ordem | Regra | Obrigatoriedade |
|---|---|---|
| 1 | RN-01 — Cadastro | Obrigatória |
| 2 | RN-02 — Leitura pública | Opcional |
| 3 | RN-03 — Duplicidade | Opcional |
| 4 | RN-04 — Edição | Opcional |
| 5 | RN-05 — Limite de edição | Opcional; depende da RN-04 |
| 6 | RN-06 — Exclusão | Opcional |
| 7 | RN-07 — Previsão | Opcional |

As regras são normativas: não altere campos, limites ou validações sem aprovação.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## RN-01: cadastro válido 📍 📝

Campos obrigatórios:

- nome e descrição curta;
- categoria e ambiente compatível;
- coordenadas `lat` e `lon`.

O local recebe identificador interno e fica disponível imediatamente, sem moderação.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Categoria e ambiente: natureza 🏞️ 🌿

| Categoria | Código | Ambiente |
|---|---|---|
| Trilha | `trail` | `nature` |
| Cachoeira | `waterfall` | `nature` |
| Pico | `peak` | `nature` |
| Camping | `camp_site` | `nature` |

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Categoria e ambiente: ambos possíveis 🌊 🏙️

| Categoria | Código | Ambiente |
|---|---|---|
| Mirante | `viewpoint` | `nature` ou `urban` |
| Praia | `beach` | `nature` ou `urban` |
| Reserva / área de proteção | `nature_reserve` | `nature` ou `urban` |
| Lago / lagoa | `lake` | `nature` ou `urban` |

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Categoria e ambiente: urbano 🌳 🏙️

| Categoria | Código | Ambiente |
|---|---|---|
| Parque | `park` | `urban` |
| Jardim botânico | `botanical_garden` | `urban` |

---

<!-- _footer: 'Fontes: [Escopo](./desafio-roles-fase-1.md) · [MongoDB: GeoJSON e consultas geoespaciais](https://www.mongodb.com/docs/manual/geospatial-queries/)' -->

## Coordenada vira GeoJSON Point 🌐 📌

```json
{
  "type": "Point",
  "coordinates": [-46.6333, -23.5505]
}
```

- A ordem é **longitude, latitude** (`lon`, `lat`).
- O campo geoespacial recebe índice `2dsphere`.
- O desafio pede `lat` e `lon` na entrada; converta para a ordem GeoJSON ao armazenar.

---

<!-- _footer: 'Fontes: [Escopo](./desafio-roles-fase-1.md) · [MongoDB: operador $near](https://www.mongodb.com/docs/manual/reference/operator/query/near/)' -->

## RN-02 e RN-03: leitura e duplicidade 🔍 📏

- **RN-02:** listar e consultar um local.
- **RN-03:** recusar cadastro da mesma categoria a até **100 m**, se o nome for semelhante.
- O critério de semelhança do nome deve ser documentado pelo estudante.
- Consulta por proximidade com GeoJSON usa índice geoespacial.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## RN-04 e RN-05: editar com limite ✏️ 🗓️

- Os campos editáveis ficam a escolha.
- A edição respeita as validações da RN-01.
- O identificador do local não muda.
- Cada local pode ser editado **no máximo uma vez por dia**.
- Documente o fuso horário usado para definir o dia.
- RN-05 só faz sentido se RN-04 estiver implementada.

---

<!-- _footer: 'Fontes: [Escopo](./desafio-roles-fase-1.md) · [MongoDB: TTL indexes](https://www.mongodb.com/docs/manual/core/index-ttl/) · [Open-Meteo: Forecast API](https://open-meteo.com/en/docs) · [Open-Meteo: licença](https://open-meteo.com/en/licence) · [Open-Meteo: termos](https://open-meteo.com/en/terms)' -->

## RN-06 e RN-07: excluir e consultar o tempo 🗑️ 🌦️

- **RN-06:** exclusão permitida; exclusão física (*hard delete*) é recomendada.
- **RN-07:** precipitação, temperatura, nascer e pôr do sol para a coordenada do local.
- Consulta sob demanda; atribuição Open-Meteo (CC BY 4.0); tratar falhas `429` e `5xx`.
- Otimização opcional: cache MongoDB por coordenada arredondada a **2 casas**, TTL de **1 h**.
- TTL define elegibilidade para remoção, não garante exclusão no segundo exato do vencimento.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Um cenário, várias regras 🎭 🌳

```text
Ana cadastra o parque (RN-01)
  → Bruno tenta repetir a 40 m (RN-03)
  → Carla consulta a ficha (RN-02)
  → Ana edita uma vez; a segunda edição do dia é recusada (RN-04/05)
  → Ana consulta a previsão (RN-07)
  → o parque fecha e é excluído (RN-06)
```

---

<!-- _class: lead -->

# 3. Limites e entrega 🚦 📦

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## P0: uma entrega executável 🧩 🚀

- API HTTP REST em Node.js, documentada em OpenAPI.
- RN-01 — cadastro de local.
- README reproduzível sem depender de containers.
- Instruções para MongoDB local ou gerenciado, `.env.example` e comandos de execução.
- Repositório GitHub privado; adicionar instrutores como colaboradores.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## P1: avançar na ordem 📈 🪜

1. RN-02 leitura pública.
2. RN-03 duplicidade.
3. RN-04 edição; depois RN-05 limite diário.
4. RN-06 exclusão.
5. RN-07 previsão, atribuição e falhas do provedor; cache opcional.

Seed, autenticação, testes, containers e análise estática são complementares.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Fora do escopo desta fase 🚫 🧭

- Frontend, deploy, Kubernetes e microsserviços.
- Docker Compose é opcional; a API deve funcionar sem containers.

---

<!-- _class: lead -->

# 4. Stack e critérios técnicos ⚙️ 🧰

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Stack obrigatória 🧱 🖥️

| Camada | Escolha |
|---|---|
| Linguagem | TypeScript |
| Runtime | Node.js 22 LTS ou LTS suportada; versão fixada no repositório |
| Pacotes | npm, projeto único sem workspaces |
| API | Framework à escolha; REST, validação e OpenAPI/Swagger |
| Banco | MongoDB; driver oficial; índice `2dsphere` |
| Validação | Zod; ODM é opcional |
| Clima | Open-Meteo Forecast; sem chave; uso não comercial; atribuição CC BY 4.0. Otimização opcional: cache com TTL |

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Testes são sugestões bem-vindas 🧪 ✅

- ESLint + Prettier; typecheck separado.
- Use testes nativos do Node.js ou frameworks opinionados.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Configuração via ambiente 🔐 🔌

```dotenv
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=roles
OPEN_METEO_BASE_URL=https://api.open-meteo.com/v1
WEATHER_CACHE_TTL_SECONDS=3600
DUPLICATE_RADIUS_METERS=100
```

Documente pré-requisitos, MongoDB, variáveis e comandos no README.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Tarefas pequenas e verificáveis ✅ 🧾

Quebre a implementação em tarefas que indiquem:

- resultado observável e critério de aceite;
- dependências entre tarefas;
- regra de negócio atendida;
- como executar e conferir a API.

Não apresente como funcional o que ainda não está pronto: retorne erro explícito e mantenha a pendência rastreável.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Checklist de entrega P0 📋 🏁

- [ ] Repositório privado e instrutores convidados.
- [ ] Versão do Node fixada; TypeScript; npm.
- [ ] API REST com OpenAPI e cadastro RN-01 validado.
- [ ] MongoDB local ou gerenciado.
- [ ] `.env.example` e README reproduzível.

---

<!-- _footer: 'Fonte: [Escopo](./desafio-roles-fase-1.md)' -->

## Antes de começar: confirme e documente 🔎 🗒️

- Não altere regras normativas sem aprovação explícita.
- Resolva ambiguidades; se não bloquearem, registre a suposição e siga.
- A autenticação, containers, testes e análise estática não são obrigatórios, mas muito bem-vindos.

---

<!-- _class: lead -->

# Dúvidas? 🌿 🙋

### [Escopo do desafio Rolês — Fase 1](./desafio-roles-fase-1.md)
