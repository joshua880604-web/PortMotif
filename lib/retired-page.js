// Pages can serve a cached copy of a deleted HTML file for up to a week.
// Use the site's static error page without redirecting the visitor.
export async function onRequest({ request, env }) {
  const page = await env.ASSETS.fetch(new URL('/404', request.url).href);
  return new Response(request.method === 'HEAD' ? null : page.body, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    }
  });
}
