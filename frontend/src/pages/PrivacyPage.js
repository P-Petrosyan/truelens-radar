import StaticPageLayout from '../components/StaticPageLayout';

export default function PrivacyPage() {
  return (
    <StaticPageLayout title="Privacy Policy" subtitle="How TrueLensRadar collects, uses, and protects data.">
      <h2>Data We Collect</h2>
      <ul>
        <li>Account email and account profile data.</li>
        <li>Uploaded videos and related metadata.</li>
        <li>Location information attached to uploaded videos.</li>
        <li>Usage data such as requests, activity logs, and interaction patterns.</li>
      </ul>

      <h2>How We Use Data</h2>
      <p>
        We use data to operate the platform, provide core features, support moderation and safety, improve
        reliability, and investigate policy violations.
      </p>

      <h2>Location Precision Control</h2>
      <p>
        TrueLensRadar supports optional location precision choices for uploads. Users can choose how precisely
        location is shared: exact, approximate, or city-level.
      </p>

      <h2>Data Protection</h2>
      <p>
        We use reasonable technical and organizational safeguards to protect data against unauthorized access,
        disclosure, or misuse.
      </p>

      <h2>Data Sharing and Sales</h2>
      <p>
        TrueLensRadar does not sell personal data. We may disclose data only when required by law, for safety
        enforcement, or to operate platform services.
      </p>
    </StaticPageLayout>
  );
}
