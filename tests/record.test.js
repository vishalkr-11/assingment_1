const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const User = require("../src/models/user.model");
const FinancialRecord = require("../src/models/record.model");

let viewerToken, analystToken, adminToken;

beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/finance_test";
  await mongoose.connect(uri);

  await User.deleteMany({ email: /@rectest\.com$/ });
  await FinancialRecord.deleteMany({});

  // viewer
  const v = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: "Viewer", email: "viewer@rectest.com", password: "Test1234!" });
  viewerToken = v.body.data.accessToken;

  // analyst
  const a = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: "Analyst", email: "analyst@rectest.com", password: "Test1234!" });
  await User.findByIdAndUpdate(a.body.data.user._id, { role: "analyst" });
  const aLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: "analyst@rectest.com", password: "Test1234!" });
  analystToken = aLogin.body.data.accessToken;

  // admin
  const ad = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: "Admin", email: "admin@rectest.com", password: "Test1234!" });
  await User.findByIdAndUpdate(ad.body.data.user._id, { role: "admin" });
  const adLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: "admin@rectest.com", password: "Test1234!" });
  adminToken = adLogin.body.data.accessToken;
});

afterAll(async () => {
  await User.deleteMany({ email: /@rectest\.com$/ });
  await FinancialRecord.deleteMany({});
  await mongoose.connection.close();
});

const sampleRecord = {
  title: "January Salary",
  amount: 5000,
  type: "income",
  category: "salary",
  date: "2024-01-15",
};

describe("POST /api/v1/records", () => {
  afterEach(() => FinancialRecord.deleteMany({}));

  it("analyst can create a record", async () => {
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(sampleRecord);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.record.title).toBe(sampleRecord.title);
  });

  it("admin can create a record", async () => {
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(sampleRecord);

    expect(res.statusCode).toBe(201);
  });

  it("viewer gets 403", async () => {
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${viewerToken}`)
      .send(sampleRecord);

    expect(res.statusCode).toBe(403);
  });

  it("rejects missing amount", async () => {
    const { amount, ...noAmount } = sampleRecord;
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(noAmount);

    expect(res.statusCode).toBe(422);
  });

  it("rejects invalid type", async () => {
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send({ ...sampleRecord, type: "whatever" });

    expect(res.statusCode).toBe(422);
  });
});

describe("GET /api/v1/records", () => {
  beforeAll(async () => {
    await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(sampleRecord);

    await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send({ title: "Office Rent", amount: 1200, type: "expense", category: "rent", date: "2024-01-05" });
  });

  it("viewer can list records", async () => {
    const res = await request(app)
      .get("/api/v1/records")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.records)).toBe(true);
    expect(res.body.meta.total).toBeGreaterThan(0);
  });

  it("filters by type", async () => {
    const res = await request(app)
      .get("/api/v1/records?type=income")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    res.body.data.records.forEach((r) => expect(r.type).toBe("income"));
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get("/api/v1/records");
    expect(res.statusCode).toBe(401);
  });

  it("paginates results", async () => {
    const res = await request(app)
      .get("/api/v1/records?page=1&limit=1")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.records.length).toBeLessThanOrEqual(1);
    expect(res.body.meta.page).toBe(1);
  });
});

describe("PUT /api/v1/records/:id", () => {
  let recordId;

  beforeEach(async () => {
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(sampleRecord);
    recordId = res.body.data.record._id;
  });

  afterEach(() => FinancialRecord.deleteMany({}));

  it("analyst updates own record", async () => {
    const res = await request(app)
      .put(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${analystToken}`)
      .send({ amount: 6000 });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.record.amount).toBe(6000);
  });

  it("viewer can't update", async () => {
    const res = await request(app)
      .put(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({ amount: 9999 });

    expect(res.statusCode).toBe(403);
  });

  it("returns 422 for invalid mongo ID", async () => {
    const res = await request(app)
      .put("/api/v1/records/not-an-id")
      .set("Authorization", `Bearer ${analystToken}`)
      .send({ amount: 100 });

    expect(res.statusCode).toBe(422);
  });
});

describe("DELETE /api/v1/records/:id (soft delete)", () => {
  let recordId;

  beforeEach(async () => {
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(sampleRecord);
    recordId = res.body.data.record._id;
  });

  afterEach(() => FinancialRecord.deleteMany({}));

  it("analyst soft-deletes own record", async () => {
    const res = await request(app)
      .delete(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.deletedAt).toBeDefined();

    // make sure it doesn't show up in the list anymore
    const list = await request(app)
      .get("/api/v1/records")
      .set("Authorization", `Bearer ${viewerToken}`);

    const ids = list.body.data.records.map((r) => r._id);
    expect(ids).not.toContain(recordId);
  });

  it("viewer can't delete", async () => {
    const res = await request(app)
      .delete(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(403);
  });
});

describe("GET /api/v1/records/:id", () => {
  let recordId;

  beforeEach(async () => {
    // Analyst creates a record
    const res = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(sampleRecord);
    recordId = res.body.data.record._id;
  });

  afterEach(() => FinancialRecord.deleteMany({}));

  it("analyst can fetch their own record", async () => {
    const res = await request(app)
      .get(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.record._id).toBe(recordId);
  });

  it("admin can fetch any record", async () => {
    const res = await request(app)
      .get(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
  });

  it("viewer gets 403 when trying to fetch someone else's record", async () => {
    const res = await request(app)
      .get(`/api/v1/records/${recordId}`)
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(403);
  });
});
