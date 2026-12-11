import React from "react";

type State = { error: Error | null };

export default class AppErrorBoundary extends React.Component<
  React.PropsWithChildren,
  State
> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep technical details in developer diagnostics, not in the customer UI.
    console.error(
      "[Gestion Stock Pro] Application crash:",
      error,
      info.componentStack
    );
  }

  private retry = () => {
    this.setState({ error: null });
  };

  private reload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main
        role="alert"
        aria-live="assertive"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "#f4f6fa",
          fontFamily: "Arial, sans-serif",
          color: "#172033",
        }}
      >
        <section
          style={{
            width: "min(620px, 100%)",
            background: "#fff",
            border: "1px solid #e5e9f0",
            borderRadius: 18,
            padding: 28,
            boxShadow: "0 12px 40px #1d315012",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 999,
              padding: "6px 10px",
              background: "#fff1f1",
              color: "#a63d4b",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 0.4,
            }}
          >
            <span aria-hidden="true">!</span>
            GESTION STOCK PRO
          </div>

          <h1 style={{ fontSize: 24, lineHeight: 1.25, margin: "18px 0 8px" }}>
            Le chargement a été interrompu
          </h1>
          <p style={{ fontSize: 14, color: "#647087", lineHeight: 1.7, margin: 0 }}>
            Une erreur inattendue empêche l’affichage de l’application.
            Vos données enregistrées ne sont pas supprimées. Vous pouvez
            réessayer ou recharger la page.
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 22,
            }}
          >
            <button
              type="button"
              onClick={this.retry}
              style={{
                border: 0,
                borderRadius: 9,
                padding: "11px 16px",
                background: "#3157c8",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Réessayer
            </button>
            <button
              type="button"
              onClick={this.reload}
              style={{
                border: "1px solid #d9dfeb",
                borderRadius: 9,
                padding: "11px 16px",
                background: "#fff",
                color: "#26344d",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Recharger la page
            </button>
          </div>
        </section>
      </main>
    );
  }
}
