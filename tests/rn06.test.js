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

test("RN-06: exclui um local existente", async () => {
  await Locale.deleteMany({});
  const created = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(created.status, 201);
  const locale = await created.json();

  const deleted = await fetch(`${baseUrl}/locales/${locale._id}`, {
    method: "DELETE",
  });

  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), "");
  assert.equal(await Locale.findById(locale._id), null);

  const lookup = await fetch(`${baseUrl}/locales/${locale._id}`);
  assert.equal(lookup.status, 404);
});

test("RN-06: recusa ID inválido", async () => {
  const deleted = await fetch(`${baseUrl}/locales/id-invalido`, {
    method: "DELETE",
  });

  assert.equal(deleted.status, 400);
  assert.deepEqual(await deleted.json(), { error: "Invalid ID!" });
});

test("RN-06: retorna 404 para local inexistente", async () => {
  await Locale.deleteMany({});
  const deleted = await fetch(
    `${baseUrl}/locales/6b044af40ffca8b2224f1034`,
    { method: "DELETE" }
  );

  assert.equal(deleted.status, 404);
  assert.deepEqual(await deleted.json(), { error: "Locale not found!" });
});
