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

const parkBody = {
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

test("RN-01: cadastra um local válido", async () => {
  await Locale.deleteMany({});

  const response = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(parkBody),
  });

  assert.equal(response.status, 201);
  const locale = await response.json();
  assert.match(locale._id, /^[a-f\d]{24}$/i);
  assert.equal(locale.name, parkBody.name);
  assert.deepEqual(locale.location.coordinates, [parkBody.lon, parkBody.lat]);
});

test("RN-01: recusa campos inválidos", async () => {
  await Locale.deleteMany({});

  const invalidCases = [
    { ...parkBody, lat: "inválida" },
    { ...parkBody, description: "" },
    { ...parkBody, category: "trail", environment: "urban" },
  ];

  for (const body of invalidCases) {
    await Locale.deleteMany({});
    const response = await fetch(`${baseUrl}/locales`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.deepEqual(await response.json(), { error: "Validation error" });
  }
});

test("RN-01: recusa coordenadas fora dos limites", async () => {
  await Locale.deleteMany({});

  for (const [field, value] of [["lat", 91], ["lon", -181]]) {
    const response = await fetch(`${baseUrl}/locales`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...parkBody, [field]: value }),
    });
    assert.equal(response.status, 400);
  }
});

test("RN-01: limita o nome a 255 caracteres", async () => {
  await Locale.deleteMany({});

  const accepted = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...parkBody, name: "A".repeat(255) }),
  });
  assert.equal(accepted.status, 201);

  await Locale.deleteMany({});

  const rejected = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...parkBody, name: "A".repeat(256) }),
  });
  assert.equal(rejected.status, 400);
  assert.deepEqual(await rejected.json(), { error: "Validation error" });
});
