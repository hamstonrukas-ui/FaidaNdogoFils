import { useState } from "react";
import { chercher } from "../lib/classement.js";

// Barre de recherche d'articles
export const SearchBox = ({ q, setQ }) => (
  <input type="search" inputMode="search" autoComplete="off" aria-label="Rechercher un article" placeholder="Rechercher un article…"
    value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
);

// Choix d'un article : on tape une partie du nom puis on touche l'article.
// items = [{ a: article, info: texte facultatif }]
export function ArticleSelect({ items, value, onPick }) {
  const [q, setQ] = useState("");
  const choisi = items.find((x) => x.a.id === value);
  if (choisi) return (
    <div className="row">
      <span><b>{choisi.a.n}</b>{choisi.info && <span className="mu" style={{ display: "block" }}>{choisi.info}</span>}</span>
      <button type="button" className="sm ghost" onClick={() => { setQ(""); onPick(""); }}>Changer</button>
    </div>
  );
  const trouves = chercher(items, q);
  return (
    <div>
      <SearchBox q={q} setQ={setQ} />
      <div style={{ maxHeight: 220, overflowY: "auto", border: "1px solid var(--bd)", borderRadius: 10 }}>
        {trouves.map((x) => (
          <button type="button" key={x.a.id} onClick={() => onPick(x.a.id)}
            style={{ display: "block", width: "100%", textAlign: "left", margin: 0, border: 0, borderBottom: "1px solid var(--bd)", borderRadius: 0, background: "#fff", color: "var(--tx)" }}>
            {x.a.n}{x.info && <span className="mu" style={{ display: "block", fontWeight: 500 }}>{x.info}</span>}
          </button>
        ))}
        {!trouves.length && <div className="mu" style={{ padding: 12 }}>Aucun article trouvé.</div>}
      </div>
    </div>
  );
}
