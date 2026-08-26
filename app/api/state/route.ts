export const dynamic = "force-dynamic";

import { getGoogleUser, googleEnvironment } from "../../google-auth";

type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
type D1 = {
  prepare(query: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown>;
};

type PortfolioState = {
  properties?: Array<Record<string, unknown>>;
  tenancies?: Array<Record<string, unknown>>;
  transactions?: Array<Record<string, unknown>>;
  recurringLoans?: Array<Record<string, unknown>>;
  compliance?: Array<Record<string, unknown>>;
  valuations?: Array<Record<string, unknown>>;
  maintenanceIssues?: Array<Record<string, unknown>>;
  financialModels?: Array<Record<string, unknown>>;
  mortgages?: Array<Record<string, unknown>>;
  contractors?: Array<Record<string, unknown>>;
  documents?: Array<Record<string, unknown>>;
  audit?: Array<Record<string, unknown>>;
  account?: Record<string, unknown>;
};

const schema = [
  `CREATE TABLE IF NOT EXISTS app_states (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner TEXT NOT NULL,
    portfolio TEXT NOT NULL,
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS app_states_owner_portfolio_idx
    ON app_states (owner, portfolio)`,
  `CREATE TABLE IF NOT EXISTS owners (
    email TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Portfolio owner',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS portfolios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_email TEXT NOT NULL,
    name TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'GBP',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_email) REFERENCES owners(email),
    UNIQUE(owner_email, name)
  )`,
  `CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    property_type TEXT NOT NULL,
    unit_count INTEGER NOT NULL DEFAULT 1 CHECK(unit_count > 0),
    occupied_count INTEGER NOT NULL DEFAULT 0 CHECK(occupied_count >= 0),
    value_pence INTEGER NOT NULL DEFAULT 0,
    monthly_rent_pence INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE INDEX IF NOT EXISTS properties_portfolio_idx ON properties(portfolio_id)`,
  `CREATE TABLE IF NOT EXISTS units (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    ordinal INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    UNIQUE(property_id, name)
  )`,
  `CREATE TABLE IF NOT EXISTS tenancies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    property_id INTEGER NOT NULL,
    unit_name TEXT NOT NULL,
    tenant_name TEXT NOT NULL,
    tenant_initials TEXT NOT NULL,
    tenant_email TEXT NOT NULL DEFAULT '',
    tenant_phone TEXT NOT NULL DEFAULT '',
    monthly_rent_pence INTEGER NOT NULL CHECK(monthly_rent_pence >= 0),
    due_day INTEGER NOT NULL CHECK(due_day BETWEEN 1 AND 31),
    payment_status TEXT NOT NULL CHECK(payment_status IN ('Paid','Due','Overdue')),
    next_due TEXT NOT NULL,
    start_date TEXT NOT NULL DEFAULT '',
    expiry_date TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE INDEX IF NOT EXISTS tenancies_portfolio_idx ON tenancies(portfolio_id)`,
  `CREATE TABLE IF NOT EXISTS ledger_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    property_id INTEGER,
    entry_date TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    amount_pence INTEGER NOT NULL CHECK(amount_pence >= 0),
    entry_kind TEXT NOT NULL CHECK(entry_kind IN ('income','expense')),
    reversed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE INDEX IF NOT EXISTS ledger_portfolio_date_idx
    ON ledger_entries(portfolio_id, entry_date)`,
  `CREATE TABLE IF NOT EXISTS recurring_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    property_id INTEGER,
    supplier TEXT NOT NULL,
    category TEXT NOT NULL,
    amount_pence INTEGER NOT NULL CHECK(amount_pence >= 0),
    repeat_every TEXT NOT NULL DEFAULT '1 Month',
    next_bill_date TEXT NOT NULL,
    reference TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE INDEX IF NOT EXISTS recurring_payments_portfolio_idx ON recurring_payments(portfolio_id, next_bill_date)`,
  `CREATE TABLE IF NOT EXISTS compliance_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    property_id INTEGER,
    compliance_type TEXT NOT NULL,
    coverage TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('Active','Expiring soon','Overdue')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE TABLE IF NOT EXISTS valuations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    property_id INTEGER,
    unit_name TEXT NOT NULL,
    valuation_date TEXT NOT NULL,
    amount_pence INTEGER NOT NULL CHECK(amount_pence >= 0),
    contact_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE TABLE IF NOT EXISTS maintenance_issues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    property_id INTEGER NOT NULL,
    unit_name TEXT NOT NULL DEFAULT '',
    issue_title TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL CHECK(priority IN ('Urgent','High','Routine')),
    tenant_name TEXT NOT NULL DEFAULT '',
    issue_status TEXT NOT NULL CHECK(issue_status IN ('New','Awaiting approval','In progress','Resolved')),
    reported_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE TABLE IF NOT EXISTS audit_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    event_date TEXT NOT NULL,
    action TEXT NOT NULL,
    detail TEXT NOT NULL,
    record_count INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    UNIQUE(portfolio_id, client_id)
  )`,
  `CREATE TABLE IF NOT EXISTS portfolio_sync (
    portfolio_id INTEGER PRIMARY KEY,
    status TEXT NOT NULL CHECK(status IN ('syncing','ready')),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
  )`,
];

async function identity(request: Request) {
  const googleUser = await getGoogleUser(request, await googleEnvironment());
  // Before Google sign-in was added, PropertyOS saved this owner's portfolio
  // under the authenticated account email. Keep using that exact identity so
  // the security upgrade reconnects the real portfolio instead of samples.
  return googleUser ? { email: googleUser.email, name: googleUser.name } : null;
}

async function database(): Promise<D1> {
  const { env } = await import("cloudflare:workers");
  return env.DB as D1;
}

async function ready(db: D1) {
  await db.batch(schema.map(sql => db.prepare(sql)));
  const columns = await db.prepare("PRAGMA table_info(properties)").all<{ name: string }>();
  if (!columns.results.some(column => column.name === "archived")) {
    await db.prepare("ALTER TABLE properties ADD COLUMN archived INTEGER NOT NULL DEFAULT 0").run();
  }
  const tenancyColumns = await db.prepare("PRAGMA table_info(tenancies)").all<{ name: string }>();
  if (!tenancyColumns.results.some(column => column.name === "start_date")) {
    await db.prepare("ALTER TABLE tenancies ADD COLUMN start_date TEXT NOT NULL DEFAULT ''").run();
  }
  if (!tenancyColumns.results.some(column => column.name === "expiry_date")) {
    await db.prepare("ALTER TABLE tenancies ADD COLUMN expiry_date TEXT NOT NULL DEFAULT ''").run();
  }
  if (!tenancyColumns.results.some(column => column.name === "tenant_email")) {
    await db.prepare("ALTER TABLE tenancies ADD COLUMN tenant_email TEXT NOT NULL DEFAULT ''").run();
  }
  if (!tenancyColumns.results.some(column => column.name === "tenant_phone")) {
    await db.prepare("ALTER TABLE tenancies ADD COLUMN tenant_phone TEXT NOT NULL DEFAULT ''").run();
  }
}

const text = (value: unknown, fallback = "") => String(value ?? fallback).trim();
const integer = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : fallback;
};
const poundsToPence = (value: unknown) => Math.max(0, Math.round((Number(value) || 0) * 100));
const penceToPounds = (value: unknown) => integer(value) / 100;

