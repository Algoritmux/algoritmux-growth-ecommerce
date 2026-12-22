import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer, loadEnv } from 'vite';

const output = process.env.BLOG_TEST_OUTPUT || 'dist';
const env = loadEnv('production', process.cwd());
if (!env.VITE_API_BASE_URL) {
  if (process.env.CI) throw new Error('VITE_API_BASE_URL missing');
  console.warn('No API configured; skipping blog snapshots.');
} else {
  const server = await createServer({
    configFile: false, mode: 'production', appType: 'custom',
    esbuild: { jsx: 'automatic' },
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const load = path => server.ssrLoadModule('/src/' + path);
    const { fetchArticles, fetchArticle } = await load('services/articleService.ts');
    const { blogMetadata } = await load('data/blogMetadata.ts');
    const { BlogPage } = await load('pages/BlogPage.tsx');
    const { ArticleLayout } = await load('components/blog/ArticleLayout.tsx');
    const { articleSchema } = await load('components/blog/articleSchema.ts');
    const { DiagnosticContext } = await load('layouts/DiagnosticContext.ts');
    const template = await readFile('dist/index.html', 'utf8');
    const parser = new JSDOM();
    globalThis.DOMParser = parser.window.DOMParser;

    async function snapshot(path, metadata, content, article) {
      const dom = new JSDOM(template);
      const doc = dom.window.document;
      const url = new URL(path, 'https://algoritmux.com').href;
      const image = new URL(metadata.image || blogMetadata.image, url).href;
      doc.title = metadata.title;
      const link = doc.createElement('link');
      link.rel = 'canonical';
      link.href = url;
      doc.head.append(link);
      for (const [name, value] of Object.entries({
        description: metadata.description,
        'og:title': metadata.title, 'og:description': metadata.description,
        'og:url': url, 'og:image': image, 'og:type': article ? 'article' : 'website',
        'twitter:card': 'summary_large_image', 'twitter:image': image,
        'twitter:title': metadata.title, 'twitter:description': metadata.description,
      })) {
        const tag = doc.createElement('meta');
        tag.setAttribute(name.startsWith('og:') ? 'property' : 'name', name);
        tag.content = value;
        doc.head.append(tag);
      }
      // React replaces the snapshot on mount, including the article schema.
      const root = doc.getElementById('root');
      root.innerHTML = renderToStaticMarkup(h(MemoryRouter, { initialEntries: [path] },
        h(DiagnosticContext.Provider, { value: () => {} }, content)));
      if (article) {
        const schema = doc.createElement('script');
        schema.type = 'application/ld+json';
        schema.textContent = JSON.stringify(articleSchema(article)).replaceAll('<', '\\u003c');
        root.append(schema);
      }
      await mkdir(output + path, { recursive: true });
      await writeFile(output + path + '/index.html', dom.serialize());
      dom.window.close();
    }

    const articles = await fetchArticles();
    await snapshot('/blog', blogMetadata, h(BlogPage, { initialArticles: articles }));
    for (const { slug } of articles) {
      if (!/^[a-z0-9_-]+$/i.test(slug)) throw new Error('Invalid slug: ' + slug);
      const article = await fetchArticle(slug);
      if (article.slug !== slug || !article.contentHtml?.trim()) throw new Error('Invalid article: ' + slug);
      await snapshot(article.path, { ...article.metadata, image: article.image },
        h('section', { className: 'article-section' },
          h('div', { className: 'site-container article-container' }, h(ArticleLayout, { article }))), article);
    }
    console.log('Blog snapshots:', articles.length);
    parser.window.close();
  } finally {
    await server.close();
  }
}
