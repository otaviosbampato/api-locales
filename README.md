# Desafio Rolês API

API REST pública para cadastro, consulta, atualização e exclusão de locais ao ar livre. O projeto foi desenvolvido em Node.js com TypeScript e também integra dados meteorológicos do Open-Meteo.

## Entregas

Este projeto implementa o desafio por completo:

- **RN-01**: cadastro validado de locais;
- **RN-02**: listagem paginada e consulta pública;
- **RN-03**: detecção de duplicidade por categoria, nome e distância;
- **RN-04**: atualização de locais;
- **RN-05**: limite de uma edição por dia;
- **RN-06**: exclusão física de locais;
- **RN-07**: previsão do tempo no Open-Meteo, com atribuição, tratamento de falhas e cache.
- **Testes**: cobertura automatizada das RN-01 a RN-07, com 28 testes aprovados;
- **Documentação**: README, especificação OpenAPI, escopo do desafio e apresentação em slides.

## Sumário

- [Visão geral](#visão-geral)
- [Stack](#stack)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Execução](#execução)
- [API](#api)
- [Regras de negócio](#regras-de-negócio)
- [Exemplos](#exemplos)
- [Testes](#testes)
- [Documentação](#documentação)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Limitações conhecidas](#limitações-conhecidas)
- [Erros comuns](#erros-comuns)

## Visão geral

O serviço permite manter um catálogo de locais como trilhas, cachoeiras, parques, mirantes e outros espaços naturais ou urbanos. Cada registro possui nome, categoria, ambiente, descrição e coordenadas geográficas armazenadas em GeoJSON `Point`.

Todas as operações estão disponíveis sem autenticação nesta versão.

## Stack

- Node.js 22
- TypeScript
- NestJS
- Express
- Mongoose
- MongoDB
- Zod
- Open-Meteo Forecast
- Test runner nativo do Node.js

## Pré-requisitos

- Node.js 22
- npm
- MongoDB local ou MongoDB Atlas

## Instalação

Instale as dependências exatamente conforme o lockfile:

```bash
npm ci
```

## Configuração

Crie o arquivo de ambiente a partir do modelo:

```bash
cp .env.example .env
```

| Variável                    | Descrição                             | Padrão                          |
| --------------------------- | ------------------------------------- | ------------------------------- |
| `MONGODB_URI`               | URI de conexão com o MongoDB          | Obrigatória                     |
| `MONGODB_DB`                | Nome do banco de dados                | Obrigatória                     |
| `PORT`                      | Porta da API HTTP                     | `3333`                          |
| `DUPLICATE_RADIUS_METERS`   | Raio usado na detecção de duplicidade | `100`                           |
| `OPEN_METEO_BASE_URL`       | URL base do Open-Meteo Forecast       | `https://api.open-meteo.com/v1` |
| `WEATHER_CACHE_TTL_SECONDS` | Validade do cache meteorológico       | `3600`                          |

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
> Em ambiente gerenciado, utilize uma URI fornecida pelo provedor. Não compartilhe credenciais ou arquivos `.env` em repositórios públicos.

## Execução

Compile o projeto:

```bash
npm run build
```

Inicie o servidor:

```bash
npm start
```

Para desenvolvimento com recarregamento automático:

```bash
npm run dev
```

A API ficará disponível em `http://localhost:3333` por padrão.

## API

### Endpoints

| Método   | Endpoint                   | Descrição                    |
| -------- | -------------------------- | ---------------------------- |
| `POST`   | `/locales`                 | Cadastra um local            |
| `GET`    | `/locales?page=1&limit=10` | Lista locais paginados       |
| `GET`    | `/locales/{id}`            | Consulta um local            |
| `PUT`    | `/locales/{id}`            | Atualiza um local            |
| `DELETE` | `/locales/{id}`            | Exclui um local              |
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

No GeoJSON, a ordem é `[longitude, latitude]`.

## Regras de negócio

### RN-01: Cadastro

- `name`: texto não vazio, de 1 a 255 caracteres.
- `category`: uma das categorias suportadas.
- `environment`: `nature` ou `urban`.
- `description`: texto não vazio, de 1 a 200 caracteres.
- `lat`: número entre `-90` e `90`.
- `lon`: número entre `-180` e `180`.
- O ambiente deve ser compatível com a categoria.

| Categoria          | Ambientes permitidos |
| ------------------ | -------------------- |
| `trail`            | `nature`             |
| `waterfall`        | `nature`             |
| `peak`             | `nature`             |
| `camp_site`        | `nature`             |
| `viewpoint`        | `nature`, `urban`    |
| `beach`            | `nature`, `urban`    |
| `nature_reserve`   | `nature`, `urban`    |
| `lake`             | `nature`, `urban`    |
| `park`             | `urban`              |
| `botanical_garden` | `urban`              |

### RN-02: Consulta pública

- A listagem aceita `page` e `limit`.
- `page` usa `1` por padrão.
- `limit` usa `10` por padrão e é limitado a `100`.
- Os registros são ordenados pelo `_id` para manter estabilidade entre páginas.

### RN-03: Detecção de duplicidade

O cadastro é recusado quando existe um local da mesma categoria dentro do raio configurado por `DUPLICATE_RADIUS_METERS`, com nome normalizado igual.

A normalização remove acentos, converte o texto para minúsculas e reduz espaços extras.

- `Parque Ibirapuera` e `parque ibirapuera` são considerados semelhantes.
- `Parque do Ibirapuera` e `Parque Ibirapuera` são considerados diferentes.

### RN-04: Atualização

A atualização exige os mesmos dados e validações do cadastro. O `_id` não é alterado.

### RN-05: Limite diário de edição

Cada local pode ser editado uma vez por dia, usando o calendário UTC.

- A primeira edição registra `lastEditedAt`.
- Uma nova edição no mesmo dia UTC retorna `409 Conflict`.
- O próximo dia UTC permite uma nova edição.

### RN-06: Exclusão

A exclusão é física, ou _hard delete_. Um local excluído não pode mais ser consultado por seu `_id`.

### RN-07: Previsão do tempo

A previsão é consultada sob demanda no Open-Meteo Forecast usando a coordenada do local. A resposta pode conter:

- precipitação diária;
- temperatura máxima e mínima;
- horário de nascer do sol;
- horário de pôr do sol;
- indicação de dados obtidos do cache.

Os dados são armazenados em cache no MongoDB por coordenadas arredondadas em duas casas decimais. O TTL padrão é de uma hora.

Os dados do Open-Meteo são utilizados sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), conforme atribuição exigida pelo provedor.

## Exemplos

### Cadastrar um local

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

Resposta:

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

### Listar locais

```bash
curl "http://localhost:3333/locales?page=1&limit=10"
```

### Consultar um local

```bash
curl http://localhost:3333/locales/6b044af40ffca8b2224f1034
```

### Atualizar um local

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

### Excluir um local

```bash
curl -i -X DELETE http://localhost:3333/locales/6b044af40ffca8b2224f1034
```

### Consultar a previsão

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

## Testes

Os testes usam o MongoDB em memória e não exigem uma instância configurada para executar a aplicação:

```bash
npm test
```

O comando compila o projeto e executa os testes presentes em `tests/*.test.js`.

Na primeira execução, `mongodb-memory-server` pode baixar um binário compatível com o MongoDB.

## Documentação

A especificação OpenAPI está disponível em [docs/openapi.yaml](docs/openapi.yaml).

A especificação pode ser importada em ferramentas como Swagger Editor, Insomnia e Postman.

Para visualizar e testar os endpoints no navegador, use o [Swagger Editor](https://editor.swagger.io/) e importe o arquivo da especificação.

O escopo original do desafio está documentado em [docs/desafio-roles-fase-1.md](docs/desafio-roles-fase-1.md).

## Estrutura do projeto

```text
src/
  controllers/  Rotas HTTP
  models/       Schemas Mongoose
  schemas/      Validação Zod
  services/     Regras de negócio e integrações
  app.ts        Módulo NestJS
  server.ts     Inicialização da aplicação
tests/          Testes das regras RN-01 a RN-07
docs/           OpenAPI e documentação do desafio
dist/           JavaScript compilado
```

## Limitações conhecidas

- Todas as operações são públicas nesta versão.
- A detecção de duplicidade não é realizada por uma operação atômica. Requisições simultâneas podem criar registros próximos antes que uma delas consulte o banco.
- Não há tratamento de concorrência por recurso além da atualização limitada por dia.
- O cache meteorológico pode retornar dados da coordenada mais próxima em uma chave arredondada em duas casas decimais.

## Erros comuns

| Resposta                                    | Causa                                                     | Solução                                 |
| ------------------------------------------- | --------------------------------------------------------- | --------------------------------------- |
| `400 Validation error`                      | Campo ausente, inválido ou fora do intervalo              | Verifique os tipos e limites dos campos |
| `400 Invalid ID!`                           | O `_id` não é um ObjectID válido                          | Use um identificador retornado pela API |
| `404 Locale not found!`                     | O local não existe ou foi excluído                        | Verifique o identificador               |
| `409 Duplicate locale!`                     | Existe local próximo da mesma categoria e nome semelhante | Use outro nome ou coordenada            |
| `409 Locale was already edited today!`      | O local já foi editado no dia UTC atual                   | Aguarde o próximo dia UTC               |
| `429 Weather provider rate limit exceeded!` | O provedor excedeu o limite de requisições                | Aguarde antes de tentar novamente       |
| `502 Weather provider unavailable!`         | O Open-Meteo está indisponível ou devolveu erro           | Tente novamente mais tarde              |