async function ensurePortfolio(db: D1, owner: { email: string; name: string }, name: string, account?: Record<string, unknown>) {
  const displayName = text(account?.name, owner.name);
  const role = text(account?.role, "Portfolio owner");
  await db.prepare(`INSERT INTO owners (email, display_name, role, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(email) DO UPDATE SET display_name=excluded.display_name, role=excluded.role, updated_at=CURRENT_TIMESTAMP`)
    .bind(owner.email, displayName, role).run();
  await db.prepare(`INSERT INTO portfolios (owner_email, name, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(owner_email, name) DO UPDATE SET updated_at=CURRENT_TIMESTAMP`)
    .bind(owner.email, name).run();
  const row = await db.prepare("SELECT id FROM portfolios WHERE owner_email=? AND name=?")
    .bind(owner.email, name).first<{ id: number }>();
  if (!row) throw new Error("Portfolio could not be created");
  return row.id;
}

async function writeRelational(db: D1, owner: { email: string; name: string }, portfolioName: string, state: PortfolioState) {
  const portfolioId = await ensurePortfolio(db, owner, portfolioName, state.account);
  await db.prepare(`INSERT INTO portfolio_sync (portfolio_id, status, updated_at)
    VALUES (?, 'syncing', CURRENT_TIMESTAMP)
    ON CONFLICT(portfolio_id) DO UPDATE SET status='syncing', updated_at=CURRENT_TIMESTAMP`)
    .bind(portfolioId).run();
  const properties = state.properties ?? [];
  const tenancies = state.tenancies ?? [];
  const transactions = state.transactions ?? [];
  const recurringLoans = state.recurringLoans ?? [];
  const compliance = state.compliance ?? [];
  const valuations = state.valuations ?? [];
  const maintenanceIssues=state.maintenanceIssues ?? [];
  const audit = state.audit ?? [];

  const statements: D1Statement[] = [
    db.prepare("DELETE FROM audit_events WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM compliance_items WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM valuations WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM maintenance_issues WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM ledger_entries WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM recurring_payments WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM tenancies WHERE portfolio_id=?").bind(portfolioId),
    db.prepare("DELETE FROM units WHERE property_id IN (SELECT id FROM properties WHERE portfolio_id=?)").bind(portfolioId),
    db.prepare("DELETE FROM properties WHERE portfolio_id=?").bind(portfolioId),
  ];

  for (const item of properties) {
    statements.push(db.prepare(`INSERT INTO properties
      (portfolio_id, client_id, name, address, property_type, unit_count, occupied_count, value_pence, monthly_rent_pence, archived)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), text(item.name, "Unnamed property"), text(item.address), text(item.type, "Single let"),
        Math.max(1, integer(item.units, 1)), Math.max(0, integer(item.occupied)), poundsToPence(item.value), poundsToPence(item.rent), item.archived ? 1 : 0));
  }
  await db.batch(statements);

  const propertyRows = await db.prepare("SELECT id, client_id, name, unit_count FROM properties WHERE portfolio_id=?")
    .bind(portfolioId).all<{ id: number; client_id: number; name: string; unit_count: number }>();
  const byName = new Map(propertyRows.results.map(row => [row.name.toLowerCase(), row]));
  const childStatements: D1Statement[] = [];

  for (const property of propertyRows.results) {
    const names = new Set(tenancies.filter(t => text(t.property).toLowerCase() === property.name.toLowerCase()).map(t => text(t.unit, "Whole property")));
    if (!names.size) names.add(property.unit_count === 1 ? "Whole property" : "Unit 1");
    let ordinal = 1;
    for (const name of names) childStatements.push(db.prepare("INSERT INTO units (property_id, name, ordinal) VALUES (?, ?, ?)").bind(property.id, name, ordinal++));
  }
  for (const item of tenancies) {
    const property = byName.get(text(item.property).toLowerCase());
    if (!property) continue;
    childStatements.push(db.prepare(`INSERT INTO tenancies
      (portfolio_id, client_id, property_id, unit_name, tenant_name, tenant_initials, tenant_email, tenant_phone, monthly_rent_pence, due_day, payment_status, next_due, start_date, expiry_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), property.id, text(item.unit, "Whole property"), text(item.tenant, "Unknown tenant"),
        text(item.initials), text(item.email), text(item.phone), poundsToPence(item.rent), Math.min(31, Math.max(1, integer(item.dueDay, 1))),
        ["Paid", "Due", "Overdue"].includes(text(item.status)) ? text(item.status) : "Due", text(item.nextDue), text(item.startDate), text(item.expiryDate)));
  }
  for (const item of transactions) {
    const property = byName.get(text(item.property).toLowerCase());
    childStatements.push(db.prepare(`INSERT INTO ledger_entries
      (portfolio_id, client_id, property_id, entry_date, description, category, amount_pence, entry_kind)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), property?.id ?? null, text(item.date), text(item.description), text(item.category, "Other"),
        poundsToPence(item.amount), item.kind === "expense" ? "expense" : "income"));
  }
  for (const item of recurringLoans) {
    const property = byName.get(text(item.property).toLowerCase());
    childStatements.push(db.prepare(`INSERT INTO recurring_payments
      (portfolio_id, client_id, property_id, supplier, category, amount_pence, repeat_every, next_bill_date, reference)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), property?.id ?? null, text(item.supplier, "Unknown supplier"),
        text(item.category, "Mortgage & Loan"), poundsToPence(item.amount), text(item.frequency, "1 Month"),
        text(item.nextPayment), text(item.reference)));
  }
  for (const item of compliance) {
    const property = byName.get(text(item.property).toLowerCase());
    childStatements.push(db.prepare(`INSERT INTO compliance_items
      (portfolio_id, client_id, property_id, compliance_type, coverage, expiry_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), property?.id ?? null, text(item.type), text(item.unit), text(item.expiry),
        ["Active", "Expiring soon", "Overdue"].includes(text(item.status)) ? text(item.status) : "Active"));
  }
  for (const item of valuations) {
    const property = byName.get(text(item.property).toLowerCase());
    childStatements.push(db.prepare(`INSERT INTO valuations
      (portfolio_id, client_id, property_id, unit_name, valuation_date, amount_pence, contact_name)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), property?.id ?? null, text(item.unit, text(item.property)),
        text(item.date), poundsToPence(item.amount), text(item.contact)));
  }
  for (const item of maintenanceIssues) {
    const property = byName.get(text(item.property).toLowerCase());
    if (!property) continue;
    childStatements.push(db.prepare(`INSERT INTO maintenance_issues
      (portfolio_id, client_id, property_id, unit_name, issue_title, description, priority, tenant_name, issue_status, reported_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), property.id, text(item.unit), text(item.title), text(item.description),
        ["Urgent","High","Routine"].includes(text(item.priority)) ? text(item.priority) : "Routine", text(item.tenant),
        ["New","Awaiting approval","In progress","Resolved"].includes(text(item.status)) ? text(item.status) : "New", text(item.reported)));
  }
  for (const item of audit) {
    childStatements.push(db.prepare(`INSERT INTO audit_events
      (portfolio_id, client_id, event_date, action, detail, record_count) VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(portfolioId, integer(item.id), text(item.date), text(item.action), text(item.detail), item.count == null ? null : integer(item.count)));
  }
  if (childStatements.length) await db.batch(childStatements);
  await db.prepare("UPDATE portfolio_sync SET status='ready', updated_at=CURRENT_TIMESTAMP WHERE portfolio_id=?")
    .bind(portfolioId).run();
  return portfolioId;
}

