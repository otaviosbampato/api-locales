# Spec: Rolês API

Especificação funcional da API. As regras de negócio (RN-01 a RN-07) são normativas: campos, limites e validações só mudam com revisão desta spec. O contrato HTTP detalhado está em [openapi.yaml](openapi.yaml).

## 1. Visão

Catálogo público de locais com pegada de natureza, do parque do bairro à trilha. Um cliente da API cadastra, consulta, edita e exclui locais, e consulta as condições do tempo antes de sair.

### Princípios

1. **Tudo público.** Não há conteúdo privado nem papéis nesta versão. Autenticação é opcional.
2. **Entrada não confiável.** Todo texto recebido é validado, limitado e tratado como dado.
3. **Respeito às APIs externas.** Atribuição e tratamento de falhas do provedor são requisitos.
4. **Determinismo.** As mesmas entradas produzem o mesmo resultado de validação e de verificação de duplicidade.

## 2. Vocabulário

- **Local:** lugar com pegada de natureza, em ambiente natural ou urbano.
- **Ambiente:** `nature` (natureza) ou `urban` (urbano).
- **Previsão:** condições do tempo para a coordenada de um local, obtidas no [Open-Meteo](https://open-meteo.com/).

## 3. Regras de negócio

### RN-01: Cadastro (obrigatória)

Campos obrigatórios:

- `name`: texto não vazio, de 1 a 255 caracteres.
- `category`: uma das categorias da tabela abaixo.
- `environment`: `nature` ou `urban`, compatível com a categoria.
- `description`: texto não vazio, de 1 a 200 caracteres.
- `lat`: número entre `-90` e `90`.
- `lon`: número entre `-180` e `180`.

A coordenada é armazenada como GeoJSON `Point` com índice `2dsphere`. O local fica disponível imediatamente após o cadastro, sem moderação.

| Categoria          | Código             | Ambientes permitidos |
| ------------------ | ------------------ | -------------------- |
| Trilha             | `trail`            | `nature`             |
| Cachoeira          | `waterfall`        | `nature`             |
| Pico               | `peak`             | `nature`             |
| Camping            | `camp_site`        | `nature`             |
| Mirante            | `viewpoint`        | `nature`, `urban`    |
| Praia              | `beach`            | `nature`, `urban`    |
| Reserva / proteção | `nature_reserve`   | `nature`, `urban`    |
| Lago / lagoa       | `lake`             | `nature`, `urban`    |
| Parque             | `park`             | `urban`              |
| Jardim botânico    | `botanical_garden` | `urban`              |

### RN-02: Consulta pública

- A listagem aceita `page` e `limit`. Valores ausentes ou inválidos assumem os padrões: `page=1`, `limit=10`.
- `limit` é limitado a `100`.
- Os registros são ordenados por `_id`, o que mantém a paginação estável.
- Um local pode ser consultado individualmente pelo seu identificador.

### RN-03: Duplicidade

O cadastro é recusado quando existe um local da **mesma categoria** a até `DUPLICATE_RADIUS_METERS` (padrão `100` m) cujo nome, depois de normalizado, é igual ao do novo local.

Normalização: remover acentos, converter para minúsculas e reduzir espaços consecutivos a um só.

- `Parque Ibirapuera` e `parque ibirapuera` são semelhantes.
- `Parque do Ibirapuera` e `Parque Ibirapuera` são diferentes.

### RN-04: Edição

A edição substitui os campos editáveis e valida o payload com as mesmas regras da RN-01. O identificador do local é imutável.

### RN-05: Limite de uma edição por dia

Cada local pode ser editado no máximo uma vez por dia. O "dia" é o calendário **UTC**.

- A primeira edição registra `lastEditedAt`.
- Uma segunda edição no mesmo dia UTC é recusada com `409`.
- No dia UTC seguinte, uma nova edição é aceita.

A verificação é feita na própria atualização, em uma operação condicionada a `lastEditedAt`, e não em uma leitura prévia.

### RN-06: Exclusão

A exclusão é física (*hard delete*). Depois de excluído, o local não pode mais ser consultado pelo seu identificador.

### RN-07: Previsão do tempo

A previsão é consultada sob demanda no Open-Meteo Forecast, usando a coordenada do local. Campos retornados (diários):

- precipitação (`precipitation_sum`);
- temperatura máxima e mínima (`temperature_2m_max`, `temperature_2m_min`);
- nascer e pôr do sol (`sunrise`, `sunset`).

Requisitos:

- **Atribuição:** a resposta inclui `provider` e `attribution`. Os dados são licenciados sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Cache:** resultados são armazenados no MongoDB por coordenada arredondada a duas casas decimais, com TTL padrão de 1 hora (`WEATHER_CACHE_TTL_SECONDS`). A resposta indica `cached: true` quando vem do cache.
- **Falhas do provedor:**
  - `429` do provedor é repassado como `429`;
  - `5xx`, erro de rede, timeout (10 s), resposta não JSON ou fora do formato esperado resultam em `502`.

## 4. Cenário de referência

1. Ana não encontra o parque do bairro e o cadastra como `park` / `urban` (RN-01).
2. Bruno tenta cadastrar o mesmo parque, com nome semelhante, a 40 m. A API recusa por duplicidade (RN-03).
3. Carla lista os locais e consulta a ficha do parque (RN-02).
4. Ana corrige a descrição (RN-04). Uma segunda edição no mesmo dia é recusada (RN-05).
5. Ana consulta a previsão antes de sair (RN-07).
6. O parque fecha definitivamente e Ana o exclui (RN-06).

## 5. Fora do escopo

- Frontend, deploy e orquestração de containers.
- Papéis, OAuth e controle de dono do recurso.
- Moderação de locais, avaliações, notas e interações sociais.
- Geocodificação e busca por proximidade para o usuário final.
- Fotos, importação automática de dados externos e notificações.

## 6. Stack e decisões técnicas

| Camada     | Escolha                                | Motivo                                                        |
| ---------- | -------------------------------------- | ------------------------------------------------------------- |
| Linguagem  | TypeScript                             | Tipos nos contratos de serviço e controllers                  |
| Runtime    | Node.js 22 LTS                         | Versão fixada em `.nvmrc` e `engines`                         |
| HTTP       | NestJS sobre Express                   | Módulos, injeção de dependência e decorators de rota          |
| Banco      | MongoDB com Mongoose                   | Índice `2dsphere` e operador `$near` para duplicidade         |
| Validação  | Zod na entrada, Mongoose na persistência | Erros de contrato antes de tocar no banco                   |
| Clima      | Open-Meteo Forecast                    | Sem chave de API; uso não comercial; atribuição CC BY 4.0     |
| Testes     | `node --test` e `mongodb-memory-server` | Sem infraestrutura extra; banco efêmero por execução         |

## 7. Configuração

| Variável                    | Descrição                             | Padrão                          |
| --------------------------- | ------------------------------------- | ------------------------------- |
| `MONGODB_URI`               | URI de conexão com o MongoDB          | Obrigatória                     |
| `MONGODB_DB`                | Nome do banco de dados                | Obrigatória                     |
| `PORT`                      | Porta da API HTTP                     | `3333`                          |
| `DUPLICATE_RADIUS_METERS`   | Raio da verificação de duplicidade    | `100`                           |
| `OPEN_METEO_BASE_URL`       | URL base do Open-Meteo Forecast       | `https://api.open-meteo.com/v1` |
| `WEATHER_CACHE_TTL_SECONDS` | Validade do cache meteorológico       | `3600`                          |
