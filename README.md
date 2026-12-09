# Rolês API

API REST para um catálogo de locais ao ar livre (trilhas, cachoeiras, parques, mirantes), com validação geoespacial, regras de negócio explícitas e integração com previsão do tempo.

API feita como projeto pessoal com foco em modelagem, validação, testes e um processo de desenvolvimento guiado por especificação.

## Destaques

- **Dados geoespaciais.** Coordenadas armazenadas como GeoJSON `Point` com índice `2dsphere`. A duplicidade é verificada por proximidade com `$near` no MongoDB.
- **Validação em camadas.** Zod valida o contrato HTTP. Mongoose valida a persistência. A compatibilidade entre categoria e ambiente é checada nas duas camadas.
- **Edição limitada de forma segura.** O limite de uma edição por dia é aplicado numa atualização condicionada (`findOneAndUpdate` com filtro em `lastEditedAt`), sem janela de corrida entre leitura e escrita.
- **Integração externa tolerante a falhas.** Timeout de 10 s, mapeamento de `429` e `5xx`, validação do payload do provedor, cache no MongoDB com TTL e atribuição CC BY 4.0.
- **Testes por regra de negócio.** Um arquivo de teste por regra (RN-01 a RN-07), 28 testes automatizados. O banco é um MongoDB em memória, sem infraestrutura externa.

## Processo de desenvolvimento

O projeto foi construído com **desenvolvimento guiado por especificação** (_spec-driven development_) e com apoio de **ferramentas de IA**.

1. **Especificação primeiro.** As regras estão numeradas e são normativas em [docs/spec.md](docs/spec.md): RN-01 a RN-07, com critérios explícitos para validação, duplicidade, edição, exclusão e previsão.
2. **Contrato antes do código.** Os endpoints, schemas e erros estão descritos em [docs/openapi.yaml](docs/openapi.yaml).
3. **Testes por regra.** Cada regra tem sua suíte em `tests/rnXX.test.js`, adicionada junto da implementação.
4. **IA como ferramenta de implementação.** O histórico do repositório registra o uso do GitHub Copilot como co-autor de commits. A IA acelera a escrita de código; a especificação, os critérios de aceite e a revisão do resultado permanecem sob responsabilidade do desenvolvedor.

## Stack

- Node.js 22 e TypeScript
- NestJS (sobre Express)
- MongoDB com Mongoose
- Zod
- Open-Meteo Forecast
- Testes com `node --test` e `mongodb-memory-server`

## Como executar

Pré-requisitos: Node.js 22 e MongoDB (local, Docker ou Atlas).

```bash
npm ci
cp .env.example .env   # ajuste MONGODB_URI e MONGODB_DB
npm run dev            # desenvolvimento, com recarregamento automático
```

Para MongoDB local com Docker:

```bash
docker run -d --name mongodb -p 27017:27017 mongo:latest
```

> [!TIP]
> Em ambiente gerenciado, utilize uma URI fornecida pelo provedor.
> Para produção local, compile e rode o build:

```bash
npm run build
npm start
```

A API sobe em `http://localhost:3333` por padrão.

### Variáveis de ambiente

| Variável                    | Descrição                          | Padrão                          |
| --------------------------- | ---------------------------------- | ------------------------------- |
| `MONGODB_URI`               | URI de conexão com o MongoDB       | Obrigatória                     |
| `MONGODB_DB`                | Nome do banco de dados             | Obrigatória                     |
| `PORT`                      | Porta da API HTTP                  | `3333`                          |
| `DUPLICATE_RADIUS_METERS`   | Raio da verificação de duplicidade | `100`                           |
| `OPEN_METEO_BASE_URL`       | URL base do Open-Meteo Forecast    | `https://api.open-meteo.com/v1` |
| `WEATHER_CACHE_TTL_SECONDS` | Validade do cache meteorológico    | `3600`                          |

### Testes

```bash
npm test
```

O comando compila o projeto e executa `tests/*.test.js`. Na primeira execução, o `mongodb-memory-server` pode baixar um binário do MongoDB.

## API

| Método   | Endpoint                   | Descrição                    |
| -------- | -------------------------- | ---------------------------- |
| `POST`   | `/locales`                 | Cadastra um local            |
| `GET`    | `/locales?page=1&limit=10` | Lista locais paginados       |
| `GET`    | `/locales/{id}`            | Consulta um local            |
| `PUT`    | `/locales/{id}`            | Atualiza um local            |
| `DELETE` | `/locales/{id}`            | Exclui um local (`204`)      |
| `GET`    | `/locales/{id}/forecast`   | Consulta a previsão do tempo |

Exemplo de cadastro:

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

A API recebe `lat` e `lon` separados e os converte para GeoJSON na gravação. Como o GeoJSON usa a ordem `[longitude, latitude]`, essa conversão evita um erro comum de coordenadas invertidas.

### Erros

| Status | Quando                                                                                                |
| ------ | ----------------------------------------------------------------------------------------------------- |
| `400`  | Payload inválido (`Validation error`) ou ID malformado (`Invalid ID!`)                                |
| `404`  | Local inexistente ou excluído (`Locale not found!`)                                                   |
| `409`  | Duplicidade (`Duplicate locale!`) ou segunda edição no mesmo dia (`Locale was already edited today!`) |
| `429`  | Limite de requisições do Open-Meteo atingido                                                          |
| `502`  | Open-Meteo indisponível ou com resposta fora do formato esperado                                      |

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

A especificação completa, com os critérios de cada regra, está em [docs/spec.md](docs/spec.md).

## Decisões de design

- **Normalização de nome na duplicidade.** Remover acentos, minúsculas e espaços colapsados cobre variações triviais sem depender de comparação aproximada, que é mais cara e menos previsível.
- **Dia UTC no limite de edição.** Garante o mesmo resultado independentemente do fuso do servidor ou do cliente.
- **Cache por coordenada arredondada.** Duas casas decimais (cerca de 1 km) reduzem chamadas ao provedor. O trade-off é que a previsão é consultada para o ponto arredondado.
- **Exclusão física.** Simplifica o modelo, já que não há auditoria nem restauração nesta versão.

## Limitações e próximos passos

Limitações conhecidas:

- Todas as operações são públicas. Não há autenticação nem controle de dono do recurso.
- A verificação de duplicidade não é atômica. Duas requisições simultâneas podem criar locais próximos antes que uma consulte o banco.
- O cache meteorológico retorna a previsão do ponto arredondado, não da coordenada exata.

Próximos passos possíveis:

- Autenticação e controle de dono do recurso.
- Índice único ou transação para tornar a verificação de duplicidade atômica.
- Lint e análise estática (ESLint, Prettier, Semgrep, Gitleaks).
- Seed de dados para demonstração.
- Docker Compose para subir API e MongoDB juntos.

## Documentação

- [docs/spec.md](docs/spec.md): especificação funcional e regras de negócio.
- [docs/openapi.yaml](docs/openapi.yaml): contrato OpenAPI 3.0. Pode ser importado no [Swagger Editor](https://editor.swagger.io/), Insomnia ou Postman.

## Estrutura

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