async function readRelational(db: D1, ownerEmail: string, portfolioName: string) {
  const portfolio = await db.prepare(`SELECT p.id, o.display_name, o.email, o.role
    FROM portfolios p
    JOIN owners o ON o.email=p.owner_email
    JOIN portfolio_sync s ON s.portfolio_id=p.id AND s.status='ready'
    WHERE p.owner_email=? AND p.name=?`).bind(ownerEmail, portfolioName)
    .first<{ id: number; display_name: string; email: string; role: string }>();
  if (!portfolio) return null;

  const [properties, tenancies, transactions, recurringLoans, compliance, valuations, maintenanceIssues, audit, snapshot] = await Promise.all([
    db.prepare(`SELECT client_id id, name, address, property_type type, unit_count units,
      occupied_count occupied, value_pence, monthly_rent_pence, archived
      FROM properties WHERE portfolio_id=? ORDER BY id`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT t.client_id id, t.tenant_name tenant, t.tenant_initials initials,
      t.tenant_email email, t.tenant_phone phone, p.name property,
      t.unit_name unit, t.monthly_rent_pence, t.due_day "dueDay", t.payment_status status, t.next_due "nextDue",
      t.start_date "startDate", t.expiry_date "expiryDate"
      FROM tenancies t JOIN properties p ON p.id=t.property_id
      WHERE t.portfolio_id=? ORDER BY t.id`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT l.client_id id, l.entry_date date, l.description, l.category,
      COALESCE(p.name,'Unallocated') property, l.amount_pence, l.entry_kind kind
      FROM ledger_entries l LEFT JOIN properties p ON p.id=l.property_id
      WHERE l.portfolio_id=? AND l.reversed_at IS NULL ORDER BY l.id DESC`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT r.client_id id, COALESCE(p.name,'Portfolio / no property') property, r.supplier,
      r.category, r.amount_pence, r.repeat_every frequency, r.next_bill_date nextPayment, r.reference
      FROM recurring_payments r LEFT JOIN properties p ON p.id=r.property_id
      WHERE r.portfolio_id=? ORDER BY r.next_bill_date ASC`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT c.client_id id, c.compliance_type type, COALESCE(p.name,'Unallocated') property,
      c.coverage unit, c.expiry_date expiry, c.status
      FROM compliance_items c LEFT JOIN properties p ON p.id=c.property_id
      WHERE c.portfolio_id=? ORDER BY c.id`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT v.client_id id, COALESCE(p.name,'Unallocated') property, v.unit_name unit,
      v.valuation_date date, v.amount_pence, v.contact_name contact
      FROM valuations v LEFT JOIN properties p ON p.id=v.property_id
      WHERE v.portfolio_id=? ORDER BY v.id DESC`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT m.client_id id, p.name property, m.unit_name unit, m.issue_title title,
      m.description, m.priority, m.tenant_name tenant, m.issue_status status, m.reported_at reported
      FROM maintenance_issues m JOIN properties p ON p.id=m.property_id
      WHERE m.portfolio_id=? ORDER BY m.id DESC`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare(`SELECT client_id id, event_date date, action, detail, record_count count
      FROM audit_events WHERE portfolio_id=? ORDER BY id DESC`).bind(portfolio.id).all<Record<string, unknown>>(),
    db.prepare("SELECT payload FROM app_states WHERE owner=? AND portfolio=?").bind(ownerEmail, portfolioName).first<{ payload: string }>(),
  ]);
  let extras: PortfolioState = {};
  try { extras = JSON.parse(snapshot?.payload || "{}") as PortfolioState; } catch {}

  return {
    properties: properties.results.map(row => ({ ...row, archived: Boolean(row.archived), value: penceToPounds(row.value_pence), rent: penceToPounds(row.monthly_rent_pence), value_pence: undefined, monthly_rent_pence: undefined })),
    tenancies: tenancies.results.map(row => ({ ...row, rent: penceToPounds(row.monthly_rent_pence), monthly_rent_pence: undefined })),
    transactions: transactions.results.map(row => ({ ...row, amount: penceToPounds(row.amount_pence), amount_pence: undefined })),
    recurringLoans: recurringLoans.results.map(row => ({ ...row, amount: penceToPounds(row.amount_pence), amount_pence: undefined })),
    compliance: compliance.results,
    valuations: valuations.results.map(row => ({ ...row, amount: penceToPounds(row.amount_pence), amount_pence: undefined })),
    maintenanceIssues: maintenanceIssues.results,
    audit: audit.results,
    financialModels: extras.financialModels || [],
    mortgages: extras.mortgages || [],
    contractors: extras.contractors || [],
    documents: extras.documents || [],
    account: { name: portfolio.display_name, email: portfolio.email, role: portfolio.role },
  };
}

export async function GET(request: Request) {
  const user = await identity(request);
  if (!user) return Response.json({ error: "Sign in with Google is required." }, { status: 401 });
  const db = await database();
  await ready(db);
  const portfolio = new URL(request.url).searchParams.get("portfolio") || "Omkar Properties Ltd";
  let data = await readRelational(db, user.email, portfolio);

  if (!data) {
    const legacy = await db.prepare("SELECT payload FROM app_states WHERE owner=? AND portfolio=?")
      .bind(user.email, portfolio).first<{ payload: string }>();
    if (legacy) {
      const state = JSON.parse(legacy.payload) as PortfolioState;
      await writeRelational(db, user, portfolio, state);
      data = await readRelational(db, user.email, portfolio);
    }
  }
  return Response.json({ user, portfolio, exists: Boolean(data), data, storageModel: "relational-v1" }, {
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
  });
}

export async function POST(request: Request) {
  const user = await identity(request);
  if (!user) return Response.json({ error: "Sign in with Google is required." }, { status: 401 });
  const db = await database();
  await ready(db);
  const body = await request.json() as { portfolio?: string; data?: PortfolioState };
  const portfolio = body.portfolio?.trim();
  if (!portfolio || !body.data) return Response.json({ error: "Portfolio and data are required" }, { status: 400 });
  const payload = JSON.stringify(body.data);
  if (payload.length > 1_500_000) return Response.json({ error: "Portfolio data is too large" }, { status: 413 });

  // Keep the former snapshot updated as a recovery source while relational storage is introduced.
  await db.prepare(`INSERT INTO app_states (owner, portfolio, payload, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(owner, portfolio) DO UPDATE SET payload=excluded.payload, updated_at=CURRENT_TIMESTAMP`)
    .bind(user.email, portfolio, payload).run();
  await writeRelational(db, user, portfolio, body.data);

  return Response.json({
    ok: true,
    portfolio,
    storageModel: "relational-v1",
    counts: {
      properties: body.data.properties?.length ?? 0,
      tenancies: body.data.tenancies?.length ?? 0,
      transactions: body.data.transactions?.length ?? 0,
    },
    savedAt: new Date().toISOString(),
  }, { headers: { "Cache-Control": "no-store" } });
}
