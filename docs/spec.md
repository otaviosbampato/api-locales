# Spec: Rolês API

Especificação funcional da API, revisada após a implementação. As regras RN-01 a RN-07 são normativas: campos, limites e validações só mudam com revisão desta spec. O contrato HTTP detalhado está em [openapi.yaml](openapi.yaml). Em caso de divergência, esta spec define o comportamento esperado e o contrato deve ser corrigido.

## 0. Status

| Regra | Descrição                        | Prioridade    | Status       | Testes                             |
| ----- | -------------------------------- | ------------- | ------------ | ---------------------------------- |
| RN-01 | Cadastro                         | Obrigatória   | Implementada | [rn01](../tests/rn01.test.js)      |
| RN-02 | Consulta pública                 | Opcional      | Implementada | [rn02](../tests/rn02.test.js)      |
| RN-03 | Duplicidade                      | Opcional      | Implementada | [rn03](../tests/rn03.test.js)      |
| RN-04 | Edição                           | Opcional      | Implementada | [rn04](../tests/rn04.test.js)      |
| RN-05 | Limite de uma edição por dia     | Opcional      | Implementada | [rn05](../tests/rn05.test.js)      |
| RN-06 | Exclusão                         | Opcional      | Implementada | [rn06](../tests/rn06.test.js)      |
| RN-07 | Previsão do tempo                | Opcional      | Implementada | [rn07](../tests/rn07.test.js)      |

## 1. Visão e princípios

Catálogo público de locais com pegada de natureza, do parque do bairro à trilha. Um cliente da API cadastra, consulta, edita e exclui locais, e consulta as condições do tempo antes de sair.

1. **Tudo público.** Não há conteúdo privado nem papéis nesta versão. Autenticação não existe.
2. **Entrada não confiável.** Todo dado recebido é validado e tratado como dado, nunca como instrução.
3. **Respeito às APIs externas.** Atribuição e tratamento de falhas do provedor são requisitos, não otimizações.
4. **Determinismo.** As mesmas entradas produzem o mesmo resultado de validação e de verificação de duplicidade.

## 2. Glossário

