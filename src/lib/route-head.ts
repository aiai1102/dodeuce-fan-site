import seo from './seo-pages.json';

// Direct requests receive this same metadata in the build's HTML. Keep it
// aligned when navigating in the SPA without fetching a new HTML document.
export function updateRouteHead(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = seo.pages.find((entry) => entry.path === path);
  setPageHead(page ?? seo.fallback, page ? seo.origin + page.path : null);
}

export function setPageHead({ title, description }: { title: string; description: string }, canonicalUrl: string | null) {

  document.title = title;
  for (const [selector, value] of [
    ['meta[name="description"]', description],
    ['meta[property="og:title"]', title],
    ['meta[property="og:description"]', description],
    ['meta[name="twitter:title"]', title],
    ['meta[name="twitter:description"]', description],
  ]) {
    document.head.querySelector(selector)?.setAttribute('content', value);
  }

  const canonical = document.head.querySelector('link[rel="canonical"]');
  const ogUrl = document.head.querySelector('meta[property="og:url"]');
  if (!canonicalUrl) {
    canonical?.remove();
    ogUrl?.remove();
    return;
  }

  if (canonical) canonical.setAttribute('href', canonicalUrl);
  else {
    const link = document.createElement('link');
    link.rel = 'canonical';
    link.href = canonicalUrl;
    document.head.append(link);
  }
  if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
  else {
    const meta = document.createElement('meta');
    meta.setAttribute('property', 'og:url');
    meta.content = canonicalUrl;
    document.head.append(meta);
  }
}
