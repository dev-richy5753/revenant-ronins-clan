CREATE TABLE "clan" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"motto" varchar(120) NOT NULL,
	"about" varchar(900) NOT NULL,
	"recruiting" boolean DEFAULT true NOT NULL,
	"requirements" varchar(900) NOT NULL,
	"discord_url" varchar(200),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "duels" (
	"id" serial PRIMARY KEY NOT NULL,
	"challenger_id" integer NOT NULL,
	"opponent_id" integer NOT NULL,
	"rules" varchar(24) NOT NULL,
	"map" varchar(32) NOT NULL,
	"stake" integer NOT NULL,
	"message" varchar(160),
	"status" varchar(10) DEFAULT 'PENDING' NOT NULL,
	"challenger_score" integer,
	"opponent_score" integer,
	"winner_id" integer,
	"reported_by_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "loadout_salutes" (
	"loadout_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	CONSTRAINT "loadout_salutes_loadout_id_user_id_pk" PRIMARY KEY("loadout_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "loadouts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" varchar(40) NOT NULL,
	"weapon" varchar(32) NOT NULL,
	"weapon_class" varchar(10) NOT NULL,
	"mode" varchar(2) NOT NULL,
	"attachments" jsonb NOT NULL,
	"notes" varchar(400),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"mode" varchar(2) NOT NULL,
	"game_mode" varchar(24) NOT NULL,
	"map" varchar(32) NOT NULL,
	"kind" varchar(12) NOT NULL,
	"won" boolean NOT NULL,
	"placement" integer,
	"kills" integer NOT NULL,
	"deaths" integer NOT NULL,
	"assists" integer NOT NULL,
	"mvp" boolean DEFAULT false NOT NULL,
	"points" integer NOT NULL,
	"notes" varchar(280),
	"played_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scrim_rsvps" (
	"scrim_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scrim_rsvps_scrim_id_user_id_pk" PRIMARY KEY("scrim_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "scrims" (
	"id" serial PRIMARY KEY NOT NULL,
	"host_id" integer NOT NULL,
	"title" varchar(60) NOT NULL,
	"kind" varchar(12) NOT NULL,
	"mode" varchar(2) NOT NULL,
	"opponent" varchar(40),
	"format" varchar(80),
	"slots" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"notes" varchar(500),
	"our_score" integer,
	"their_score" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" varchar(16) NOT NULL,
	"username_key" varchar(16) NOT NULL,
	"password_hash" text,
	"ign" varchar(24),
	"role" varchar(10) DEFAULT 'member' NOT NULL,
	"tier" varchar(6) DEFAULT 'TRIAL' NOT NULL,
	"main" varchar(2) DEFAULT 'MP' NOT NULL,
	"play_role" varchar(24),
	"codm_rank" varchar(16),
	"weapon" varchar(32),
	"codm_uid" varchar(24),
	"bio" varchar(240),
	"crest_motif" varchar(12) NOT NULL,
	"crest_ring" varchar(12) NOT NULL,
	"crest_count" integer NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_key_unique" UNIQUE("username_key")
);
--> statement-breakpoint
ALTER TABLE "duels" ADD CONSTRAINT "duels_challenger_id_users_id_fk" FOREIGN KEY ("challenger_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duels" ADD CONSTRAINT "duels_opponent_id_users_id_fk" FOREIGN KEY ("opponent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duels" ADD CONSTRAINT "duels_winner_id_users_id_fk" FOREIGN KEY ("winner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duels" ADD CONSTRAINT "duels_reported_by_id_users_id_fk" FOREIGN KEY ("reported_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadout_salutes" ADD CONSTRAINT "loadout_salutes_loadout_id_loadouts_id_fk" FOREIGN KEY ("loadout_id") REFERENCES "public"."loadouts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadout_salutes" ADD CONSTRAINT "loadout_salutes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loadouts" ADD CONSTRAINT "loadouts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scrim_rsvps" ADD CONSTRAINT "scrim_rsvps_scrim_id_scrims_id_fk" FOREIGN KEY ("scrim_id") REFERENCES "public"."scrims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scrim_rsvps" ADD CONSTRAINT "scrim_rsvps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scrims" ADD CONSTRAINT "scrims_host_id_users_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "duels_challenger_idx" ON "duels" USING btree ("challenger_id");--> statement-breakpoint
CREATE INDEX "duels_opponent_idx" ON "duels" USING btree ("opponent_id");--> statement-breakpoint
CREATE INDEX "loadouts_user_idx" ON "loadouts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "matches_user_played_idx" ON "matches" USING btree ("user_id","played_at");--> statement-breakpoint
CREATE INDEX "matches_played_idx" ON "matches" USING btree ("played_at");--> statement-breakpoint
CREATE INDEX "scrims_starts_idx" ON "scrims" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");