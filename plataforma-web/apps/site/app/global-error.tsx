"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es-PE">
      <body style={{ background: "#F3EEE4", color: "#17140F", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: "48rem", margin: "0 auto", padding: "6rem 1.5rem" }}>
          <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase" }}>
            Error inesperado
          </p>
          <h1 style={{ fontSize: "2.5rem", lineHeight: 1.05, marginTop: "1rem" }}>
            No pudimos cargar esta página.
          </h1>
          <p style={{ marginTop: "1rem", color: "#3b352b" }}>
            Intenta nuevamente. Si el problema continúa, escríbenos desde la página de contacto.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "2rem",
              padding: "0.9rem 1.4rem",
              background: "#17140F",
              color: "#F3EEE4",
              border: 0,
              textTransform: "uppercase",
              letterSpacing: "0.16em",
              fontSize: "0.7rem",
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
