import { useState } from 'react';
import StaticPageLayout from '../components/StaticPageLayout';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <StaticPageLayout title="Contact" subtitle="Support and legal contact channels for TrueLensRadar.">
      <h2>Contact Emails</h2>
      <p>
        Legal: <a href="mailto:legal@truelensradar.com">legal@truelensradar.com</a>
      </p>
      <p>
        Support: <a href="mailto:support@truelensradar.com">support@truelensradar.com</a>
      </p>

      <h2>Contact Form</h2>
      <form className="contact-form" onSubmit={handleSubmit}>
        <label htmlFor="contact-name">Name</label>
        <input
          id="contact-name"
          type="text"
          value={form.name}
          onChange={(inputEvent) => updateField('name', inputEvent.target.value)}
        />

        <label htmlFor="contact-email">Email</label>
        <input
          id="contact-email"
          type="email"
          value={form.email}
          onChange={(inputEvent) => updateField('email', inputEvent.target.value)}
        />

        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          rows="5"
          value={form.message}
          onChange={(inputEvent) => updateField('message', inputEvent.target.value)}
        />

        <button type="submit">Send</button>
      </form>

      {submitted && <p className="form-success">Thanks. Your message was captured locally as a placeholder.</p>}
    </StaticPageLayout>
  );
}
