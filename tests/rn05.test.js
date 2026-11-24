import assert from "node:assert/strict";
import test, { before, after } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.js";
import Locale from "../dist/models/Locale.js";

let mongo;
let app;
let baseUrl;

const body = {
  name: "Parque Ibirapuera",
  category: "park",
  environment: "urban",
  description: "Parque do bairro",
  lat: -23.5874,
  lon: -46.6576,
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, "127.0.0.1");
  const address = app.getHttpServer().address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await app?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

test("RN-05: aceita a primeira edição do dia", async () => {
  await Locale.deleteMany({});
  const created = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(created.status, 201);
  const locale = await created.json();

  const updated = await fetch(`${baseUrl}/locales/${locale._id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, description: "Descrição corrigida" }),
  });
  assert.equal(updated.status, 200);
  const result = await updated.json();
  assert.ok(result.lastEditedAt);
});

test("RN-05: recusa a segunda edição no mesmo dia", async () => {
  await Locale.deleteMany({});
  const created = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  await fetch(`${baseUrl}/locales/${locale._id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, description: "Primeira edição" }),
  });

  const updated = await fetch(`${baseUrl}/locales/${locale._id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, description: "Segunda edição" }),
  });
  assert.equal(updated.status, 409);
  assert.deepEqual(await updated.json(), {
    error: "Locale was already edited today!",
  });
});

test("RN-05: aceita edição em outro dia", async () => {
  await Locale.deleteMany({});
  const created = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();
  await Locale.findByIdAndUpdate(locale._id, {
    lastEditedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  });

  const updated = await fetch(`${baseUrl}/locales/${locale._id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, description: "Edição do novo dia" }),
  });
  assert.equal(updated.status, 200);
});

test("RN-05: recusa payload inválido antes da edição", async () => {
  await Locale.deleteMany({});
  const created = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const updated = await fetch(`${baseUrl}/locales/${locale._id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, lat: "inválida" }),
  });

  assert.equal(updated.status, 400);
  assert.deepEqual(await updated.json(), { error: "Validation error" });
});
