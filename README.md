# Desafio Rolês API

Esse repositório contém os códigos referentes ao Desafio Rolês API, do programa fellowship AI/R, contendo uma API pública para cadastro e consulta de atrações de "rolês" ao ar livre. A aplicação usa **NestJS** com adaptador HTTP **Express** e **Mongoose** para acessar o **MongoDB**.

## 📋 Arquitetura

- **Framework**: NestJS (TypeScript)
- **HTTP**: Express
- **Banco de dados**: MongoDB (com suporte a GeoJSON para busca por distância)
- **Validação**: Zod
- **Testes**: Node.js built-in test runner

## 🔧 Pré-requisitos

- **Node.js 22.x LTS** (fixado em `.nvmrc`)
- **npm 10.9.8+**
- **MongoDB** (local ou gerenciado, ex. Atlas)

## 🚀 Setup e Instalação

### 1. Instalar dependências

```bash
npm ci
```

**Nota:** Use `npm ci` (clean install) em ambientes de CI/produção para garantir versões exatas.

### 2. Configurar variáveis de ambiente

Copie `.env.example` para `.env` e ajuste os valores:

```bash
cp .env.example .env
```

**Variáveis de ambiente (`.env`):**

| Variável                  | Descrição                                     | Padrão        | Exemplo                                   |
| ------------------------- | --------------------------------------------- | ------------- | ----------------------------------------- |
| `MONGODB_URI`             | URL de conexão MongoDB                        | (obrigatória) | `mongodb://127.0.0.1:27017/desafio-roles` |
| `MONGODB_DB`              | Nome do banco (referência)                    | (obrigatória) | `desafio-roles`                           |
| `PORT`                    | Porta HTTP                                    | `3333`        | `3333`                                    |
| `DUPLICATE_RADIUS_METERS` | Raio (m) para detecção de duplicidade (RN-03) | `100`         | `100`                                     |
| `OPEN_METEO_BASE_URL`     | URL base do Open-Meteo Forecast               | (padrão público) | `https://api.open-meteo.com/v1`         |
| `WEATHER_CACHE_TTL_SECONDS` | Validade do cache meteorológico em segundos | `3600`        | `3600`                                    |

### 3. MongoDB local (opcional)

Se estiver usando MongoDB localmente:

```bash
# macOS (via Homebrew)
brew services start mongodb-community

# Linux (via APT)
sudo systemctl start mongod

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

Verifique a conexão:

```bash
mongosh "mongodb://127.0.0.1:27017/desafio-roles"
```

### 4. Build e execução

```bash
# Compilar TypeScript
npm run build

