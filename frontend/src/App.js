import { Navigate, Route, Routes } from 'react-router-dom';
import SiteFooter from './components/SiteFooter';
import AboutPage from './pages/AboutPage';
import CommunityGuidelinesPage from './pages/CommunityGuidelinesPage';
import ContactPage from './pages/ContactPage';
import ContentPolicyPage from './pages/ContentPolicyPage';
import DisclaimerPage from './pages/DisclaimerPage';
import HomePage from './pages/HomePage';
import PrivacyPage from './pages/PrivacyPage';
import SafetyResponsibilityPage from './pages/SafetyResponsibilityPage';
import TermsPage from './pages/TermsPage';
import UploadPage from './pages/UploadPage';

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <>
            <HomePage />
            <SiteFooter />
          </>
        }
      />
      <Route path="/upload" element={<UploadPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />
      <Route path="/content-policy" element={<ContentPolicyPage />} />
      <Route path="/disclaimer" element={<DisclaimerPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/safety-responsibility" element={<SafetyResponsibilityPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
