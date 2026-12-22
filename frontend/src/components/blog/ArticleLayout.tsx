import { useDiagnostic } from '../../layouts/DiagnosticContext';
import { Button } from '../common/Button';
import { team } from '../../data/team';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Article } from '../../types/content';
import { ResponsiveImage } from '../common/ResponsiveImage';
import { LeadMagnetCard } from '../lead-magnet/LeadMagnetCard';
import { ArticleContent } from './ArticleContent';

export function ArticleLayout({ article }: { article: Article }) {
  const openDiagnostic = useDiagnostic();
  const profile = team.find(member => member.name.localeCompare(article.author.trim(), 'pt-BR', { sensitivity: 'base' }) === 0);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const coverImage = article.image;
  const shouldShowCover = Boolean(
    coverImage && coverImage !== failedCoverUrl,
  );

  return (
    <article
      className={`article-layout${shouldShowCover ? ' article-layout--with-cover' : ''}`}
    >
      <header className="article-header">
        <div className="article-header__inner">
          <Link to="/blog" className="article-back-link">
            ← Voltar para o Blog
          </Link>
          <span className="article-category">{article.category}</span>
          <h1>{article.title}</h1>
          <span className="article-title-accent" aria-hidden="true" />
          <p className="article-summary">{article.summary}</p>
          <div className="article-meta">
            <span>
              {profile && <img src={profile.image} alt="" width="44" height="44" style={{ borderRadius: '50%', objectFit: 'cover' }} />}
              Por <strong>{article.author}</strong>
              {profile && <small>{profile.role}</small>}
            </span>
            <time>Publicado em {article.date}</time>
            <span>{article.readingTimeMinutes} min de leitura</span>
          </div>
        </div>
      </header>
      {shouldShowCover && coverImage ? (
        <div className="article-featured-media">
          <ResponsiveImage
            src={coverImage}
            alt={article.imageAlt}
            width={1200}
            height={675}
            aspectRatio="16 / 9"
            className="article-featured-image"
            priority
            onError={() => setFailedCoverUrl(coverImage)}
          />
        </div>
      ) : null}
      <div className="article-reading-grid">
        <div className="article-body">
          <ArticleContent
            html={article.contentHtml ?? ''}
            inlineLeadMagnet={<LeadMagnetCard variant="inline" />}
          />
          <div className="article-diagnostic">
            <p>Converse com um especialista da Algoritmux e descubra onde sua empresa pode melhorar. O diagnóstico é gratuito e a resposta chega em até 24 horas.</p>
            <Button type="button" arrow onClick={openDiagnostic}>Peça seu Diagnóstico de Performance</Button>
          </div>
        </div>
        <div className="article-lead-magnet-sidebar">
          <LeadMagnetCard variant="sidebar" />
        </div>
      </div>
    </article>
  );
}
