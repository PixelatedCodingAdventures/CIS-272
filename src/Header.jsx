import { useUser } from "./context/UserContext";
import { api } from "./api";
import { NavLink } from "react-router-dom";
import { useState } from "react";

export default function Header() {
  const { user, loading } = useUser();
  const { setUser } = useUser();
  const currentPath = window.location.pathname;
  const [matchCount, setMatchCount] = useState(0);

  const handleLoanNotification = async () => {
    try {
      const loans = await api("/loans/overdue", {
        method: "GET",
      });
      setMatchCount(loans.length);
    } catch (error) {
      console.error(error);
    }
  };
  const handleLogout = async () => {
    try {
      await api("/logout", {
        method: "POST",
      });
      setUser(null);

      // Redirect to login page
    } catch (error) {
      console.error(error.message);
    }
  };

  function displayRole() {
    const role = user?.role || null;

    if (role === "department_lead") {
      return "Department Lead";
    }
    if (role === "lab_staff") {
      return "Lab Staff";
    }
    if (role === "borrower") {
      return "Borrower";
    }
    if (role === null) {
      return "No role";
    }
  }

  const roleOutput = displayRole();
  const adminPaths = [
    { label: "Dashboard", href: "/" },
    { label: "Equipment", href: "/view-equipment" },
    { label: "Loans", href: "/view-loans" },
    { label: "Users", href: "/view-users" },
  ];

  const borrowerPaths = [
    { label: "Browse Equipment", href: "/view-equipment" },
    { label: "My Loans", href: "/my-loans" },
  ];

  const noRolePaths = [{ label: "Login", href: "/login" }];

  if (user?.role === "lab_staff" || "department_lead") {
    handleLoanNotification();
  }
  return (
    <>
      {/* Admin/Lab Staff Header */}
      {!loading && ["lab_staff", "department_lead"].includes(user?.role) && (
        <header className="site-header">
          <div className="page-container site-header__inner">
            <NavLink className="brand" to="/">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <rect x="3" y="7" width="18" height="13" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Equipment Lab
            </NavLink>
            <nav className="nav" aria-label="Main">
              {adminPaths.map((path) => {
                const isActive = currentPath === path.href;
                return (
                  <>
                    {path.label === "Loans" ? (
                      <>
                        {matchCount > 0 ? (
                          <NavLink
                            className="nav-item"
                            key={path.href}
                            to={path.href}
                            aria-current={isActive ? "page" : undefined}
                          >
                            {path.label}
                            <span class="nav__count" aria-label="1 overdue">
                              {matchCount > 99 ? "99+" : matchCount}
                            </span>
                          </NavLink>
                        ) : (
                          <NavLink
                            className="nav-item"
                            key={path.href}
                            to={path.href}
                            aria-current={isActive ? "page" : undefined}
                          >
                            {path.label}
                          </NavLink>
                        )}
                      </>
                    ) : (
                      <NavLink
                        className="nav-item"
                        key={path.href}
                        to={path.href}
                        aria-current={isActive ? "page" : undefined}
                      >
                        {path.label}
                      </NavLink>
                    )}
                  </>
                );
              })}
            </nav>
            <div className="header-actions">
              <details className="user-menu">
                <summary>
                  <span className="avatar" aria-hidden="true">
                    {user?.name.slice(0, 2).toUpperCase()}
                  </span>
                  {user?.name}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <div className="menu" role="menu">
                  <div className="menu__header">
                    <strong>{user?.name}</strong>
                    <span className="muted">
                      {user?.email} &middot; {roleOutput}
                    </span>
                  </div>
                  <hr />
                  <a href="#" role="menuitem">
                    Profile
                  </a>
                  <a href="#" role="menuitem">
                    Developer settings
                  </a>
                  <hr />
                  <form method="get" action={handleLogout}>
                    <button type="submit" role="menuitem">
                      Log out
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </div>
        </header>
      )}

      {/* Borrower Header */}
      {!loading && ["borrower"].includes(user?.role) && (
        <header className="site-header">
          <div className="page-container site-header__inner">
            <NavLink className="brand" to="/">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <rect x="3" y="7" width="18" height="13" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Equipment Lab
            </NavLink>
            <nav className="nav" aria-label="Main">
              {borrowerPaths.map((path) => {
                const isActive = currentPath === path.href;
                return (
                  <NavLink
                    className="nav-item"
                    key={path.href}
                    to={path.href}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {path.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="header-actions">
              <details className="user-menu">
                <summary>
                  <span className="avatar" aria-hidden="true">
                    {user?.name.slice(0, 2).toUpperCase()}
                  </span>
                  {user?.name}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <div className="menu" role="menu">
                  <div className="menu__header">
                    <strong>{user?.name}</strong>
                    <span className="muted">
                      {user?.email} &middot; {roleOutput}
                    </span>
                  </div>
                  <hr />
                  <a href="#" role="menuitem">
                    Profile
                  </a>
                  <hr />
                  <form method="get" action={handleLogout}>
                    <button type="submit" role="menuitem">
                      Log out
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </div>
        </header>
      )}

      {/* Not logged in Header */}
      {!loading && !user && (
        <header className="site-header">
          <div className="page-container site-header__inner">
            <NavLink className="brand" to="/">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <rect x="3" y="7" width="18" height="13" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Equipment Lab
            </NavLink>
            <nav className="nav" aria-label="Main">
              {noRolePaths.map((path) => {
                const isActive = currentPath === path.href;
                return (
                  <NavLink
                    className="nav-item"
                    key={path.href}
                    to={path.href}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {path.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </header>
      )}
    </>
  );
}
