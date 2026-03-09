import { useState } from 'react';
import { loginUser } from '../../services/api';

export default function Login({ onSuccess, onSwitchToRegister }) {
  const [form, setForm] = useState({
    login: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.login.trim() || !form.password) {
      setError('Login and password are required.');
      return;
    }

    setSubmitting(true);

    try {
      const session = await loginUser({
        login: form.login.trim(),
        password: form.password,
      });

      onSuccess(session);
    } catch (requestError) {
      setError(requestError.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit}>
      <h3>Sign in</h3>

      <label htmlFor="login-input">Username or email</label>
      <input
        id="login-input"
        type="text"
        value={form.login}
        onChange={(event) => update('login', event.target.value)}
        autoComplete="username"
      />

      <label htmlFor="login-password">Password</label>
      <input
        id="login-password"
        type="password"
        value={form.password}
        onChange={(event) => update('password', event.target.value)}
        autoComplete="current-password"
      />

      {error && <p className="form-error">{error}</p>}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Signing in...' : 'Login'}
      </button>

      <p className="auth-switch">
        New to TrueLensRadar?{' '}
        <button type="button" className="link-button" onClick={onSwitchToRegister}>
          Register
        </button>
      </p>
    </form>
  );
}
