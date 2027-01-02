-- CreateEnum
CREATE TYPE "ConsultStatus" AS ENUM ('NEW', 'CONFIRMED', 'COMPLETED', 'CANCELLED');

-- AlterTable
ALTER TABLE "SiteContent" ADD COLUMN "showConsult" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "SiteContent" ADD COLUMN "consultTitle" TEXT NOT NULL DEFAULT 'خبير التغذية على بُعد خطوتين';
ALTER TABLE "SiteContent" ADD COLUMN "consultIntro" TEXT NOT NULL DEFAULT 'اختار المشكلة، وبعدين طريقة الرد. السعر ووقت التواصل ظاهرين قبل ما تبعت الطلب.';
ALTER TABLE "SiteContent" ADD COLUMN "consultButton" TEXT NOT NULL DEFAULT 'احجز استشارة';

-- CreateTable
CREATE TABLE "ConsultCategory" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "image" TEXT NOT NULL DEFAULT '',
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsultCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsultPackage" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "duration" TEXT NOT NULL DEFAULT '',
    "price" DECIMAL(12,2) NOT NULL,
    "requiresPhoto" BOOLEAN NOT NULL DEFAULT false,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsultPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsultExpert" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "years" INTEGER NOT NULL DEFAULT 0,
    "image" TEXT NOT NULL DEFAULT '',
    "available" BOOLEAN NOT NULL DEFAULT true,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsultExpert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsultRequest" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "status" "ConsultStatus" NOT NULL DEFAULT 'NEW',
    "customerName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "crop" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "categoryId" TEXT NOT NULL DEFAULT '',
    "categoryTitle" TEXT NOT NULL,
    "packageId" TEXT NOT NULL DEFAULT '',
    "packageTitle" TEXT NOT NULL,
    "packagePrice" DECIMAL(12,2) NOT NULL,
    "expertId" TEXT NOT NULL DEFAULT '',
    "expertName" TEXT NOT NULL DEFAULT '',
    "photoFilename" TEXT NOT NULL DEFAULT '',
    "photoOriginalName" TEXT NOT NULL DEFAULT '',
    "photoMimeType" TEXT NOT NULL DEFAULT '',
    "photoSize" INTEGER NOT NULL DEFAULT 0,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsultRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ConsultCategory_hidden_sortOrder_idx" ON "ConsultCategory"("hidden", "sortOrder");

-- CreateIndex
CREATE INDEX "ConsultPackage_hidden_sortOrder_idx" ON "ConsultPackage"("hidden", "sortOrder");

-- CreateIndex
CREATE INDEX "ConsultExpert_hidden_sortOrder_idx" ON "ConsultExpert"("hidden", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ConsultRequest_number_key" ON "ConsultRequest"("number");

-- CreateIndex
CREATE UNIQUE INDEX "ConsultRequest_idempotencyKey_key" ON "ConsultRequest"("idempotencyKey");

-- CreateIndex
CREATE INDEX "ConsultRequest_createdAt_idx" ON "ConsultRequest"("createdAt");

-- CreateIndex
CREATE INDEX "ConsultRequest_status_idx" ON "ConsultRequest"("status");

-- Seed default catalog for empty installs and existing sites.
INSERT INTO "ConsultCategory" ("id", "title", "body", "image", "hidden", "sortOrder", "createdAt", "updatedAt") VALUES
  ('cat-nutrition', 'تغذية النبات', 'نقص العناصر وبرامج التسميد من الزراعة لحد الحصاد.', '/hero-crops.webp', false, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-soil', 'التربة والمياه', 'الملوحة والتسميد وشبكات الري واحتياج الأرض.', '/fields.webp', false, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-protection', 'وقاية المحصول', 'أعراض الأمراض والآفات قبل اختيار برنامج المكافحة.', '/leaf-detail.webp', false, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-product', 'اختيار المركب', 'أنسب سماد أو مخصب حسب المحصول ومرحلة النمو.', '/hero-harvest.webp', false, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "ConsultPackage" ("id", "title", "body", "duration", "price", "requiresPhoto", "hidden", "sortOrder", "createdAt", "updatedAt") VALUES
  ('pkg-photo', 'استشارة بالصور', 'صوّر المشكلة وابعتها للمختص.', 'رد خلال يوم عمل', 200.00, true, false, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('pkg-call', 'مكالمة مع المختص', 'المهندس يراجع الحالة معاك صوت أو فيديو.', '30 دقيقة', 350.00, false, false, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('pkg-visit', 'زيارة للمزرعة', 'فحص حقلي وتوصيات مكتوبة بعد المعاينة.', 'ساعتين', 1500.00, false, false, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "ConsultExpert" ("id", "name", "title", "specialty", "years", "image", "available", "hidden", "sortOrder", "createdAt", "updatedAt") VALUES
  ('exp-nutrition', 'م. سارة عبد الرحمن', 'أخصائية تغذية نبات', 'تغذية النبات', 12, '/hero-seedlings.webp', true, false, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('exp-soil', 'م. كريم حسن', 'استشاري تربة وري', 'التربة والمياه', 16, '/fields.webp', true, false, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('exp-crops', 'م. منى فؤاد', 'أخصائية محاصيل', 'المحاصيل والخضر', 10, '/hero-wheat.webp', true, false, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
