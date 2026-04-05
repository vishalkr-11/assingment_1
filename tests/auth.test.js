const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const User = require("../src/models/user.model");

beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/finance_test";
  await mongoose.connect(uri);
});

afterAll(async () => {
  await User.deleteMany({ email: /@test\.com$/ });
  await mongoose.connection.close();
});

afterEach(async () => {
  await User.deleteMany({ email: /@test\.com$/ });
});

const user = {
  name: "Test User",
  email: "testuser@test.com",
  password: "Test1234!",
};

describe("POST /api/v1/auth/register", () => {
  it("registers a new user and returns tokens", async () => {
    const res = await request(app).post("/api/v1/auth/register").send(user);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.role).toBe("viewer");
  });

  it("rejects invalid email", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...user, email: "notanemail" });

    expect(res.statusCode).toBe(422);
  });

  it("rejects weak password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...user, password: "weak" });

    expect(res.statusCode).toBe(422);
    expect(res.body.errors[0].field).toBe("password");
  });

  it("rejects duplicate email", async () => {
    await request(app).post("/api/v1/auth/register").send(user);
    const res = await request(app).post("/api/v1/auth/register").send(user);
    expect(res.statusCode).toBe(409);
  });

  it("rejects missing fields", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "x@test.com" });

    expect(res.statusCode).toBe(422);
  });
});

describe("POST /api/v1/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/v1/auth/register").send(user);
  });

  it("logs in with correct credentials", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: user.email, password: user.password });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it("rejects wrong password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: user.email, password: "BadPass123" });

    expect(res.statusCode).toBe(401);
  });

  it("rejects non-existent user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "ghost@test.com", password: "Test1234!" });

    expect(res.statusCode).toBe(401);
  });
});

describe("GET /api/v1/auth/me", () => {
  let token;

  beforeEach(async () => {
    const res = await request(app).post("/api/v1/auth/register").send(user);
    token = res.body.data.accessToken;
  });

  it("returns own profile when authenticated", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.user.email).toBe(user.email);
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.statusCode).toBe(401);
  });

  it("returns 401 with garbage token", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer not.a.real.token");

    expect(res.statusCode).toBe(401);
  });
});

describe("POST /api/v1/auth/logout", () => {
  it("logs out successfully", async () => {
    const reg = await request(app).post("/api/v1/auth/register").send(user);
    const token = reg.body.data.accessToken;

    const res = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
  });
});
