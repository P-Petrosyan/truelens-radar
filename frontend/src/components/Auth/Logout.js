import { logoutUser } from '../../services/api';

export default function Logout({ onLoggedOut, disabled = false }) {
  const handleLogout = async () => {
    try {
      await logoutUser();
    } finally {
      onLoggedOut();
    }
  };

  return (
    <button type="button" onClick={handleLogout} disabled={disabled} className="logout-button">
      Logout
    </button>
  );
}
