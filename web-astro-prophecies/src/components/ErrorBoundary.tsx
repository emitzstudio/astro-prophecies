import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * Catches render crashes so a visitor never sees a blank white page.
 * Shows a calm recovery card with "Try again" and "Home".
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[app crash]", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFF9EF", padding: 24, fontFamily: "'Source Sans 3', system-ui, sans-serif" }}>
        <div style={{ maxWidth: 380, textAlign: "center", color: "#5A1420" }}>
          <a href="/" aria-label="Astro Prophecies home"><img src="/brand/core-512.webp" alt="" width={64} height={64} style={{ borderRadius: 999, margin: "0 auto" }} /></a>
          <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 28, fontWeight: 600, marginTop: 12 }}>Something slipped out of orbit</h1>
          <p style={{ fontSize: 14, opacity: 0.8, marginTop: 6 }}>
            This page hit an error. Your details are safe on this device. If you use your browser's translate feature, switching it off for this site can help.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18 }}>
            <button type="button" onClick={() => { this.setState({ error: null }); window.location.reload(); }} style={{ background: "#F26B1D", color: "#fff", border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }}>Try again</button>
            <a href="/" style={{ border: "1px solid #C9A24B", color: "#5A1420", borderRadius: 999, padding: "10px 18px", fontWeight: 700, textDecoration: "none" }}>Home</a>
          </div>
        </div>
      </div>
    );
  }
}
