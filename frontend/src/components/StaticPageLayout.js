import { Link } from 'react-router-dom';
import SiteFooter from './SiteFooter';

export default function StaticPageLayout({ title, subtitle, children }) {
  return (
    <div className="static-page-shell">
      <main className="static-page">
        <header className="static-page-header">
          <Link to="/" className="static-page-home-link">
            Back to Map
          </Link>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
        <section className="static-page-content">{children}</section>
      </main>
      <SiteFooter />
    </div>
  );
}
