import StaticPageLayout from '../components/StaticPageLayout';

export default function ContentPolicyPage() {
  return (
    <StaticPageLayout title="Content Policy" subtitle="Rules for uploading and publishing video content.">
      <h2>Allowed Content</h2>
      <ul>
        <li>Real-world events and public-interest footage.</li>
        <li>Citizen journalism and event documentation.</li>
        <li>Reporting that supports awareness and context.</li>
      </ul>

      <h2>Not Allowed</h2>
      <ul>
        <li>Staged misinformation presented as real events.</li>
        <li>Manipulated media presented as authentic reporting.</li>
        <li>Graphic violence uploaded primarily for shock value.</li>
        <li>Personal revenge content, harassment, or targeted abuse.</li>
        <li>Doxxing or publication of private personal information.</li>
      </ul>

      <h2>Sensitive Content</h2>
      <p>
        Sensitive, disturbing, or high-risk content may be restricted, age-limited, blurred, or removed based
        on safety and legal review.
      </p>
    </StaticPageLayout>
  );
}
