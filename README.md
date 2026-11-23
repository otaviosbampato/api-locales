# Desafio Rolês API

Esse repositório contém os códigos referentes ao Desafio Rolês API, do programa fellowship AI/R. Nele, você encontrará uma API pública para a listagem de atrações de "rolês" ao ar livre públicas.

Os slides originais que guiaram o desenvolvimento podem ser encontrados em [Slides](docs/slides.md).

# Como testar a API

Instale as dependências, crie o arquivo de ambiente e execute a API:

```bash
npm install
cp .env   # depois ajuste MONGODB_URI com a URL do seu banco
npm start
```

O arquivo `.env` fica fora do git. Para `npm run dev`, o mesmo `.env` é usado.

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

Opcionalmente, você também pode rodar a API com live changes, com:

```bash
npm run dev
```
