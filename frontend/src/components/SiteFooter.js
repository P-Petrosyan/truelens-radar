import { Link } from 'react-router-dom';

const FOOTER_LINKS = [
  { to: '/about', label: 'About' },
  { to: '/terms', label: 'Terms' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/community-guidelines', label: 'Community Guidelines' },
  { to: '/content-policy', label: 'Content Policy' },
  { to: '/disclaimer', label: 'Disclaimer' },
  { to: '/safety-responsibility', label: 'Safety & Responsibility' },
  { to: '/contact', label: 'Contact' },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <Link to="/" className="site-footer-brand">
          TrueLensRadar
        </Link>
        <nav className="site-footer-nav" aria-label="Footer">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.to} to={link.to}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
