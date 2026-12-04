import {
  router,
  json,
  error,
  requireAuth,
  requireRole,
  db,
  storage,
  roles,
} from '@appdeploy/sdk';

const seed = {
  brand: 'CAPITALCREST',
  tagline: 'RISE. INVEST. THRIVE.',
  phone: '+234 000 000 0000',
  email: 'hello@capitalcrestrealty.com',
  nav: ['Home', 'Properties', 'Developments', 'About', 'Contact'],
  heroEyebrow: 'REAL ESTATE, REDEFINED',
  heroTitle: 'A higher standard of living.',
  heroText:
    'Discover exceptional homes and prime land in Abuja’s most sought-after locations.',
  heroImage:
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85',
  accent: '#c99a32',
  navy: '#102d50',
  font: 'Cormorant Garamond',
  bodyFont: 'DM Sans',
  aboutTitle: 'Built on trust. Defined by excellence.',
  aboutText:
    'CapitalCrest Realty helps discerning buyers and investors secure exceptional property opportunities with confidence, clarity and care.',
  properties: [
    {
      id: 'katampe',
      name: 'The Elegant City',
      location: 'Katampe Main, Abuja',
      type: 'Luxury residences',
      image:
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85',
      price: '₦360,000,000',
      description: '600sqm · 4 Bedroom Luxury Town House',
    },
    {
      id: 'kurudu',
      name: 'New Dawn Estate',
      location: 'Kurudu, Abuja',
      type: 'Residential estate',
      image:
        'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85',
      price: '₦1,800,000',
      description: '180sqm · 3 Bedroom Terrace Duplex with BQ',
    },
    {
      id: 'apo',
      name: 'Crest View',
      location: 'Apo Tafyi, Abuja',
      type: 'Premium plots',
      image:
        'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85',
      price: '₦9,000,000',
      description: '180sqm · FCDA R of O',
    },
    {
      id: 'guzape',
      name: 'Crest View',
      location: 'Apo-Guzape II, Abuja',
      type: 'Luxury homes & land',
      image:
        'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
      price: '₦9,000,000',
      description: '180sqm · 3 Bedroom Terrace Duplex with BQ',
    },
  ],
  footerText: 'Exceptional property. Enduring value.',
  office: 'Puskin Mall, beside GTB, Jabi, Abuja',
};
async function getSite() {
  const [saved] = await db.get<{ site: typeof seed }>(
    'capitalcrest_site',
    ['public'],
    { consistent: true }
  );
  if (saved?.site) return saved.site;
  const [id] = await db.add('capitalcrest_site', [
    { id: 'public', site: seed },
  ]);
  if (!id) {
    const [retry] = await db.get<{ site: typeof seed }>(
      'capitalcrest_site',
      ['public'],
      { consistent: true }
    );
    if (retry?.site) return retry.site;
    throw new Error('Could not initialize website content');
  }
  return seed;
}
const owner = [requireAuth(), requireRole('owner')];
export const handler = router({
  'GET /api/site': [async () => json({ site: await getSite() })],
  'PUT /api/site': [
    ...owner,
    async ctx => {
      const body = ctx.body as { site: typeof seed };
      if (!body?.site || !Array.isArray(body.site.properties))
        return error('Invalid website content', 400);
      await db.update('capitalcrest_site', [{ id: 'public', site: body.site }]);
      return json({ ok: true });
    },
  ],
  'GET /api/admin/check': [
    ...owner,
    async () => json({ ok: true, role: 'owner' }),
  ],
  'GET /api/files': [
    ...owner,
    async ctx => json(await storage.list({ prefix: 'site/', limit: 200 })),
  ],
  'POST /api/files': [
    ...owner,
    async ctx => {
      const b = ctx.body as {
        name: string;
        content: string;
        contentType: string;
      };
      if (!b?.name || !b.content)
        return error('File name and content are required', 400);
      const safe =
        b.name
          .split('/')
          .pop()
          ?.replace(/[^a-zA-Z0-9._-]/g, '-') || 'upload.bin';
      const path = 'site/' + Date.now() + '-' + safe;
      const [ok] = await storage.write([
        {
          path,
          content: b.content,
          contentType: b.contentType || 'application/octet-stream',
        },
      ]);
      return ok ? json({ ok: true, path }) : error('Upload failed', 500);
    },
  ],
  'DELETE /api/files': [
    ...owner,
    async ctx => {
      const path = ctx.query.path;
      if (!path?.startsWith('site/')) return error('Invalid file path', 400);
      const [ok] = await storage.delete([path]);
      return json({ ok });
    },
  ],
  'POST /api/files/rename': [
    ...owner,
    async ctx => {
      const b = ctx.body as { path: string; name: string };
      if (!b.path?.startsWith('site/') || !b.name)
        return error('Invalid rename request', 400);
      const [file] = await storage.read([b.path]);
      if (!file?.content) return error('File not found', 404);
      const name =
        b.name
          .split('/')
          .pop()
          ?.replace(/[^a-zA-Z0-9._-]/g, '-') || 'renamed-file';
      const next = 'site/' + Date.now() + '-' + name;
      const [ok] = await storage.write([
        {
          path: next,
          content: file.content,
          contentType: 'application/octet-stream',
        },
      ]);
      if (!ok) return error('Rename failed', 500);
      await storage.delete([b.path]);
      return json({ ok: true, path: next });
    },
  ],
  'GET /api/files/download': [
    ...owner,
    async ctx => {
      const path = ctx.query.path;
      if (!path?.startsWith('site/')) return error('Invalid file path', 400);
      const [item] = await storage.url([path]);
      return item?.url ? json({ url: item.url }) : error('File not found', 404);
    },
  ],
  'POST /api/leads': [
    async ctx => {
      const b = ctx.body as {
        name: string;
        email: string;
        phone?: string;
        message?: string;
      };
      if (!b?.name || !b?.email)
        return error('Name and email are required', 400);
      const [id] = await db.add('capitalcrest_leads', [
        {
          name: b.name,
          email: b.email,
          phone: b.phone || '',
          message: b.message || '',
          createdAt: new Date().toISOString(),
          status: 'new',
        },
      ]);
      return id ? json({ ok: true }) : error('Could not save enquiry', 500);
    },
  ],
  'GET /api/leads': [
    ...owner,
    async () => {
      const page = await db.list('capitalcrest_leads', { limit: 100 });
      return json({ items: page.items });
    },
  ],
});
