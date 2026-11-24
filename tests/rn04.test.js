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

test("RN-04: edita um local existente", async () => {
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
    body: JSON.stringify({
      ...body,
      description: "Descrição atualizada",
    }),
  });

  assert.equal(updated.status, 200);
  const result = await updated.json();
  assert.equal(result.description, "Descrição atualizada");
  assert.equal(result._id, locale._id);
});

test("RN-04: rejeita edição com ID inválido", async () => {
  await Locale.deleteMany({});

  const response = await fetch(`${baseUrl}/locales/invalid`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Invalid ID!" });
});

test("RN-04: informa local inexistente na edição", async () => {
  await Locale.deleteMany({});

  const response = await fetch(
    `${baseUrl}/locales/507f1f77bcf86cd799439011`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Locale not found!" });
});
