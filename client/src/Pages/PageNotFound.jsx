import { Link } from "react-router-dom";

function PageNotFound() {
  return (
    <main
      style={{
        minHeight: "calc(100vh - 80px)",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      <section style={{ textAlign: "center", maxWidth: "560px" }}>
        <p style={{ fontSize: "0.95rem", letterSpacing: "0.08em", marginBottom: "0.75rem" }}>
          404 ERROR
        </p>
        <h1 style={{ fontSize: "clamp(2rem, 5vw, 3rem)", marginBottom: "0.75rem" }}>
          Page Not Found
        </h1>
        <p style={{ marginBottom: "1.5rem", color: "#4b5563" }}>
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          to="/homePage"
          style={{
            display: "inline-block",
            backgroundColor: "#111827",
            color: "#fff",
            padding: "0.7rem 1.2rem",
            borderRadius: "0.5rem",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Back to Home
        </Link>
      </section>
    </main>
  );
}

export default PageNotFound;
