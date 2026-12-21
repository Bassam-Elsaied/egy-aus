import type { GetServerSideProps } from 'next';
import { siteUrl } from '@/lib/api';

export default function Robots() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/v1/admin
Disallow: /api/docs
Sitemap: ${siteUrl()}/sitemap.xml
`);
  return { props: {} };
};
