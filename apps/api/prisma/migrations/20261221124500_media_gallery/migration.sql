-- Show the existing library, but keep future editor uploads out of the gallery by default.
ALTER TABLE "MediaAsset" ADD COLUMN "inGallery" BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE "MediaAsset" ALTER COLUMN "inGallery" SET DEFAULT FALSE;
