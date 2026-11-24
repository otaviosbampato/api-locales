# Desafio Rolês API

Esse repositório contém os códigos referentes ao Desafio Rolês API, do programa fellowship AI/R. Nele, você encontrará uma API pública para a listagem de atrações de "rolês" ao ar livre públicas. A aplicação usa NestJS com o adaptador HTTP Express e Mongoose para acessar o MongoDB.

Os slides originais que guiaram o desenvolvimento podem ser encontrados em [Slides](docs/slides.md).

# Como testar a API

Com Node.js 20.19 ou superior e um MongoDB disponível, instale as dependências, crie o arquivo de ambiente, compile e execute a API:

```bash
npm install
cp .env.example .env   # depois ajuste MONGODB_URI com a URL do seu banco
npm run build
npm start
```

Variáveis de ambiente (definidas em `.env.example`):

- `MONGODB_URI`: URL de conexão com o MongoDB (local ou serviço gerenciado).
- `PORT`: porta HTTP da API. Padrão `3333`.
- `DUPLICATE_RADIUS_METERS`: raio, em metros, usado na checagem de duplicidade (RN-03). Padrão `100`.

O arquivo `.env` fica fora do git. Para `npm run dev`, o mesmo `.env` é usado.

A documentação da API está em [docs/openapi.yaml](docs/openapi.yaml) e pode ser importada no Swagger Editor ou no Insomnia.

Os payloads de cadastro e edição são validados com Zod antes da criação ou atualização no MongoDB. Campos, tipos, coordenadas e compatibilidade entre categoria e ambiente seguem as regras da RN-01.

Exemplo de cadastro de um local (RN-01), via `curl` ou Insomnia (`POST http://localhost:3333/locales`, body JSON):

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

```bash
curl -X POST http://localhost:3333/locales \
  -H "Content-Type: application/json" \
  -d '{"name":"Parque Ibirapuera","category":"park","environment":"urban","description":"Parque do bairro","lat":-23.5874,"lon":-46.6576}'
```

Edição de um local (RN-04): o identificador interno não pode ser alterado. Os campos são validados da mesma forma que no cadastro.

```bash
curl -X PUT http://localhost:3333/locales/<id> \
  -H "Content-Type: application/json" \
  -d '{"name":"Parque Ibirapuera","category":"park","environment":"urban","description":"Parque do bairro corrigido","lat":-23.5874,"lon":-46.6576}'
```

Retorna `200` com o local atualizado. Retorna `400` se o ID for inválido ou se o corpo não respeitar as validações da RN-01, e `404` se o local não existir.

Limite de edição (RN-05): cada local pode ser editado no máximo uma vez por dia. A segunda edição no mesmo dia retorna `409` (`{"error": "Locale was already edited today!"}`). O dia é calculado em UTC (00:00 UTC a 23:59 UTC). Na próxima data em UTC, o local pode ser editado novamente.

Duplicidade (RN-03): o cadastro é recusado com `409` (`{"error": "Duplicate locale!"}`) se já existir local da mesma `category` a até `DUPLICATE_RADIUS_METERS` metros (padrão `100`) com nome igual. A validação do payload roda antes da checagem, então um payload inválido continua retornando `400`.

Critério de "nome semelhante": os nomes são comparados após ignorar maiúsculas, acentos e espaços extras. Exemplo: "Parque Ibirapuera" e "parque  ibirapuera" são iguais; "Parque do Ibirapuera" não é igual a "Parque Ibirapuera".

Limitação conhecida: a checagem e a gravação não são atômicas. Duas requisições simultâneas de cadastro muito próximas podem passar juntas. Para o MVP isso é aceito; evitar totalmente exigiria lock ou restrição no banco.

Leitura pública de locais (RN-02), sem autenticação:

- `GET http://localhost:3333/locales`: lista os locais paginados. Retorna `200` com:

  ```json
  {
    "data": [ { "_id": "...", "name": "Parque Ibirapuera", "...": "..." } ],
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
  ```

  Parâmetros de query (opcionais):
  - `page`: número da página, começa em `1` (padrão `1`).
  - `limit`: itens por página, de `1` a `100` (padrão `10`). Valores acima de `100` são limitados a `100`.

  Os locais são ordenados por `_id`, o que mantém a paginação estável entre as requisições.
- `GET http://localhost:3333/locales/:id`: consulta um local pelo identificador. Retorna `200` com o local, `400` (`{"error": "Invalid ID!"}`) se o ID for inválido e `404` (`{"error": "Locale not found!"}`) se o local não existir.

```bash
curl "http://localhost:3333/locales?page=2&limit=5"
curl http://localhost:3333/locales/<id>
```

Opcionalmente, você também pode rodar a API com live changes, com:

```bash
npm run dev
```

Para executar os testes de integração HTTP:

```bash
npm test
```

Os testes usam um MongoDB temporário isolado; na primeira execução, o
`mongodb-memory-server` pode precisar baixar um binário do MongoDB compatível
com o sistema. Não é necessário configurar o banco da aplicação para os testes.
