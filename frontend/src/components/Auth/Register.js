import { useState } from 'react';
import { registerUser } from '../../services/api';

export default function Register({ onSuccess, onSwitchToLogin }) {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    passwordConfirmation: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.username.trim()) {
      setError('Username is required.');
      return;
    }

    if (!form.password) {
      setError('Password is required.');
      return;
    }

    if (form.password !== form.passwordConfirmation) {
      setError('Password confirmation does not match.');
      return;
    }

    setSubmitting(true);

    try {
      const session = await registerUser({
        username: form.username.trim(),
        email: form.email.trim() || undefined,
        password: form.password,
        password_confirmation: form.passwordConfirmation,
      });

      onSuccess(session);
    } catch (requestError) {
      setError(requestError.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit}>
      <h3>Create account</h3>

      <label htmlFor="register-username">Username</label>
      <input
        id="register-username"
        type="text"
        value={form.username}
        onChange={(event) => update('username', event.target.value)}
        placeholder="Witness_12345"
        autoComplete="username"
      />

      <label htmlFor="register-email">Email (optional)</label>
      <input
        id="register-email"
        type="email"
        value={form.email}
        onChange={(event) => update('email', event.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
      />

      <label htmlFor="register-password">Password</label>
      <input
        id="register-password"
        type="password"
        value={form.password}
        onChange={(event) => update('password', event.target.value)}
        autoComplete="new-password"
      />

      <label htmlFor="register-password-confirm">Confirm password</label>
      <input
        id="register-password-confirm"
        type="password"
        value={form.passwordConfirmation}
        onChange={(event) => update('passwordConfirmation', event.target.value)}
        autoComplete="new-password"
      />

      {error && <p className="form-error">{error}</p>}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Creating account...' : 'Register'}
      </button>

      <p className="auth-switch">
        Already have an account?{' '}
        <button type="button" className="link-button" onClick={onSwitchToLogin}>
          Login
        </button>
      </p>
    </form>
  );
}
