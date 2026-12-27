import { useState } from "react";
import { useStore } from "../store.jsx";
import { Icon } from "../components/Icon.jsx";
import { NOM, SOUS_TITRE } from "../lib/brand.js";

export default function Login() {
  const { signIn, signUp } = useStore();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const go = (fn) => async (e) => { e.preventDefault(); setBusy(true); setMsg((await fn(email.trim(), pw)) || ""); setBusy(false); };
  return (
    <main>
      <div className="hero">
        <span className="logo"><Icon name="bag" size={32} /></span>
        <h1>{NOM}</h1>
        <p className="mu">{SOUS_TITRE}</p>
      </div>
      {msg && <div className="msg" role="alert">{msg}</div>}
      <form className="card" onSubmit={go(signIn)}>
        <label htmlFor="email">E-mail</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="pw">Mot de passe</label>
        <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button type="submit" disabled={busy}>Se connecter</button>
        <button type="button" className="ghost" style={{ marginLeft: 8 }} disabled={busy} onClick={go(signUp)}>Créer le compte</button>
      </form>
    </main>
  );
}
