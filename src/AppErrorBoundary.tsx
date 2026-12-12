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
      <main className="gsp-crash-screen" role="alert" aria-live="assertive">
        <section className="gsp-crash-card">
          <div className="gsp-crash-brand">
            <span aria-hidden="true">!</span>
            GESTION STOCK PRO
          </div>

          <h1>
            Le chargement a été interrompu
          </h1>
          <p>
            Une erreur inattendue empêche l’affichage de l’application.
            Vos données enregistrées ne sont pas supprimées. Vous pouvez
            réessayer ou recharger la page.
          </p>

          <div className="gsp-crash-actions">
            <button type="button" className="gsp-crash-retry" onClick={this.retry}>
              Réessayer
            </button>
            <button type="button" className="gsp-crash-reload" onClick={this.reload}>
              Recharger la page
            </button>
          </div>
        </section>
      </main>
    );
  }
}
