export default {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/api/')) {
        const targetUrl = ['https:/', 'https://onrender.com'].join('/') + url.pathname + url.search;
        const headers = new Headers(request.headers);
        headers.set('Host', 'https://onrender.com');
        headers.delete('cf-connecting-ip');
        headers.delete('cf-ray');
  
        return fetch(targetUrl, {
          method: request.method,
          headers,
          body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
        });
      }
      if (url.pathname.startsWith('/r2/')) {
        const r2Url = 'https://r2.dev' + url.pathname.replace('/r2', '');
        return fetch(r2Url);
      }
      return env.ASSETS.fetch(request);
    },
  };
  