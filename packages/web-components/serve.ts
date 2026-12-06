// Simple static file server for the pre-built `www` directory.
//
// Used by the Playwright `webServer` config. Serving the static build is
// deterministic and fast, unlike `stencil build --dev --watch --serve`, which
// compiles on demand and intermittently stalls under parallel test workers.
import { serve } from 'bun';

const port = Number(process.env.PORT ?? 3333);

const server = serve({
  port,
  async fetch(request) {
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);

    // Default to index.html for root
    if (path === '/') {
      path = '/index.html';
    }

    // Serve files from the www directory
    const file = Bun.file(`./www${path}`);
    if (!(await file.exists())) {
      return new Response('Not Found', { status: 404 });
    }

    return new Response(file);
  },
});

console.log(`Serving ./www at http://localhost:${server.port}/`);
