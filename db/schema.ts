import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const appStates = sqliteTable("app_states", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  owner: text("owner").notNull(),
  portfolio: text("portfolio").notNull(),
  payload: text("payload").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  ownerPortfolio: uniqueIndex("app_states_owner_portfolio_idx").on(table.owner, table.portfolio),
}));

export const owners = sqliteTable("owners", {
  email: text("email").primaryKey(),
  displayName: text("display_name").notNull(),
  role: text("role").notNull().default("Portfolio owner"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const portfolios = sqliteTable("portfolios", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ownerEmail: text("owner_email").notNull().references(() => owners.email),
  name: text("name").notNull(),
  currency: text("currency").notNull().default("GBP"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, table => ({
  ownerName: uniqueIndex("portfolios_owner_name_idx").on(table.ownerEmail, table.name),
}));

export const properties = sqliteTable("properties", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  portfolioId: integer("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  clientId: integer("client_id").notNull(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  propertyType: text("property_type").notNull(),
  unitCount: integer("unit_count").notNull().default(1),
  occupiedCount: integer("occupied_count").notNull().default(0),
  valuePence: integer("value_pence").notNull().default(0),
  monthlyRentPence: integer("monthly_rent_pence").notNull().default(0),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
});

export const tenancies = sqliteTable("tenancies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  portfolioId: integer("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  clientId: integer("client_id").notNull(),
  propertyId: integer("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  unitName: text("unit_name").notNull(),
  tenantName: text("tenant_name").notNull(),
  monthlyRentPence: integer("monthly_rent_pence").notNull(),
  dueDay: integer("due_day").notNull(),
  paymentStatus: text("payment_status").notNull(),
  nextDue: text("next_due").notNull(),
});

export const ledgerEntries = sqliteTable("ledger_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  portfolioId: integer("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  clientId: integer("client_id").notNull(),
  propertyId: integer("property_id").references(() => properties.id, { onDelete: "set null" }),
  entryDate: text("entry_date").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  amountPence: integer("amount_pence").notNull(),
  entryKind: text("entry_kind").notNull(),
  reversedAt: text("reversed_at"),
});

export const rentReminderSettings = sqliteTable("rent_reminder_settings", {
  portfolioId: integer("portfolio_id").primaryKey().references(() => portfolios.id, { onDelete: "cascade" }),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
  senderName: text("sender_name").notNull().default("PropertyOS"),
  replyTo: text("reply_to").notNull().default(""),
  fiveDayEnabled: integer("five_day_enabled", { mode: "boolean" }).notNull().default(true),
  oneDayEnabled: integer("one_day_enabled", { mode: "boolean" }).notNull().default(true),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const rentReminderLog = sqliteTable("rent_reminder_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  portfolioId: integer("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  tenancyClientId: integer("tenancy_client_id").notNull(),
  dueDate: text("due_date").notNull(),
  daysBefore: integer("days_before").notNull(),
  recipientEmail: text("recipient_email").notNull(),
  providerId: text("provider_id").notNull().default(""),
  status: text("status").notNull(),
  sentAt: text("sent_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  errorMessage: text("error_message").notNull().default(""),
}, table => ({
  reminderOccurrence: uniqueIndex("rent_reminder_log_occurrence_idx")
    .on(table.portfolioId, table.tenancyClientId, table.dueDate, table.daysBefore),
}));
