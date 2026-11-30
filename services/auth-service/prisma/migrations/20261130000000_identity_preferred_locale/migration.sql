CREATE TYPE "PreferredLocale" AS ENUM ('fr', 'en');

ALTER TABLE "Identity"
ADD COLUMN "preferredLocale" "PreferredLocale" NOT NULL DEFAULT 'fr';