- **Local:** lugar com pegada de natureza, em ambiente natural ou urbano.
- **Ambiente:** `nature` (natureza) ou `urban` (urbano).
- **Dia UTC:** intervalo de 00:00:00 a 23:59:59,999 no horário universal coordenado. É a unidade de tempo da RN-05.
- **Coordenada arredondada:** latitude e longitude com duas casas decimais. Serve de chave do cache meteorológico e tem precisão aproximada de 1 km.
- **Hard delete:** remoção definitiva do documento, sem marcação de exclusão.
- **Previsão:** condições do tempo para a coordenada de um local, obtidas no [Open-Meteo](https://open-meteo.com/).

## 3. Público e permissões

- **Cliente da API:** pode executar todas as operações. Não há autenticação nesta versão.
- Não há papéis nem dono do recurso. Qualquer cliente pode editar ou excluir qualquer local.

## 4. Regras de negócio

### RN-01: Cadastro (obrigatória)

Campos obrigatórios:

- `name`: texto de 1 a 255 caracteres, após remover espaços das extremidades.
- `category`: uma das categorias da tabela abaixo.
- `environment`: `nature` ou `urban`, compatível com a categoria.
- `description`: texto de 1 a 200 caracteres, após remover espaços das extremidades.
- `lat`: número finito entre `-90` e `90`, inclusive.
- `lon`: número finito entre `-180` e `180`, inclusive.

Comportamento:

- Texto composto só de espaços é rejeitado.
- `lat` e `lon` como strings são rejeitados.
- Campos fora do contrato são rejeitados. Não há campos extras silenciosamente aceitos.
- Sucesso: `201` com o local criado e `lastEditedAt` nulo.
- A coordenada é armazenada como GeoJSON `Point` com índice `2dsphere`.
- O local fica disponível imediatamente, sem moderação.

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

Listagem (`GET /locales`):

- `page`: inteiro maior ou igual a 1. Padrão `1`.
- `limit`: inteiro maior ou igual a 1. Padrão `10`. Valores acima de `100` são reduzidos para `100`.
- Valores ausentes, não numéricos, zero, negativos ou fracionários assumem o padrão. Paginação inválida não gera erro `400`.
- Página além do fim retorna `200` com `data` vazio.
- Ordenação por `_id` ascendente, o que mantém a paginação estável.

Consulta individual (`GET /locales/{id}`):

- `200` com o local.
- `400` se o identificador não for um ObjectId válido.
- `404` se o local não existir.

### RN-03: Duplicidade

O cadastro é recusado quando existe um local da **mesma categoria**, a até `DUPLICATE_RADIUS_METERS` (padrão `100` m), cujo nome normalizado é igual ao do novo local. Resposta: `409`.

Normalização do nome: decompor em NFD, remover marcas de acento, converter para minúsculas, remover espaços das extremidades e reduzir sequências de espaços a um só.

- `Parque Ibirapuera` e `parque ibirapuera` são semelhantes.
- `Parque do Ibirapuera` e `Parque Ibirapuera` são diferentes.
- Locais de outra categoria com o mesmo nome são permitidos.

A verificação ocorre antes da gravação e não é atômica (ver seção 10). Esta regra se aplica ao cadastro. A edição não a aplica nesta versão (ver seção 10).

### RN-04: Edição

- `PUT /locales/{id}` substitui os campos editáveis (`name`, `category`, `environment`, `description`, `lat`, `lon`). O payload deve conter todos eles e seguir as validações da RN-01.
- O identificador é imutável.
- Sucesso: `200` com o local atualizado e `lastEditedAt` preenchido.

Ordem de verificação:

1. Identificador malformado: `400`.
2. Payload inválido: `400`.
3. Local inexistente: `404`.
4. Limite diário atingido (RN-05): `409`.

### RN-05: Limite de uma edição por dia

- Cada local pode ser editado no máximo uma vez por dia UTC.
- A primeira edição sempre é aceita.
- Uma segunda edição no mesmo dia UTC é recusada com `409` e a mensagem `Locale was already edited today!`.
- No dia UTC seguinte, a edição é aceita novamente.
- O payload é validado antes do limite. Um payload inválido retorna `400`, mesmo que o limite já tenha sido atingido.
- Duas edições simultâneas no mesmo dia: apenas uma é aceita. A verificação faz parte da própria atualização, condicionada a `lastEditedAt`, e não depende de uma leitura prévia.
- Não há histórico de edições. Só a data da última edição é mantida.

### RN-06: Exclusão

- `DELETE /locales/{id}` remove o documento e responde `204` sem corpo.
- Local inexistente: `404`. Identificador malformado: `400`.
- A exclusão não remove entradas do cache meteorológico, que são indexadas por coordenada e não por local.
- Não há lixeira nem restauração.

### RN-07: Previsão do tempo

Fluxo de `GET /locales/{id}/forecast`:

1. Identificador validado (`400`) e local existente (`404`).
2. As coordenadas são arredondadas a duas casas decimais, formando a chave de cache.
3. Se existe uma entrada de cache não expirada, a resposta é devolvida com `cached: true`.
4. Caso contrário, o Open-Meteo é consultado com as coordenadas arredondadas, `timezone=auto` e os campos diários abaixo. Timeout de 10 s.
5. A resposta do provedor é validada: o objeto `daily` deve conter os cinco campos, cada um como array não vazio.
6. A resposta válida é gravada no cache com TTL e devolvida com `cached: false`.

Campos diários solicitados:

- precipitação (`precipitation_sum`);
- temperatura máxima e mínima (`temperature_2m_max`, `temperature_2m_min`);
- nascer e pôr do sol (`sunrise`, `sunset`), no fuso local da coordenada.

Formato da resposta: `provider` (`Open-Meteo`), `attribution`, os demais campos devolvidos pelo provedor (incluindo `daily`) e `cached`.

Atribuição: os dados são licenciados sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A atribuição faz parte da resposta.

Cache:

- TTL padrão de 1 hora (`WEATHER_CACHE_TTL_SECONDS`).
- Falha na leitura ou na escrita do cache não interrompe a resposta. Ela é registrada em log.

Erros do provedor:

| Situação do provedor                                    | Resposta da API | Mensagem                                       |
| ------------------------------------------------------- | --------------- | ---------------------------------------------- |
| `429`                                                   | `429`           | `Weather provider rate limit exceeded!`        |
| Erro de rede, timeout, `5xx` ou outro status não `2xx`  | `502`           | `Weather provider unavailable!`                |
| Corpo não JSON ou fora do formato esperado              | `502`           | `Weather provider returned invalid data!`      |

## 5. Modelo de dados

**Locale** (coleção `locales`)

| Campo          | Tipo                 | Observações                                              |
| -------------- | -------------------- | -------------------------------------------------------- |
| `_id`          | ObjectId             | Identificador gerado pelo MongoDB                        |
| `name`         | string               | Aparado; máximo 255 caracteres                           |
| `category`     | string (enum)        | Uma das 10 categorias da RN-01                           |
| `environment`  | string (enum)        | `nature` ou `urban`; validado contra a categoria         |
| `description`  | string               | Aparada; máximo 200 caracteres                           |
| `location`     | GeoJSON `Point`      | `coordinates` no formato `[longitude, latitude]`         |
| `lastEditedAt` | Date ou nulo         | Nulo até a primeira edição                               |

Índice: `location` com tipo `2dsphere`.

**WeatherCache** (coleção `weathercaches`)

| Campo            | Tipo         | Observações                                                  |
| ---------------- | ------------ | ------------------------------------------------------------ |
| `coordinatesKey` | string       | Formato `lat,lon` com duas casas decimais; único             |
| `latitude`       | number       | Coordenada arredondada                                       |
| `longitude`      | number       | Coordenada arredondada                                       |
| `payload`        | objeto       | Resposta completa do endpoint de previsão, sem o campo `cached` |
| `expiresAt`      | Date         | Momento de expiração                                         |

Índices: `coordinatesKey` único; `expiresAt` com TTL (`expireAfterSeconds: 0`). O MongoDB remove documentos expirados em segundo plano, por isso as leituras também filtram por `expiresAt` maior que o instante atual.

## 6. Contrato da API

| Método   | Caminho                  | Sucesso | Descrição                    |
| -------- | ------------------------ | ------- | ---------------------------- |
| `POST`   | `/locales`               | `201`   | Cadastra um local (RN-01, RN-03) |
| `GET`    | `/locales`               | `200`   | Lista locais paginados (RN-02) |
| `GET`    | `/locales/{id}`          | `200`   | Consulta um local (RN-02)    |
| `PUT`    | `/locales/{id}`          | `200`   | Atualiza um local (RN-04, RN-05) |
| `DELETE` | `/locales/{id}`          | `204`   | Exclui um local (RN-06)      |
| `GET`    | `/locales/{id}/forecast` | `200`   | Previsão do tempo (RN-07)    |

Formato de erro: corpo JSON `{ "error": "<mensagem>" }`, com status HTTP correspondente. As mensagens são fixas e não identificam o campo inválido. Essa é uma escolha de simplicidade que pode ser revisada (ver seção 10).

Formato da listagem:

```json
{
  "data": [],
  "page": 1,
  "limit": 10,
  "total": 0,
  "totalPages": 0
}
```

`totalPages` é `ceil(total / limit)`, portanto `0` quando não há locais.

## 7. Requisitos não funcionais

- **Validação antes do banco.** Identificadores e payloads são validados antes de qualquer consulta ao MongoDB.
- **Desempenho.** Não há metas formais de latência. A verificação de duplicidade usa o índice `2dsphere`. A listagem é ordenada por `_id`.
- **Dependências externas.** Timeout de 10 s para o Open-Meteo. Indisponibilidade do MongoDB resulta em `500`, sem fallback.
- **Segurança.** Sem autenticação. Sem CORS configurado. Sem limitação de taxa própria. O limite de tamanho do corpo é o padrão do body parser. Segredos entram apenas por variável de ambiente, e o `.env` fica fora do controle de versão.
- **Observabilidade.** Logs pelo Logger do NestJS: `warn` para falhas de cache e `error` para falhas do provedor e erros internos. Não há métricas nem tracing.
- **Configuração.** Variáveis numéricas inválidas assumem o padrão sem aviso (ver seção 10).
- **Compatibilidade.** Node.js 22. MongoDB com suporte a índices `2dsphere` e TTL.

## 8. Cenário de referência

1. Ana não encontra o parque do bairro e o cadastra como `park` / `urban` (RN-01).
2. Bruno tenta cadastrar o mesmo parque, com nome semelhante, a 40 m. A API recusa por duplicidade (RN-03).
3. Carla lista os locais e consulta a ficha do parque (RN-02).
4. Ana corrige a descrição (RN-04). Uma segunda edição no mesmo dia é recusada (RN-05).
5. Ana consulta a previsão antes de sair (RN-07).
6. O parque fecha definitivamente e Ana o exclui (RN-06).

## 9. Fora do escopo

- Frontend, deploy e orquestração de containers.
- Autenticação, papéis, OAuth e controle de dono do recurso.
- Moderação de locais, avaliações, notas e interações sociais.
- Geocodificação e busca por proximidade para o usuário final.
- Fotos, importação automática de dados externos e notificações.
- Histórico de edições e auditoria.

## 10. Lacunas conhecidas e decisões em aberto

| #  | Tema                       | Situação atual                                                                 | Decisão necessária                                                                 |
| -- | -------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| 1  | Duplicidade na edição      | A edição (RN-04) não verifica duplicidade. Um `PUT` pode criar um par de locais que o cadastro recusaria. | Aplicar a RN-03 também à edição, ignorando o próprio local, ou declarar a exceção. |
| 2  | Atomicidade da duplicidade | Verificação e gravação são etapas separadas. Requisições simultâneas podem burlar a checagem. | Aceitar o risco ou usar índice e transação.                                        |
| 3  | Cache por coordenada       | A previsão é válida para o ponto arredondado, a cerca de 1 km da coordenada exata. | Aceito como trade-off. Revisar se a precisão for requisito.                        |
| 4  | Configuração               | Variáveis inválidas assumem o padrão silenciosamente.                          | Falhar na inicialização quando o valor for inválido.                               |
| 5  | Borda da API               | Sem autenticação, CORS nem limitação de taxa.                                  | Aceitável para demonstração. Necessário antes de exposição pública.                |
| 6  | Metas não formais          | Não há SLO de latência nem de disponibilidade.                                 | Definir metas quando houver carga real.                                            |
| 7  | Mensagens de erro          | `Validation error` não informa o campo com problema.                           | Retornar detalhes por campo, se a API for consumida por clientes externos.         |

## 11. Estratégia de verificação

- Cada regra tem uma suíte de testes em `tests/` (`node --test`), com MongoDB em memória. São 28 testes.
- Uma regra é considerada aceita quando seus testes passam e o comportamento está descrito no contrato OpenAPI.
- Mudanças de comportamento atualizam esta spec, o `openapi.yaml` e os testes no mesmo commit.
- Não há testes de carga nem testes de contrato automatizados.

## 12. Stack e decisões técnicas

| Camada    | Escolha                                  | Motivo                                                        |
| --------- | ---------------------------------------- | ------------------------------------------------------------- |
| Linguagem | TypeScript                               | Tipos nos contratos de serviço e controllers                  |
| Runtime   | Node.js 22 LTS                           | Versão fixada em `.nvmrc` e em `engines`                      |
| HTTP      | NestJS sobre Express                     | Módulos, injeção de dependência e decorators de rota          |
| Banco     | MongoDB com Mongoose                     | Índice `2dsphere` e operador `$near` para duplicidade         |
| Validação | Zod na entrada, Mongoose na persistência | Erros de contrato são detectados antes de tocar no banco      |
| Clima     | Open-Meteo Forecast                      | Sem chave de API; uso não comercial; atribuição CC BY 4.0     |
| Testes    | `node --test` e `mongodb-memory-server`  | Sem infraestrutura extra; banco efêmero por execução          |

## 13. Configuração

| Variável                    | Descrição                          | Padrão                          |
| --------------------------- | ---------------------------------- | ------------------------------- |
| `MONGODB_URI`               | URI de conexão com o MongoDB       | Obrigatória                     |
| `MONGODB_DB`                | Nome do banco de dados             | Obrigatória                     |
| `PORT`                      | Porta da API HTTP                  | `3333`                          |
| `DUPLICATE_RADIUS_METERS`   | Raio da verificação de duplicidade | `100`                           |
| `OPEN_METEO_BASE_URL`       | URL base do Open-Meteo Forecast    | `https://api.open-meteo.com/v1` |
| `WEATHER_CACHE_TTL_SECONDS` | Validade do cache meteorológico    | `3600`                          |
