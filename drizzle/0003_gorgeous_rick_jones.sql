ALTER TABLE "admin_sessions" ADD COLUMN "is_guest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "is_guest" boolean DEFAULT false NOT NULL;