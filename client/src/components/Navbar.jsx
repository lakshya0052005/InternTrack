import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <span>InternTrack</span>
        </Link>

        {isAuthenticated ? (
          <div className="navbar-actions">
            <span className="user-greeting">Hi, {user.name}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
              Logout
            </button>
          </div>
        ) : (
          <div className="navbar-actions">
            <Link to="/login" className="btn btn-ghost btn-sm">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
