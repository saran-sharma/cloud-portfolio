import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import "@/styles/site.css";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main id="main-content" tabIndex={-1} className="pf-page pf-missing">
      <h1>404</h1>
      <p>This page doesn't exist, or it has moved.</p>
      <a href="/" className="pf-button">Return to Home</a>
    </main>
  );
};

export default NotFound;
