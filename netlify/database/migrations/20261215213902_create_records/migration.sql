CREATE SEQUENCE "public"."records_rev_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "records" (
	"id" text PRIMARY KEY,
	"kind" text NOT NULL,
	"data" jsonb NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"updated_at" bigint NOT NULL,
	"rev" bigint DEFAULT nextval('records_rev_seq') NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "records_rev_idx" ON "records" ("rev");--> statement-breakpoint
CREATE INDEX "records_kind_idx" ON "records" ("kind");