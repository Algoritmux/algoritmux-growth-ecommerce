import type { Article } from '../../types/content';

const SITE_URL = 'https://algoritmux.com';

export function articleSchema(article: Article) {
  const canonicalUrl = new URL(article.path, `${SITE_URL}/`).toString();
  const organization = {
    '@type': 'Organization',
    name: 'Algoritmux',
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#article`,
    url: canonicalUrl,
    headline: article.title,
    description: article.summary,
    articleSection: article.category,
    inLanguage: 'pt-BR',
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    author: /algoritmux/i.test(article.author) ? organization : {
      '@type': 'Person', name: article.author,
    },
    publisher: organization,
    ...(article.image ? { image: article.image } : {}),
  };
}
