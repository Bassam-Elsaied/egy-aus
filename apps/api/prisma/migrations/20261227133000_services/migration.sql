-- AlterTable
ALTER TABLE "SiteContent" ADD COLUMN "showServices" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "SiteContent" ADD COLUMN "servicesTitle" TEXT NOT NULL DEFAULT 'خدمات تغذية النبات من الخلط للتوريد';
ALTER TABLE "SiteContent" ADD COLUMN "servicesIntro" TEXT NOT NULL DEFAULT 'خلط وتعبئة الأسمدة ومخصبات التربة والمبيدات الزراعية، مع توريد المركبات وتشخيص النبات.';
ALTER TABLE "SiteContent" ADD COLUMN "servicesButton" TEXT NOT NULL DEFAULT 'تعرّف على الخدمات';
