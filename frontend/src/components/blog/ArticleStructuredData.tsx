import { articleSchema } from './articleSchema';
import { useEffect } from 'react';
import type { Article } from '../../types/content';

type ArticleStructuredDataProps = {
  article: Article;
};

const SCRIPT_ID = 'algoritmux-article-schema';

export function ArticleStructuredData({
  article,
}: ArticleStructuredDataProps) {
  useEffect(() => {
    const structuredData = articleSchema(article);
    document.getElementById(SCRIPT_ID)?.remove();

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData);
    document.head.appendChild(script);

    return () => {
      if (document.getElementById(SCRIPT_ID) === script) {
        script.remove();
      }
    };
  }, [article]);

  return null;
}
