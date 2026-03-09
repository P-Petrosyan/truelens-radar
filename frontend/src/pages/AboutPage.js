import StaticPageLayout from '../components/StaticPageLayout';

export default function AboutPage() {
  return (
    <StaticPageLayout
      title="About TrueLensRadar"
      subtitle="A global platform for real-world event videos shared by people on the ground."
    >
      <h2>Mission</h2>
      <p>
        TrueLensRadar is a global platform where people can share real-world videos from events happening
        around them. The platform supports free speech, transparency, and public awareness.
      </p>
      <p>
        We aim to help people understand events from multiple perspectives and encourage respectful public
        discussion.
      </p>

      <h2>Values</h2>
      <ul>
        <li>Support transparency and informed public awareness.</li>
        <li>Support peaceful, respectful, and civil dialogue.</li>
        <li>Condemn violence, harassment, hate, and abuse.</li>
        <li>Promote kindness, respect, and responsible participation.</li>
      </ul>

      <h2>What We Stand For</h2>
      <p>
        TrueLensRadar does not exist to promote conflict. Our goal is to increase awareness, improve
        understanding, and support responsible reporting of events that matter.
      </p>
      <p>
        Uploaded content reflects the views and recordings of individual users. It does not represent the
        official views of TrueLensRadar.
      </p>
    </StaticPageLayout>
  );
}
