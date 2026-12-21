import { load, save } from '../../lib/content';
import { authorized } from '../../lib/auth';
import { valid } from '../../lib/validate';

export const config = { api: { bodyParser: { sizeLimit: '1350000b' } } };

export default function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
    const admin = authorized(req);
    if (req.method === 'GET') {
      const data = load();
      if (!admin) data.content.products = data.content.products.filter(p => !p.hidden);
      return res.json(data);
    }
    if (req.method !== 'PUT') {
      res.setHeader('Allow','GET, PUT');
      return res.status(405).end();
    }
    const origin = req.headers.origin;
    if (!admin || !origin || !['http://'+req.headers.host,'https://'+req.headers.host].includes(origin)) {
      return res.status(403).json({error:'سجّل الدخول من لوحة الإدارة لحفظ التعديلات.'});
    }
    if (!req.headers['content-type']?.startsWith('application/json')) {
      return res.status(415).json({error:'صيغة الطلب غير مدعومة.'});
    }
    const { revision,content } = req.body || {};
    if (!Number.isSafeInteger(revision) || revision < 1 || !valid(content)) {
      return res.status(400).json({error:'راجع بيانات المحتوى والأسعار والصور.'});
    }
    if (!save(revision,content)) {
      return res.status(409).json({error:'تم حفظ تعديل أحدث. حدّث الصفحة قبل إعادة المحاولة.'});
    }
    return res.json({revision:revision+1});
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({error:'تعذر الوصول لقاعدة البيانات.'});
  }
}
