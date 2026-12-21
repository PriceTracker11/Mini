import { getDatabase } from '@netlify/database';

const db = getDatabase();

export default async (req) => {
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const store = url.searchParams.get('store')?.trim();
      const q = url.searchParams.get('q')?.trim();

      let rows;
      if (store && q) {
        const pattern = `%${q}%`;
        rows = await db.sql`
          SELECT * FROM price_watches
          WHERE store = ${store} AND product_name ILIKE ${pattern}
          ORDER BY created_at DESC
          LIMIT 100
        `;
      } else if (store) {
        rows = await db.sql`
          SELECT * FROM price_watches
          WHERE store = ${store}
          ORDER BY created_at DESC
          LIMIT 100
        `;
      } else if (q) {
        const pattern = `%${q}%`;
        rows = await db.sql`
          SELECT * FROM price_watches
          WHERE product_name ILIKE ${pattern}
          ORDER BY created_at DESC
          LIMIT 100
        `;
      } else {
        rows = await db.sql`
          SELECT * FROM price_watches
          ORDER BY created_at DESC
          LIMIT 100
        `;
      }

      return Response.json({ success: true, count: rows.length, data: rows });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      if (!body || !body.productName || !body.store || body.currentPrice == null || body.targetPrice == null) {
        return Response.json(
          { success: false, message: 'productName, store, currentPrice, and targetPrice are required' },
          { status: 400 }
        );
      }

      const [watch] = await db.sql`
        INSERT INTO price_watches (product_name, store, current_price, target_price, currency, product_url)
        VALUES (
          ${String(body.productName).trim()},
          ${String(body.store).trim()},
          ${Number(body.currentPrice)},
          ${Number(body.targetPrice)},
          ${String(body.currency || 'INR').trim().toUpperCase()},
          ${body.productUrl ? String(body.productUrl).trim() : null}
        )
        RETURNING *
      `;

      return Response.json({ success: true, data: watch }, { status: 201 });
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const id = Number(url.searchParams.get('id'));
      if (!Number.isInteger(id) || id <= 0) {
        return Response.json({ success: false, message: 'Valid numeric id query param is required' }, { status: 400 });
      }

      const deleted = await db.sql`
        DELETE FROM price_watches WHERE id = ${id} RETURNING id
      `;

      if (deleted.length === 0) {
        return Response.json({ success: false, message: 'Watch not found' }, { status: 404 });
      }

      return Response.json({ success: true, deletedId: deleted[0].id });
    }

    return Response.json(
      { success: false, message: 'Method not allowed' },
      { status: 405, headers: { Allow: 'GET, POST, DELETE' } }
    );
  } catch (error) {
    return Response.json(
      { success: false, message: error.message || 'Database query failed' },
      { status: 500 }
    );
  }
};

export const config = {
  path: '/api/netlify/watches',
};
