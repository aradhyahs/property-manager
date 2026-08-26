PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS owners (
  email TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Portfolio owner',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_email TEXT NOT NULL REFERENCES owners(email),
  name TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GBP',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(owner_email, name)
);

CREATE TABLE IF NOT EXISTS properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  property_type TEXT NOT NULL,
  unit_count INTEGER NOT NULL DEFAULT 1 CHECK(unit_count > 0),
  occupied_count INTEGER NOT NULL DEFAULT 0 CHECK(occupied_count >= 0),
  value_pence INTEGER NOT NULL DEFAULT 0,
  monthly_rent_pence INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(portfolio_id, client_id)
);

CREATE INDEX IF NOT EXISTS properties_portfolio_idx ON properties(portfolio_id);

CREATE TABLE IF NOT EXISTS units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  ordinal INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(property_id, name)
);

CREATE TABLE IF NOT EXISTS tenancies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  unit_name TEXT NOT NULL,
  tenant_name TEXT NOT NULL,
  tenant_initials TEXT NOT NULL,
  monthly_rent_pence INTEGER NOT NULL CHECK(monthly_rent_pence >= 0),
  due_day INTEGER NOT NULL CHECK(due_day BETWEEN 1 AND 31),
  payment_status TEXT NOT NULL CHECK(payment_status IN ('Paid','Due','Overdue')),
  next_due TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(portfolio_id, client_id)
);

CREATE INDEX IF NOT EXISTS tenancies_portfolio_idx ON tenancies(portfolio_id);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL,
  property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL,
  entry_date TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  amount_pence INTEGER NOT NULL CHECK(amount_pence >= 0),
  entry_kind TEXT NOT NULL CHECK(entry_kind IN ('income','expense')),
  reversed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(portfolio_id, client_id)
);

CREATE INDEX IF NOT EXISTS ledger_portfolio_date_idx ON ledger_entries(portfolio_id, entry_date);

CREATE TABLE IF NOT EXISTS compliance_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL,
  property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL,
  compliance_type TEXT NOT NULL,
  coverage TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('Active','Expiring soon','Overdue')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(portfolio_id, client_id)
);

CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL,
  event_date TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  record_count INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(portfolio_id, client_id)
);

CREATE TABLE IF NOT EXISTS portfolio_sync (
  portfolio_id INTEGER PRIMARY KEY REFERENCES portfolios(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK(status IN ('syncing','ready')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
