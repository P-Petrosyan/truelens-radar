import StaticPageLayout from '../components/StaticPageLayout';

export default function DisclaimerPage() {
  return (
    <StaticPageLayout title="Disclaimer" subtitle="Important limits on verification and responsibility.">
      <h2>User-Submitted Content</h2>
      <p>TrueLensRadar hosts user-submitted content from independent contributors.</p>

      <h2>Verification Limits</h2>
      <p>TrueLensRadar does not verify every uploaded video before publication.</p>

      <h2>Views and Opinions</h2>
      <p>Views expressed in uploaded videos belong to the uploader, not to TrueLensRadar.</p>

      <h2>Accuracy and Reliance</h2>
      <p>
        TrueLensRadar is not responsible for the completeness or accuracy of user content. Platform content is
        provided for informational purposes only.
      </p>
    </StaticPageLayout>
  );
}
