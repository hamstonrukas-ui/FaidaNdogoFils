import { Link } from "react-router-dom";
import { Icon } from "../components/Icon.jsx";
import { SECTIONS } from "../lib/brand.js";

export default function Menu() {
  return (
    <>
      <h1>Menu</h1>
      {SECTIONS.map((s) => (
        <section key={s.titre}>
          <h2>{s.titre}</h2>
          <div className="tiles">
            {s.items.map(([to, t, d, ic]) => (
              <Link key={to} className="tile ic" to={to}>
                <span className="ico"><Icon name={ic} /></span>
                <span className="tt"><b>{t}</b><small>{d}</small></span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
