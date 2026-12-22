import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchArticles } from '../../services/articleService';
import type { Article } from '../../types/content';
import { BlogCard } from './BlogCard';

export function LatestArticles() {
  const [articles, setArticles] = useState<Article[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetchArticles({ signal: controller.signal, firstPageOnly: true })
      .then(items => setArticles(items.slice(0, 3)))
      .catch(() => setArticles([]));
    return () => controller.abort();
  }, []);
  if (!articles.length) return null;
  return (
    <section className="section blog-section" aria-labelledby="latest-title">
      <div className="site-container">
        <h2 id="latest-title">Últimos artigos</h2>
        <div className="blog-grid">
          {articles.map(article => <BlogCard key={article.slug} article={article} />)}
        </div>
        <div className="section-action"><Link to="/blog">Ver todos os artigos →</Link></div>
      </div>
    </section>
  );
}
