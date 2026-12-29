CREATE TABLE "activity_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_name" varchar(24) NOT NULL,
	"action" varchar(40) NOT NULL,
	"target" varchar(80),
	"detail" varchar(240),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"admin_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" varchar(24) NOT NULL,
	"username_key" varchar(24) NOT NULL,
	"password_hash" text NOT NULL,
	"role" varchar(10) DEFAULT 'admin' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	CONSTRAINT "admins_username_key_unique" UNIQUE("username_key")
);
--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(80) NOT NULL,
	"body" varchar(600) NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"created_by" varchar(24),
	"published_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "intro" varchar(320);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "promo_title" varchar(80);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "promo_body" varchar(400);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "promo_cta" varchar(40);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "promo_href" varchar(120);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "hero_image" varchar(4000);--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "featured" jsonb;--> statement-breakpoint
ALTER TABLE "clan" ADD COLUMN "stats_override" jsonb;--> statement-breakpoint
ALTER TABLE "scrims" ADD COLUMN "duration" integer;--> statement-breakpoint
ALTER TABLE "scrims" ADD COLUMN "location" varchar(120);--> statement-breakpoint
ALTER TABLE "scrims" ADD COLUMN "status" varchar(10) DEFAULT 'SCHEDULED' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email" varchar(160);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatar" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "status" varchar(10) DEFAULT 'ACTIVE' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_member" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "rr_adjust" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "rank_override" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "admin_note" varchar(240);--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_created_idx" ON "activity_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "admin_sessions_admin_idx" ON "admin_sessions" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "announcements_published_idx" ON "announcements" USING btree ("published_at");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE("email");