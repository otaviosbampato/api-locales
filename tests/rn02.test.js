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
  await Locale.init();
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

test("RN-02: lista locais paginados", async () => {
  await Locale.deleteMany({});

  for (let index = 0; index < 3; index++) {
    await fetch(`${baseUrl}/locales`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...body,
        name: `Parque ${index}`,
        lat: body.lat + index * 0.01,
      }),
    });
  }

  const response = await fetch(`${baseUrl}/locales?page=1&limit=2`);
  assert.equal(response.status, 200);
  const page = await response.json();
  assert.equal(page.page, 1);
  assert.equal(page.limit, 2);
  assert.equal(page.total, 3);
  assert.equal(page.totalPages, 2);
  assert.equal(page.data.length, 2);
});

test("RN-02: normaliza paginação inválida", async () => {
  await Locale.deleteMany({});

  const response = await fetch(`${baseUrl}/locales?page=0&limit=500`);
  assert.equal(response.status, 200);
  const page = await response.json();
  assert.equal(page.page, 1);
  assert.equal(page.limit, 100);
});

test("RN-02: consulta um local pelo ID", async () => {
  await Locale.deleteMany({});
  const created = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const locale = await created.json();

  const response = await fetch(`${baseUrl}/locales/${locale._id}`);
  assert.equal(response.status, 200);
  assert.equal((await response.json())._id, locale._id);
});

test("RN-02: rejeita ID inválido e informa local inexistente", async () => {
  await Locale.deleteMany({});

  const invalid = await fetch(`${baseUrl}/locales/invalid`);
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: "Invalid ID!" });

  const missing = await fetch(`${baseUrl}/locales/507f1f77bcf86cd799439011`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: "Locale not found!" });
});
