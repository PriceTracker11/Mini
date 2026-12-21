export default async (request, context) => {
  if (request.method !== 'GET') {
    return Response.json(
      { success: false, message: 'Method not allowed' },
      { status: 405, headers: { Allow: 'GET' } }
    );
  }

  const url = new URL(request.url);

  return Response.json(
    {
      success: true,
      service: 'pricetrack-edge',
      path: url.pathname,
      timestamp: new Date().toISOString(),
      geo: {
        country: context.geo?.country?.code ?? null,
        countryName: context.geo?.country?.name ?? null,
        region: context.geo?.subdivision?.code ?? null,
        city: context.geo?.city ?? null,
        timezone: context.geo?.timezone ?? null,
      },
      deploy: {
        context: context.deploy?.context ?? null,
        id: context.deploy?.id ?? null,
        region: context.server?.region ?? null,
      },
      requestId: context.requestId ?? null,
    },
    {
      status: 200,
      headers: {
        'cache-control': 'no-store',
      },
    }
  );
};

export const config = {
  path: '/api/edge/status',
};
