import { GetServerSideProps } from 'next';
import { fetchPublished, siteUrl } from '@/lib/api';
import { servicesPage } from '@/lib/section-copy';

export default function Sitemap() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const data = await fetchPublished();
  const base = siteUrl();
  const urls = [`${base}/`];
  if (data.content.showDoctor) urls.push(`${base}/plant-doctor`);
  if (data.content.showServices !== false) {
    urls.push(`${base}/services`);
    for (const service of servicesPage(data.content).items) urls.push(`${base}/services/${service.id}`);
  }
  if (data.content.showCareers) urls.push(`${base}/careers`);
  if (data.content.showConsult !== false) urls.push(`${base}/consult`);
  if (data.content.showShop) {
    for (const product of data.content.products) urls.push(`${base}/products/${product.id}`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>`;
  res.setHeader('Content-Type', 'application/xml');
  res.write(xml);
  res.end();
  return { props: {} };
};
