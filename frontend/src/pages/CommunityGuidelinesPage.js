import StaticPageLayout from '../components/StaticPageLayout';

export default function CommunityGuidelinesPage() {
  return (
    <StaticPageLayout title="Community Guidelines" subtitle="Standards for discussion and participation.">
      <h2>Expected Behavior</h2>
      <ul>
        <li>Use respectful language and engage in civil discussion.</li>
        <li>Focus on fact-based commentary and responsible reporting.</li>
        <li>Allow civil disagreement without abuse or intimidation.</li>
      </ul>

      <h2>Prohibited Behavior</h2>
      <ul>
        <li>Harassment, abuse, or targeted intimidation.</li>
        <li>Hate speech, discriminatory attacks, or dehumanizing language.</li>
        <li>Threats, calls for violence, or celebration of violent harm.</li>
        <li>Coordinated harassment campaigns against individuals or groups.</li>
      </ul>

      <h2>Enforcement</h2>
      <p>Violating guidelines may lead to one or more enforcement actions:</p>
      <ul>
        <li>Comment removal.</li>
        <li>Content removal.</li>
        <li>Temporary or permanent account suspension.</li>
      </ul>
    </StaticPageLayout>
  );
}
