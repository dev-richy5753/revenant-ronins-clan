ALTER TABLE "admins" ADD COLUMN "email" varchar(160);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "owner_seeded" boolean DEFAULT false NOT NULL;