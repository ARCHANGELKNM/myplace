DO $$ BEGIN
  CREATE TYPE "communication_channel" AS ENUM('whatsapp', 'email', 'sms');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
ALTER TABLE "viewings" ADD COLUMN "communication_channel" "communication_channel" DEFAULT 'whatsapp' NOT NULL;
