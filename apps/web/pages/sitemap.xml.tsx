import { GetServerSideProps } from 'next';
import { fetchPublished, siteUrl } from '@/lib/api';

export default function Sitemap() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const data = await fetchPublished();
  const base = siteUrl();
  const urls = [`${base}/`];
  if (data.content.showDoctor) urls.push(`${base}/plant-doctor`);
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
