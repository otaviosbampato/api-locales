import assert from "node:assert/strict";
import test, { before, after } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.js";
import Locale from "../dist/models/Locale.js";
import WeatherCache from "../dist/models/WeatherCache.js";

let mongo;
let app;
let baseUrl;
let originalFetch;

const apiFetch = (...args) => originalFetch(...args);

const body = {
  name: "Parque Ibirapuera",
  category: "park",
  environment: "urban",
  description: "Parque do bairro",
  lat: -23.5874,
  lon: -46.6576,
};

const providerPayload = {
  latitude: -23.5,
  longitude: -46.66,
  daily: {
    time: ["2026-11-24"],
    precipitation_sum: [2.1],
    temperature_2m_max: [27.4],
    temperature_2m_min: [18.2],
    sunrise: ["2026-11-24T05:32"],
    sunset: ["2026-11-24T18:42"],
  },
};

before(async () => {
  originalFetch = globalThis.fetch;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, "127.0.0.1");
  const address = app.getHttpServer().address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  globalThis.fetch = originalFetch;
  await app?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

test("RN-07: consulta previsão e usa cache na segunda chamada", async () => {
  await Locale.deleteMany({});
  await WeatherCache.deleteMany({});
  let providerCalls = 0;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url, init);
    }
    providerCalls += 1;
    assert.match(String(url), /latitude=-23\.59/);
    assert.match(String(url), /longitude=-46\.66/);
    assert.match(String(url), /daily=precipitation_sum/);
    return new Response(JSON.stringify(providerPayload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const created = await apiFetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const first = await apiFetch(`${baseUrl}/locales/${locale._id}/forecast`);
  assert.equal(first.status, 200);
  const firstPayload = await first.json();
  assert.equal(firstPayload.provider, "Open-Meteo");
  assert.equal(firstPayload.cached, false);
  assert.equal(firstPayload.daily.precipitation_sum[0], 2.1);
  assert.equal(firstPayload.daily.temperature_2m_max[0], 27.4);
  assert.equal(firstPayload.daily.sunrise[0], "2026-11-24T05:32");

  const second = await apiFetch(`${baseUrl}/locales/${locale._id}/forecast`);
  assert.equal(second.status, 200);
  const secondPayload = await second.json();
  assert.equal(secondPayload.cached, true);
  assert.equal(providerCalls, 1);
});

test("RN-07: recusa ID inválido", async () => {
  const response = await apiFetch(`${baseUrl}/locales/id-invalido/forecast`);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Invalid ID!" });
});

test("RN-07: retorna 404 para local inexistente", async () => {
  await Locale.deleteMany({});
  const response = await apiFetch(
    `${baseUrl}/locales/6b044af40ffca8b2224f1034/forecast`
  );
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Locale not found!" });
});

test("RN-07: trata limite 429 do provedor", async () => {
  await Locale.deleteMany({});
  await WeatherCache.deleteMany({});
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url, init);
    }
    return new Response("rate limited", { status: 429 });
  };

  const created = await apiFetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const response = await apiFetch(`${baseUrl}/locales/${locale._id}/forecast`);
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), {
    error: "Weather provider rate limit exceeded!",
  });
});

test("RN-07: trata resposta 5xx do provedor", async () => {
  await Locale.deleteMany({});
  await WeatherCache.deleteMany({});
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url, init);
    }
    return new Response("server error", { status: 503 });
  };

  const created = await apiFetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const response = await apiFetch(`${baseUrl}/locales/${locale._id}/forecast`);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "Weather provider unavailable!",
  });
});

test("RN-07: trata resposta JSON inválida do provedor", async () => {
  await Locale.deleteMany({});
  await WeatherCache.deleteMany({});
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url, init);
    }
    return new Response(JSON.stringify({ latitude: -23.5874 }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const created = await apiFetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const response = await apiFetch(`${baseUrl}/locales/${locale._id}/forecast`);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "Weather provider returned invalid data!",
  });
});

test("RN-07: trata timeout do provedor", async () => {
  await Locale.deleteMany({});
  await WeatherCache.deleteMany({});
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith(baseUrl)) {
      return originalFetch(url, init);
    }
    throw new DOMException("The operation timed out", "TimeoutError");
  };

  const created = await apiFetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const response = await apiFetch(
    `${baseUrl}/locales/${locale._id}/forecast`
  );
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "Weather provider unavailable!",
  });
});
