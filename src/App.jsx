import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { configError, configured, sb } from "./lib/supabase.js";
import { useStore } from "./store.jsx";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import Accueil from "./pages/Accueil.jsx";
import Journees from "./pages/Journees.jsx";
import Articles from "./pages/Articles.jsx";
import Caisse from "./pages/Caisse.jsx";
import Achats from "./pages/Achats.jsx";
import Depenses from "./pages/Depenses.jsx";
import Ventes from "./pages/Ventes.jsx";
import Detail from "./pages/Detail.jsx";
import Dettes from "./pages/Dettes.jsx";
import Stock from "./pages/Stock.jsx";
import Cloture from "./pages/Cloture.jsx";
import Parametres from "./pages/Parametres.jsx";
import Menu from "./pages/Menu.jsx";
import Objectifs from "./pages/Objectifs.jsx";
import Historique from "./pages/Historique.jsx";
import Controle from "./pages/Controle.jsx";
import { NOM } from "./lib/brand.js";

const Plain = ({ children }) => <main><h1>{NOM}</h1>{children}</main>;

export default function App() {
  const { booting, user, ready, loadError, logout } = useStore();
  if (!configured || !sb) return (
    <Plain>
      <div className="msg">Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans les variables d’environnement de l’hébergeur (Vercel ou GitHub), puis relancez la compilation.</div>
      {configError && <p className="mu">Détail : {configError}</p>}
    </Plain>
  );
  if (booting) return <Plain><p className="mu">Chargement…</p></Plain>;
  if (!user) return <Login />;
  if (loadError) return (
    <Plain>
      <div className="msg" role="alert">Lecture impossible : {loadError}</div>
      {!loadError.startsWith("Pas de connexion") && <p className="mu">Vérifiez que le fichier supabase.sql a bien été exécuté, puis réessayez.</p>}
      <button onClick={() => location.reload()}>Réessayer</button>
      <button className="ghost" style={{ marginLeft: 8 }} onClick={logout}>Déconnexion</button>
    </Plain>
  );
  if (!ready) return <Plain><p className="mu">Chargement des données…</p></Plain>;
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Accueil />} />
          <Route path="journees" element={<Journees />} />
          <Route path="journees/:id" element={<Journees />} />
          <Route path="articles" element={<Articles />} />
          <Route path="caisse" element={<Caisse />} />
          <Route path="achats" element={<Achats />} />
          <Route path="depenses" element={<Depenses />} />
          <Route path="ventes" element={<Ventes />} />
          <Route path="detail" element={<Detail />} />
          <Route path="dettes" element={<Dettes />} />
          <Route path="stock" element={<Stock />} />
          <Route path="cloture" element={<Cloture />} />
          <Route path="parametres" element={<Parametres />} />
          <Route path="menu" element={<Menu />} />
          <Route path="historique" element={<Historique />} />
          <Route path="historique/:id" element={<Historique />} />
          <Route path="controle" element={<Controle />} />
          <Route path="objectifs" element={<Objectifs />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
