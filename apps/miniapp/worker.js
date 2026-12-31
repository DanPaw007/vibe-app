export default {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/api/')) {
        const targetUrl = ['https:/', 'vibe-app-mr4q.onrender.com'].join('/') + url.pathname + url.search;
        const headers = new Headers(request.headers);
        headers.set('Host', 'vibe-app-mr4q.onrender.com');
        headers.delete('cf-connecting-ip');
        headers.delete('cf-ray');
  
        return fetch(targetUrl, {
          method: request.method,
          headers,
          body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
        });
      }
      return env.ASSETS.fetch(request);
    },
  };
  