# Rolês API

API REST para um catálogo de locais ao ar livre (trilhas, cachoeiras, parques, mirantes), com validação geoespacial, regras de negócio explícitas e integração com previsão do tempo.

API feita como projeto pessoal com foco em modelagem, validação, testes e um processo de desenvolvimento guiado por especificação.

## Sumário

- [Visão geral](#visão-geral)
- [Destaques](#destaques)
- [Entregas](#entregas)
- [Processo de desenvolvimento](#processo-de-desenvolvimento)
- [Stack](#stack)
- [Instalação e configuração](#instalação-e-configuração)
- [Execução](#execução)
- [Testes](#testes)
- [API](#api)
- [Regras de negócio](#regras-de-negócio)
- [Decisões de design](#decisões-de-design)
- [Limitações e próximos passos](#limitações-e-próximos-passos)
- [Documentação](#documentação)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Autor](#autor)

## Visão geral

O serviço mantém um catálogo de locais como trilhas, cachoeiras, parques, mirantes e outros espaços naturais ou urbanos. Cada registro tem nome, categoria, ambiente, descrição e coordenadas geográficas, armazenadas como GeoJSON `Point`.

Além do cadastro e da manutenção, a API consulta a previsão do tempo de cada local no Open-Meteo, para que quem vai sair possa checar as condições antes.

Todas as operações estão disponíveis sem autenticação nesta versão.

## Destaques

- **Dados geoespaciais.** Coordenadas armazenadas como GeoJSON `Point` com índice `2dsphere`. A duplicidade é verificada por proximidade com `$near` no MongoDB.
- **Validação em camadas.** Zod valida o contrato HTTP. Mongoose valida a persistência. A compatibilidade entre categoria e ambiente é checada nas duas camadas.
- **Edição limitada de forma segura.** O limite de uma edição por dia é aplicado numa atualização condicionada (`findOneAndUpdate` com filtro em `lastEditedAt`), sem janela de corrida entre leitura e escrita.
- **Integração externa tolerante a falhas.** Timeout de 10 s, mapeamento de `429` e `5xx`, validação do payload do provedor, cache no MongoDB com TTL e atribuição CC BY 4.0.
- **Testes por regra de negócio.** Um arquivo de teste por regra (RN-01 a RN-07), 28 testes automatizados. O banco é um MongoDB em memória, sem infraestrutura externa.

## Processo de desenvolvimento

O projeto foi construído com **desenvolvimento guiado por especificação** (_spec-driven development_) e com apoio de **ferramentas de IA**, como o Claude Code.

1. **Especificação primeiro.** As regras estão numeradas e são normativas em [docs/spec.md](docs/spec.md): RN-01 a RN-07, com critérios explícitos para validação, duplicidade, edição, exclusão e previsão.
2. **Contrato antes do código.** Os endpoints, schemas e erros estão descritos em [docs/openapi.yaml](docs/openapi.yaml).
3. **Testes por regra.** Cada regra tem sua suíte em `tests/rnXX.test.js`, adicionada junto da implementação.
4. **IA como ferramenta de implementação.** A IA acelera a escrita de código. A especificação, os critérios de aceite e a revisão do resultado permanecem sob responsabilidade do desenvolvedor.

## Stack

- Node.js 22 e TypeScript
- NestJS (sobre Express)
- MongoDB com Mongoose
- Zod
- Open-Meteo Forecast
- Testes com `node --test` e `mongodb-memory-server`

## Instalação e configuração

Pré-requisitos:

- Node.js 22
- npm
- MongoDB local, em Docker ou no MongoDB Atlas

Instale as dependências exatamente conforme o lockfile:

```bash
npm ci
```

Crie o arquivo de ambiente a partir do modelo:

```bash
cp .env.example .env
```

| Variável                    | Descrição                          | Padrão                          |
| --------------------------- | ---------------------------------- | ------------------------------- |
| `MONGODB_URI`               | URI de conexão com o MongoDB       | Obrigatória                     |
| `MONGODB_DB`                | Nome do banco de dados             | Obrigatória                     |
| `PORT`                      | Porta da API HTTP                  | `3333`                          |
| `DUPLICATE_RADIUS_METERS`   | Raio da verificação de duplicidade | `100`                           |
| `OPEN_METEO_BASE_URL`       | URL base do Open-Meteo Forecast    | `https://api.open-meteo.com/v1` |
| `WEATHER_CACHE_TTL_SECONDS` | Validade do cache meteorológico    | `3600`                          |

Exemplo de configuração local:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/desafio-roles
MONGODB_DB=desafio-roles
PORT=3333
DUPLICATE_RADIUS_METERS=100
OPEN_METEO_BASE_URL=https://api.open-meteo.com/v1
WEATHER_CACHE_TTL_SECONDS=3600
```

Para usar MongoDB localmente:

```bash
# Linux
sudo systemctl start mongod

# macOS com Homebrew
brew services start mongodb-community

# Docker
docker run -d --name mongodb -p 27017:27017 mongo:latest
```

> [!TIP]
> Em ambiente gerenciado, utilize a URI fornecida pelo provedor. Não compartilhe credenciais nem arquivos `.env` em repositórios públicos.

## Execução

Para desenvolvimento, com recarregamento automático:

```bash
npm run dev
```

Para produção local, compile o projeto e inicie o servidor:

```bash
npm run build
npm start
```

A API ficará disponível em `http://localhost:3333` por padrão.

## Testes

```bash
npm test
```

Os testes usam um MongoDB em memória e não exigem uma instância configurada para executar a aplicação. O comando compila o projeto e executa `tests/*.test.js`. Na primeira execução, o `mongodb-memory-server` pode baixar um binário compatível com o MongoDB.

## API

| Método   | Endpoint                   | Descrição                    |
| -------- | -------------------------- | ---------------------------- |
| `POST`   | `/locales`                 | Cadastra um local            |
| `GET`    | `/locales?page=1&limit=10` | Lista locais paginados       |
| `GET`    | `/locales/{id}`            | Consulta um local            |
| `PUT`    | `/locales/{id}`            | Atualiza um local            |
| `DELETE` | `/locales/{id}`            | Exclui um local (`204`)      |
| `GET`    | `/locales/{id}/forecast`   | Consulta a previsão do tempo |

### Conteúdo de um local

```json
{
  "name": "Parque Ibirapuera",
  "category": "park",
  "environment": "urban",
  "description": "Parque do bairro",
  "lat": -23.5874,
  "lon": -46.6576
}
```

Os campos `lat` e `lon` são recebidos separadamente pelo contrato HTTP e armazenados no MongoDB como coordenadas GeoJSON:

```json
{
  "type": "Point",
  "coordinates": [-46.6576, -23.5874]
}
```

No GeoJSON, a ordem é `[longitude, latitude]`. A conversão na gravação evita o erro comum de coordenadas invertidas.

### Exemplos

Cadastrar um local:

```bash
curl -X POST http://localhost:3333/locales \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Parque Ibirapuera",
    "category": "park",
    "environment": "urban",
    "description": "Parque do bairro",
    "lat": -23.5874,
    "lon": -46.6576
  }'
```

Resposta (`201`):

```json
{
  "_id": "6b044af40ffca8b2224f1034",
  "name": "Parque Ibirapuera",
  "category": "park",
  "environment": "urban",
  "description": "Parque do bairro",
  "location": {
    "type": "Point",
    "coordinates": [-46.6576, -23.5874]
  },
  "lastEditedAt": null,
  "__v": 0
}
```

Listar locais:

```bash
curl "http://localhost:3333/locales?page=1&limit=10"
```

Consultar um local:

```bash
curl http://localhost:3333/locales/6b044af40ffca8b2224f1034
```

Atualizar um local:

```bash
curl -X PUT http://localhost:3333/locales/6b044af40ffca8b2224f1034 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Parque Ibirapuera",
    "category": "park",
    "environment": "urban",
    "description": "Parque do bairro atualizado",
    "lat": -23.5874,
    "lon": -46.6576
  }'
```

Excluir um local:

```bash
curl -i -X DELETE http://localhost:3333/locales/6b044af40ffca8b2224f1034
```

Consultar a previsão:

```bash
curl http://localhost:3333/locales/6b044af40ffca8b2224f1034/forecast
```

Exemplo simplificado da resposta:

```json
{
  "provider": "Open-Meteo",
  "attribution": "Data by Open-Meteo.com, licensed under CC BY 4.0",
  "daily": {
    "time": ["2026-11-24"],
    "precipitation_sum": [2.1],
    "temperature_2m_max": [27.4],
    "temperature_2m_min": [18.2],
    "sunrise": ["2026-11-24T05:32"],
    "sunset": ["2026-11-24T18:42"]
  },
  "cached": false
}
```

### Erros

| Status | Mensagem                                  | Causa                                                       | Solução                                 |
| ------ | ----------------------------------------- | ----------------------------------------------------------- | --------------------------------------- |
| `400`  | `Validation error`                        | Campo ausente, inválido ou fora do intervalo                | Verifique os tipos e limites dos campos |
| `400`  | `Invalid ID!`                             | O `_id` não é um ObjectId válido                            | Use um identificador retornado pela API |
| `404`  | `Locale not found!`                       | O local não existe ou foi excluído                          | Verifique o identificador               |
| `409`  | `Duplicate locale!`                       | Existe local próximo da mesma categoria com nome semelhante | Use outro nome ou coordenada            |
| `409`  | `Locale was already edited today!`        | O local já foi editado no dia UTC atual                     | Aguarde o próximo dia UTC               |
| `429`  | `Weather provider rate limit exceeded!`   | O Open-Meteo excedeu o limite de requisições                | Aguarde antes de tentar novamente       |
| `502`  | `Weather provider unavailable!`           | O Open-Meteo está indisponível ou devolveu erro             | Tente novamente mais tarde              |
| `502`  | `Weather provider returned invalid data!` | O Open-Meteo devolveu uma resposta fora do formato esperado | Tente novamente mais tarde              |
| `500`  | `Internal error`                          | Falha inesperada, como banco indisponível                   | Consulte os logs do servidor            |

## Regras de negócio

| Regra | Resumo                                                                 | Testes                             |
| ----- | ---------------------------------------------------------------------- | ---------------------------------- |
| RN-01 | Cadastro validado, com categoria compatível com o ambiente             | [rn01.test.js](tests/rn01.test.js) |
| RN-02 | Listagem paginada (máximo 100 por página) e consulta por ID            | [rn02.test.js](tests/rn02.test.js) |
| RN-03 | Recusa duplicidade: mesma categoria, até 100 m, nome normalizado igual | [rn03.test.js](tests/rn03.test.js) |
| RN-04 | Atualização com as mesmas validações do cadastro                       | [rn04.test.js](tests/rn04.test.js) |
| RN-05 | Uma edição por dia (calendário UTC)                                    | [rn05.test.js](tests/rn05.test.js) |
| RN-06 | Exclusão física                                                        | [rn06.test.js](tests/rn06.test.js) |
| RN-07 | Previsão do tempo com atribuição, cache e tratamento de falhas         | [rn07.test.js](tests/rn07.test.js) |

Resumo de cada regra:

- **RN-01 (cadastro).** `name` e `description` são textos não vazios, de 1 a 255 e 1 a 200 caracteres. `category` é uma das 10 categorias suportadas. `environment` é `nature` ou `urban`, compatível com a categoria. `lat` está entre `-90` e `90`, e `lon` entre `-180` e `180`.
- **RN-02 (consulta pública).** A listagem aceita `page` (padrão `1`) e `limit` (padrão `10`, máximo `100`). Os registros são ordenados por `_id`, o que mantém a paginação estável entre requisições.
- **RN-03 (duplicidade).** O cadastro é recusado quando existe um local da mesma categoria a até `DUPLICATE_RADIUS_METERS` com nome normalizado igual. A normalização remove acentos, converte para minúsculas e reduz espaços extras. `Parque Ibirapuera` e `parque ibirapuera` são semelhantes. `Parque do Ibirapuera` e `Parque Ibirapuera` são diferentes.
- **RN-04 (atualização).** A atualização exige os mesmos dados e validações do cadastro. O `_id` não é alterado.
- **RN-05 (limite diário).** Cada local pode ser editado uma vez por dia, usando o calendário UTC. A primeira edição registra `lastEditedAt`. Uma nova edição no mesmo dia UTC retorna `409`. O próximo dia UTC permite nova edição.
- **RN-06 (exclusão).** A exclusão é física (_hard delete_). Um local excluído não pode mais ser consultado pelo seu `_id`.
- **RN-07 (previsão).** A previsão é consultada sob demanda no Open-Meteo, usando a coordenada do local, e inclui precipitação diária, temperatura máxima e mínima, nascer e pôr do sol. O resultado é cacheado no MongoDB por coordenada arredondada a duas casas decimais, com TTL de uma hora. Os dados são usados sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), conforme a atribuição exigida pelo provedor.

A especificação completa, com os critérios de cada regra e os casos de borda, está em [docs/spec.md](docs/spec.md).

## Decisões de design

- **Normalização de nome na duplicidade.** Remover acentos, minúsculas e espaços colapsados cobre variações triviais sem depender de comparação aproximada, que é mais cara e menos previsível.
- **Dia UTC no limite de edição.** Garante o mesmo resultado independentemente do fuso do servidor ou do cliente.
- **Cache por coordenada arredondada.** Duas casas decimais (cerca de 1 km) reduzem chamadas ao provedor. O trade-off é que a previsão é consultada para o ponto arredondado.
- **Exclusão física.** Simplifica o modelo, já que não há auditoria nem restauração nesta versão.

## Limitações e próximos passos

Limitações conhecidas:

- Todas as operações são públicas. Não há autenticação nem controle de dono do recurso.
- A edição não verifica duplicidade. Um `PUT` pode produzir dois locais que o cadastro recusaria.
- A verificação de duplicidade no cadastro não é atômica. Duas requisições simultâneas podem criar locais próximos antes que uma consulte o banco.
- O cache meteorológico retorna a previsão do ponto arredondado, não da coordenada exata.
- Não há CORS configurado nem limitação de taxa própria.

Próximos passos possíveis:

- Aplicar a verificação de duplicidade também à edição.
- Autenticação e controle de dono do recurso.
- Índice único ou transação para tornar a verificação de duplicidade atômica.
- Lint e análise estática (ESLint, Prettier, Semgrep, Gitleaks).
- Seed de dados para demonstração.
- Docker Compose para subir API e MongoDB juntos.

## Documentação

- [docs/spec.md](docs/spec.md): especificação funcional, regras de negócio, modelo de dados e lacunas conhecidas.
- [docs/openapi.yaml](docs/openapi.yaml): contrato OpenAPI 3.0. Pode ser importado no [Swagger Editor](https://editor.swagger.io/), Insomnia ou Postman para visualizar e testar os endpoints.

## Estrutura do projeto

```text
src/
  controllers/  Rotas HTTP
  services/     Regras de negócio e integração com o Open-Meteo
  models/       Schemas Mongoose
  schemas/      Validação de entrada com Zod
  types/        Tipos compartilhados
  app.ts        Módulo NestJS
  server.ts     Inicialização da aplicação
tests/          Uma suíte por regra de negócio
docs/           Especificação e contrato OpenAPI
```

## Autor

[Otávio Sbampato](https://github.com/otaviosbampato)
