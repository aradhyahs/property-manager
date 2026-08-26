CREATE TABLE `rent_reminder_settings` (
  `portfolio_id` integer PRIMARY KEY NOT NULL,
  `enabled` integer DEFAULT false NOT NULL,
  `sender_name` text DEFAULT 'PropertyOS' NOT NULL,
  `reply_to` text DEFAULT '' NOT NULL,
  `five_day_enabled` integer DEFAULT true NOT NULL,
  `one_day_enabled` integer DEFAULT true NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `rent_reminder_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `portfolio_id` integer NOT NULL,
  `tenancy_client_id` integer NOT NULL,
  `due_date` text NOT NULL,
  `days_before` integer NOT NULL,
  `recipient_email` text NOT NULL,
  `provider_id` text DEFAULT '' NOT NULL,
  `status` text NOT NULL,
  `sent_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `error_message` text DEFAULT '' NOT NULL,
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rent_reminder_log_occurrence_idx` ON `rent_reminder_log` (`portfolio_id`,`tenancy_client_id`,`due_date`,`days_before`);
