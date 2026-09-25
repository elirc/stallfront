import { Link, Outlet, ScrollRestoration } from 'react-router';

export function Layout() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="container site-header__row">
          <Link className="brand" to="/">
            Stallfront
          </Link>
        </div>
      </header>
      <main id="main" className="container">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">A training project. Nothing here is really for sale.</div>
      </footer>
      <ScrollRestoration />
    </>
  );
}