# Iniciar servidor
npm start
# Server rodando em http://localhost:3333
```

Ou, para desenvolvimento com hot-reload:

```bash
npm run dev
```

## 📝 Requisitos Funcionais (RN)

### RN-01: Cadastro de Local

- Validação de campos: `name` (1–255 chars), `category` (10 valores), `environment` (nature/urban), `description` (1–200 chars)
- Coordenadas: lat [-90, 90], lon [-180, 180]
- **Matriz de compatibilidade categoria/ambiente:**

| Categoria        | Ambientes     |
| ---------------- | ------------- |
| trail            | nature        |
| waterfall        | nature        |
| peak             | nature        |
| camp_site        | nature        |
| viewpoint        | nature, urban |
| beach            | nature, urban |
| nature_reserve   | nature, urban |
| lake             | nature, urban |
| park             | urban         |
| botanical_garden | urban         |

- Resposta: `201` com local criado; `400` se inválido; `409` se duplicado (ver RN-03)

### RN-02: Leitura Pública

- Listar locais paginados (padrão: página 1, limit 10)
- Consultar local por ID
- Resposta: `200` se encontrado; `404` se não existe; `400` se ID inválido

### RN-03: Detecção de Duplicidade

- Recusa cadastro com `409` se existe local da mesma **category** a até `DUPLICATE_RADIUS_METERS` metros (padrão 100m) com **nome semelhante**
- **Critério de "nome semelhante"**: após normalização (sem acentos, sem maiúsculas, sem espaços extras)
  - ✅ "Parque Ibirapuera" ≈ "parque ibirapuera" (iguais)
  - ❌ "Parque do Ibirapuera" ≠ "Parque Ibirapuera" (diferentes)
- Limitação conhecida: checagem e gravação não são atômicas; requisições simultâneas muito próximas podem passar juntas

### RN-04: Atualização de Local

- Validação idêntica a RN-01
- ID não pode ser alterado
- Resposta: `200` se atualizado; `404` se não existe; `400` se ID inválido ou dados inválidos; `409` se editado no mesmo dia (ver RN-05)

### RN-05: Limite de Edição por Dia

- Cada local pode ser editado **máximo 1 vez por dia UTC**
- Dia UTC: 00:00 UTC a 23:59 UTC
- Campo `lastEditedAt` armazenado no banco (não inclua na requisição)
- Segunda edição no mesmo dia retorna `409`
- Na próxima data UTC, local pode ser editado novamente

### RN-06: Exclusão de Local

- O local pode ser excluído fisicamente por meio de `DELETE /locales/{id}`
- Resposta `204` com corpo vazio se excluído
- Resposta `400` se o ID não for um ObjectID válido
- Resposta `404` se o local não existir

### RN-07: Previsão do Tempo

- A previsão é consultada sob demanda no Open-Meteo Forecast usando a coordenada armazenada no local
- Retorna precipitação, temperatura máxima/mínima e horários de nascer/pôr do sol
- Resposta `200` se encontrada
- Resposta `400` se o ID for inválido
- Resposta `404` se o local não existir
- Resposta `429` quando o provedor atingir o limite de requisições
- Resposta `502` quando o provedor estiver indisponível ou responder dados inválidos
- A resposta inclui atribuição ao Open-Meteo sob a licença CC BY 4.0
- O cache opcional usa MongoDB com TTL de uma hora por coordenada arredondada em duas casas decimais

## 📌 Tabela de Endpoints

| Método | Endpoint                   | Descrição                         | Status                                               |
| ------ | -------------------------- | --------------------------------- | ---------------------------------------------------- |
| POST   | `/locales`                 | Cadastra um local (RN-01)         | 201 Created, 400 Bad Request, 409 Conflict           |
| GET    | `/locales?page=1&limit=10` | Lista locais paginados (RN-02)    | 200 OK                                               |
| GET    | `/locales/{id}`            | Consulta um local pelo ID (RN-02) | 200 OK, 400 Bad Request, 404 Not Found               |
| PUT    | `/locales/{id}`            | Atualiza um local (RN-04, RN-05)  | 200 OK, 400 Bad Request, 404 Not Found, 409 Conflict |
| DELETE | `/locales/{id}`            | Exclui um local (RN-06)           | 204 No Content, 400 Bad Request, 404 Not Found       |
| GET    | `/locales/{id}/forecast`   | Consulta previsão (RN-07)         | 200 OK, 400 Bad Request, 404 Not Found, 429, 502     |

## 📚 Documentação da API

A especificação OpenAPI está em [`docs/openapi.yaml`](docs/openapi.yaml) e pode ser importada em:

- **Swagger Editor**: https://editor.swagger.io
- **Insomnia**: Menu → Import → Paste Raw Text
- **Postman**: Import → Paste Raw Text

## 🧪 Testes

Executar testes de integração HTTP (usa MongoDB temporário):

```bash
npm test
```

**Nota:** Na primeira execução, `mongodb-memory-server` pode precisar baixar um binário do MongoDB compatível com seu sistema. Não é necessário configurar o banco da aplicação para os testes.

## 📤 Exemplos de Uso

### POST /locales (Cadastro)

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

**Resposta (201):**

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

### GET /locales (Listagem paginada)

```bash
curl "http://localhost:3333/locales?page=1&limit=5"
```

**Resposta (200):**

```json
{
  "data": [
    {
      "_id": "...",
      "name": "...",
      "category": "...",
      "environment": "...",
      "description": "...",
      "location": { "type": "Point", "coordinates": [...] },
      "lastEditedAt": null,
      "__v": 0
    }
  ],
  "page": 1,
  "limit": 5,
  "total": 25,
  "totalPages": 5
}
```

### GET /locales/{id} (Consulta por ID)

```bash
curl http://localhost:3333/locales/6b044af40ffca8b2224f1034
```

**Resposta (200):** Local encontrado (mesmo schema do POST)

**Resposta (400):** ID inválido

```json
{ "error": "Invalid ID!" }
```

**Resposta (404):** Local não encontrado

```json
{ "error": "Locale not found!" }
```

### PUT /locales/{id} (Atualização)

```bash
curl -X PUT http://localhost:3333/locales/6b044af40ffca8b2224f1034 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Parque Ibirapuera",
    "category": "park",
    "environment": "urban",
    "description": "Parque do bairro corrigido",
    "lat": -23.5874,
    "lon": -46.6576
  }'
```

**Resposta (200):** Local atualizado com `lastEditedAt` preenchido

**Resposta (409):** Já editado no dia atual

```json
{ "error": "Locale was already edited today!" }
```

### DELETE /locales/{id} (Exclusão)

```bash
curl -i -X DELETE http://localhost:3333/locales/6b044af40ffca8b2224f1034
```

**Resposta (204):** Local excluído, sem corpo na resposta.

**Resposta (400):** ID inválido

```json
{ "error": "Invalid ID!" }
```

**Resposta (404):** Local não encontrado

```json
{ "error": "Locale not found!" }
```

### GET /locales/{id}/forecast (Previsão)

```bash
curl http://localhost:3333/locales/6b044af40ffca8b2224f1034/forecast
```

**Resposta (200):**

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

## ⚠️ Erros Comuns

| Erro                                   | Causa                                                                                   | Solução                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `400 Validation error`                 | Campo inválido (tipo, tamanho, range)                                                   | Verifique `name` (1–255), `description` (1–200), coordenadas, categoria/ambiente compatíveis |
| `400 Invalid ID!`                      | ID não é um ObjectID MongoDB válido                                                     | Use IDs retornados pela API (24 hex chars)                                                   |
| `404 Locale not found!`                | Local não existe ou foi deletado                                                        | Verifique o ID                                                                               |
| `409 Duplicate locale!`                | Local duplicado (mesma categoria, nome semelhante, distância < DUPLICATE_RADIUS_METERS) | Renomeie o local ou aumente a distância                                                      |
| `409 Locale was already edited today!` | Tentou editar 2x no mesmo dia UTC                                                       | Aguarde até próximo dia UTC                                                                  |

## 📖 Referência de Código

- **Slides originais**: [docs/slides.md](docs/slides.md)
- **Schema de validação**: [src/schemas/LocaleSchema.ts](src/schemas/LocaleSchema.ts)
- **Modelo MongoDB**: [src/models/Locale.ts](src/models/Locale.ts)
- **Lógica de negócios**: [src/services/LocaleService.ts](src/services/LocaleService.ts)
- **Rotas HTTP**: [src/controllers/LocaleController.ts](src/controllers/LocaleController.ts)
