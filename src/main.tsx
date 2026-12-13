import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AppErrorBoundary from "./AppErrorBoundary";
import "./styles.css";
import "./v2-foundation.css";
import "./v3-design.css";
import "./v4-premium-design.css";
import "./v5-dashboard.css";
import "./v6-forms-tables.css";
import "./v7-navigation.css";
import "./v8-data-surfaces.css";
import "./v9-operations.css";
import "./v10-reporting.css";
import "./v11-catalog-warehouse.css";
import "./v12-sales-purchases.css";
import "./v13-spare-parts.css";
import "./v14-stock-operations.css";
import "./v15-equipment.css";
import "./v16-project-governance.css";
import "./v17-organization-workspace.css";
import "./v18-control-center.css";
import "./v19-finance-returns.css";
import "./v20-accessibility-polish.css";
import "./v21-responsive-shell.css";
import "./v22-visual-consistency.css";
import "./v23-dark-theme-consistency.css";
import "./v24-organization-ux.css";
import "./v25-user-access-ux.css";
import "./v26-mobile-assistant-polish.css";
import "./v27-stock-operations-dark.css";
import "./v28-global-search-import-export.css";
import "./v29-ai-assistant-polish.css";
import "./v30-warehouse-floorplan.css";
import "./v31-spare-parts-dashboard.css";
import "./v32-project-management-dark.css";
import "./v33-professional-reports.css";
import "./v34-equipment-dark.css";
import "./v35-owner-center-dark.css";
import "./v38-workspace-shell.css";
import "./v39-auth-onboarding.css";
import "./v40-control-finance-org-dark.css";
import "./v41-rtl-mobile-navigation.css";
import "./v42-error-loading-states.css";
import "./v44-design-system.css";
import "./v45-layout-navigation.css";
import "./v46-dashboard.css";
import "./v47-stock-warehouse.css";
import "./v48-catalog-products.css";
import "./v49-purchases-suppliers.css";
import "./v50-sales-customers.css";
import "./v51-lots-expiry.css";
import "./v52-reports-analytics.css";
import "./v53-users-permissions.css";
import "./v54-settings-organization.css";
import "./v55-global-accessibility-responsive.css";
import "./v59-warehouse-workflows.css";
import "./v58-finance-operations.css";
import "./v61-sales-customers.css";
import "./v62-catalog-products.css";
import "./v63-rtl-polish.css";
import "./v60-purchases-suppliers.css";
import "./v65-floating-navigation-theme.css";
import "./v67-premium-shell-theme.css";
import "./v68-light-navigation-header.css";
import "./v70-premium-sidebar.css";
import "./v71-mobile-sidebar-redesign.css";
import "./v78-parts-request-workspace.css";
import "./v88-mobile-company-switch-compact.css";
import "./v89-mobile-company-selector-click-area.css";
import "./v90-company-customization.css";

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>
  );
}

// Register the app-shell worker after the page has loaded. Registration failures
// must never block the React application from starting.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
      console.warn("PWA service worker registration failed; the app remains available online:", error);
    });
  });
}


// Keep the installed Android PWA in portrait whenever the browser supports
// the Screen Orientation API. Some browsers require a user gesture before lock().
if (typeof window !== "undefined" && "orientation" in screen) {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (value: "portrait-primary") => Promise<void>;
  };
  const lockPortrait = async () => {
    const isInstalledApp =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (!isInstalledApp || !orientation.lock) return;

    try {
      await orientation.lock("portrait-primary");
    } catch (error) {
      console.info("Portrait orientation lock will retry after user interaction.", error);
    }
  };

  window.addEventListener("load", () => { void lockPortrait(); });
  window.addEventListener("pageshow", () => { void lockPortrait(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void lockPortrait();
  });
  document.addEventListener("pointerdown", () => { void lockPortrait(); }, { passive: true });
  document.addEventListener("touchstart", () => { void lockPortrait(); }, { passive: true });
}
