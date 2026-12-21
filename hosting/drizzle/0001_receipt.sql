ALTER TABLE runs ADD COLUMN receipt TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS run_receipt ON runs(receipt);
