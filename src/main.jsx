import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { StoreProvider } from "./store.jsx";
import "./styles.css";

// Affiche l'erreur au lieu d'une page blanche
class Boundary extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <main>
        <h1>Gestion du magasin</h1>
        <div className="msg" role="alert">Erreur : {String(this.state.err.message || this.state.err)}</div>
        <button onClick={() => location.reload()}>Recharger</button>
      </main>
    );
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Boundary>
      <StoreProvider>
        <App />
      </StoreProvider>
    </Boundary>
  </React.StrictMode>
);

// Garde les fichiers de l'application sur l'appareil pour pouvoir l'ouvrir sans connexion
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
