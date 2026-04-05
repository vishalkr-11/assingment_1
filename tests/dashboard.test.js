const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const User = require("../src/models/user.model");
const FinancialRecord = require("../src/models/record.model");

let viewerToken, analystToken, adminToken;

beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/finance_test";
  await mongoose.connect(uri);

  await User.deleteMany({ email: /@dashtest\.com$/ });
  await FinancialRecord.deleteMany({});

  const v = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: "Viewer", email: "viewer@dashtest.com", password: "Test1234!" });
  viewerToken = v.body.data.accessToken;

  const a = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: "Analyst", email: "analyst@dashtest.com", password: "Test1234!" });
  await User.findByIdAndUpdate(a.body.data.user._id, { role: "analyst" });
  const aLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: "analyst@dashtest.com", password: "Test1234!" });
  analystToken = aLogin.body.data.accessToken;

  const ad = await request(app)
    .post("/api/v1/auth/register")
    .send({ name: "Admin", email: "admin@dashtest.com", password: "Test1234!" });
  await User.findByIdAndUpdate(ad.body.data.user._id, { role: "admin" });
  const adLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: "admin@dashtest.com", password: "Test1234!" });
  adminToken = adLogin.body.data.accessToken;

  // seed some records
  const records = [
    { title: "Salary Jan", amount: 5000, type: "income", category: "salary", date: "2024-01-10" },
    { title: "Salary Feb", amount: 5000, type: "income", category: "salary", date: "2024-02-10" },
    { title: "Rent Jan", amount: 1500, type: "expense", category: "rent", date: "2024-01-05" },
    { title: "Food Jan", amount: 300, type: "expense", category: "food", date: "2024-01-20" },
    { title: "Freelance", amount: 2000, type: "income", category: "freelance", date: "2024-01-25" },
  ];

  for (const r of records) {
    await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${analystToken}`)
      .send(r);
  }
});

afterAll(async () => {
  await User.deleteMany({ email: /@dashtest\.com$/ });
  await FinancialRecord.deleteMany({});
  await mongoose.connection.close();
});

describe("GET /api/v1/dashboard/summary", () => {
  it("analyst gets the summary", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/summary")
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.summary.totalIncome).toBeGreaterThan(0);
    expect(res.body.data.summary).toHaveProperty("netBalance");
    expect(res.body.data.summary).toHaveProperty("totalExpenses");
  });

  it("admin gets the summary", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/summary")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
  });

  it("viewer is blocked", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/summary")
      .set("Authorization", `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(403);
  });

  it("unauthenticated gets 401", async () => {
    const res = await request(app).get("/api/v1/dashboard/summary");
    expect(res.statusCode).toBe(401);
  });

  it("date range filter works", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/summary?startDate=2024-01-01&endDate=2024-01-31")
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    // jan income: 5000 + 2000 = 7000
    expect(res.body.data.summary.totalIncome).toBe(7000);
  });
});

describe("GET /api/v1/dashboard/categories", () => {
  it("returns category breakdown", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/categories")
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.breakdown)).toBe(true);
    expect(res.body.data.breakdown.length).toBeGreaterThan(0);
    expect(res.body.data.breakdown[0]).toHaveProperty("category");
  });
});

describe("GET /api/v1/dashboard/monthly-trends", () => {
  it("returns all 12 months", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/monthly-trends?year=2024")
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.trends).toHaveLength(12);
    expect(res.body.data.trends[0]).toHaveProperty("income");
    expect(res.body.data.trends[0]).toHaveProperty("expenses");
    expect(res.body.data.trends[0]).toHaveProperty("net");
  });

  it("january has correct income", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/monthly-trends?year=2024")
      .set("Authorization", `Bearer ${analystToken}`);

    const jan = res.body.data.trends.find((t) => t.month === 1);
    expect(jan.income).toBe(7000);
  });
});

describe("GET /api/v1/dashboard/recent", () => {
  it("returns recent transactions", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/recent?limit=3")
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.transactions.length).toBeLessThanOrEqual(3);
  });
});

describe("GET /api/v1/dashboard/top-categories", () => {
  it("returns top spending categories", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard/top-categories?limit=3")
      .set("Authorization", `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.topCategories)).toBe(true);
    // rent (1500) should be #1 expense category
    expect(res.body.data.topCategories[0].category).toBe("rent");
  });
});
