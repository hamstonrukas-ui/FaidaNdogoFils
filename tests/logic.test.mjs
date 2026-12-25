import {emptyS,calc,openDay,stockOf,dayStats,recetteJour,tiroirJour} from "../src/lib/data.js";
import {toRows,index,loadAll,flushDiff} from "../src/lib/sync.js";
import * as A from "../src/lib/actions.js";
import {toFcStr,fm,usdText} from "../src/lib/format.js";
let S=emptyS(),fails=0;
const ok=(c,t)=>{console.log((c?"OK   ":"ECHEC ")+t);if(!c)fails++};
const mutate=fn=>{S=structuredClone(S);fn(S)};
const C=()=>calc(S),J=()=>openDay(S);
const DB={};const tbl=t=>DB[t]=DB[t]||[];
const sb={from:t=>({
 upsert:async(rows,o)=>{const ks=o.onConflict.split(",");rows.forEach(r=>{const i=tbl(t).findIndex(x=>ks.every(k=>x[k]===r[k]));if(i>=0)tbl(t)[i]={...tbl(t)[i],...r};else tbl(t).push({...r})});return{error:null}},
 insert:async rows=>{rows.forEach(r=>tbl(t).push(r));return{error:null}},
 delete:()=>{const f=[],b={in:(c,v)=>{f.push(x=>v.includes(x[c]));return b},eq:(c,v)=>{f.push(x=>x[c]===v);return b},then:res=>{DB[t]=tbl(t).filter(x=>!f.every(g=>g(x)));res({error:null})}};return b},
 select:()=>{const b={order:()=>b,range:async(a,z)=>({data:JSON.parse(JSON.stringify(tbl(t).slice(a,z+1))),error:null})};return b}})};
let snap=index(toRows(emptyS()));
const save=async()=>{const r=await flushDiff(sb,snap,S);snap=r.snap;return r};

// sans journée
ok(A.checkCa(J(),{m:"100"})!=null,"caisse refusée sans journée ouverte");
mutate(n=>n.journees.push({id:"j1",o:Date.now(),f:null,co:calc(n).caisse}));
ok(!!J(),"journée ouverte");
mutate(n=>A.applyArticle(n,{n:"Riz",u:"sac"}));mutate(n=>A.applyArticle(n,{n:"Spaghetti",u:"carton"}));
ok(A.checkArticle(S,{n:"riz",u:""})!=null,"article en double refusé");
mutate(n=>A.applyCa(n,J(),{m:"100",i:"fonds"}));ok(C().caisse===100,"caisse 100");
const op1={src:"caisse",m:"100",i:"A"};ok(A.checkOp(C(),J(),op1)==null,"achat accepté");
mutate(n=>A.applyOp(n,J(),op1));ok(C().caisse===0,"caisse 0 après achat");
ok(A.checkOp(C(),J(),{src:"caisse",m:"5",i:""})!=null,"achat refusé si caisse insuffisante");
const riz=S.articles[0].id,spa=S.articles[1].id;
let r=A.checkRecv(S,C(),J(),S.ops[0],[{a:riz,q:"10",c:"100"}]);ok(!r.error,"réception valide");
mutate(n=>A.applyRecv(n,S.ops[0].id,r.lines));ok(stockOf(C(),riz).q===10&&C().sv===100,"stock 10 valant 100");
const v1={a:riz,q:"4",p:"12",mode:"cash",client:"",e:""};ok(A.checkVente(C(),J(),v1)==null,"vente acceptée");
mutate(n=>A.applyVente(n,J(),v1));ok(C().caisse===48&&C().tp===8&&stockOf(C(),riz).q===6,"vente : caisse 48, bénéfice 8, stock 6");
ok(C().caIn+C().tp===108,"chiffre d'affaires = argent ajouté 100 + bénéfices 8 = 108");
ok(A.checkVente(C(),J(),{...v1,q:"50"})!=null,"vente refusée si stock insuffisant");
mutate(n=>A.applyOp(n,J(),{src:"caisse",m:"45",i:"B"}));r=A.checkRecv(S,C(),J(),S.ops[1],[{a:riz,q:"5",c:"45"}]);mutate(n=>A.applyRecv(n,S.ops[1].id,r.lines));
ok(Math.abs(C().caisse-3)<1e-9,"caisse 3");
const v2={a:riz,q:"7",p:"12",mode:"dette",client:"Jean",e:"2026-12-30"};ok(A.checkVente(C(),J(),{...v2,client:""})!=null,"dette sans client refusée");
mutate(n=>A.applyVente(n,J(),v2));ok(Math.abs(stockOf(C(),riz).val-36)<1e-9&&Math.abs(C().dette-84)<1e-9,"FIFO : reste 4 sacs à 9 $, dette 84 $");
const d1={a:riz,q:"1",nom:"Sachet",q2:"20",u:"sachet"};ok(A.checkDetail(S,C(),J(),d1)==null,"détail accepté");
mutate(n=>A.applyDetail(n,J(),d1));ok(S.articles.length===3&&stockOf(C(),S.articles[2].id).q===20,"détail : 20 sachets");
// clôture
let clo=A.initClo();clo.cnt={[riz]:"2",[spa]:"0",[S.articles[2].id]:"20"};
ok(A.checkCloNext(C(),clo)==null,"comptage complet");ok(A.checkCloNext(C(),A.initClo())!=null,"comptage incomplet refusé");
let k=A.cloCalc(S,C(),clo,J());ok(k.nw.length===1&&Math.abs(k.nw[0].q-1)<1e-9&&k.nw[0].p===12,"1 vente oubliée détectée, prix proposé 12");
ok(k.base.ventes===48&&k.exp===60&&C().caisse===3,"recette attendue 60 (ventes 48 + oubliée 12), sans le fond de caisse ni les achats (caisse totale "+C().caisse+")");
clo={...clo,cash:"55"};ok(A.checkSeal(J(),k,clo)!=null,"clôture refusée sans conclusion");
clo={...clo,note:"Test"};ok(A.checkSeal(J(),k,clo)==null,"clôture acceptée");
mutate(n=>A.applySeal(n,J(),k,clo));const J0=S.journees[0];
ok(!openDay(S)&&J0.f>0&&Math.abs(J0.exp-60)<1e-9&&Math.abs(J0.ec+5)<1e-9&&Math.abs(C().caisse-10)<1e-9,"journée clôturée : attendu "+J0.exp+", compté "+J0.cash+", écart "+J0.ec+", caisse "+C().caisse);
const vid=S.ventes[0].id;ok(A.checkDel(S,C(),J(),"vente",vid)!=null,"vente d'une journée clôturée non supprimable");
// journée 2 : encaisser la dette, supprimer une vente du jour
ok(A.checkStart(C(),"50")!=null&&A.checkStart(C(),"-1")!=null&&A.checkStart(C(),"5")==null&&A.checkStart(C(),"")==null,"fond de change : trop grand ou négatif refusé, valide accepté");
const cBefore=C().caisse;mutate(n=>A.applyStart(n,"5"));
ok(J().fo===5&&Math.abs(C().caisse-(cBefore-5))<1e-9,"le fond de change (5) sort de la caisse : "+cBefore+" → "+C().caisse);
const dv=S.ventes.find(v=>v.mode==="dette").id;const c0=C().caisse;mutate(n=>A.applyPay(n,dv));ok(Math.abs(C().caisse-c0)<1e-9&&tiroirJour(S,J())===89,"dette encaissée : les 84 entrent dans le tiroir (5 + 84 = 89), pas encore en caisse");
ok(recetteJour(S,J()).dettes===84&&recetteJour(S,J()).total===84,"la dette encaissée compte dans la recette du jour suivant");
mutate(n=>A.applyCa(n,J(),{m:"20",i:"x"}));const cid=S.ca[S.ca.length-1].id;ok(A.checkDel(S,C(),J(),"ca",cid)==null,"entrée du jour supprimable");
mutate(n=>A.applyDel(n,"ca",cid));ok(!S.ca.some(x=>x.id===cid),"entrée supprimée");
// devises
ok(A.checkRate("")!=null&&A.checkRate("0")!=null&&A.checkRate("2800")==null,"taux invalide refusé, taux valide accepté");
mutate(n=>A.applyRate(n,"2800"));ok(S.params.taux===2800&&!!S.params.id,"taux enregistré");
ok(toFcStr("10","USD",2800)==="28000"&&toFcStr("500","FC",2800)==="500"&&toFcStr("","USD",2800)==="","saisie en USD convertie en FC");
ok(fm(12500).endsWith(" FC")&&usdText(28000,2800).startsWith("10,00"),"affichage FC principal, USD calculé ("+fm(12500)+" / "+usdText(28000,2800)+")");
// clôture du jour 2 : tout l'argent compté dans le tiroir retourne directement en caisse
let clo2=A.initClo();C().rows.forEach(r=>{clo2.cnt[r.a.id]=String(r.q)});
let k2=A.cloCalc(S,C(),clo2,J());ok(k2.exp===89&&k2.fo===5&&k2.nw.length===0,"tiroir attendu 89 = fond 5 + dette encaissée 84 (reçu : "+k2.exp+")");
clo2={...clo2,cash:"87",note:"ok"};ok(A.checkSeal(J(),k2,clo2)==null,"clôture avec tiroir acceptée");
mutate(n=>A.applySeal(n,J(),k2,clo2));
ok(!openDay(S)&&S.journees[1].ec===-2&&Math.abs(C().caisse-(c0+87))<1e-9&&!S.ca.some(x=>x.adj&&x.j===S.journees[1].id),"clôture : les 87 comptés retournent directement en caisse ("+C().caisse+"), écart -2 sans ajustement");
// synchronisation
const res=await save();console.log("tables :",Object.keys(DB).map(t=>t+"="+DB[t].length).join(" "),res.logError||"");
const before=JSON.stringify(toRows(S));
const L=await loadAll(sb);ok(JSON.stringify(toRows(L.S))===before,"aller-retour Supabase identique");
ok(L.S.journees.length===2&&L.S.ventes.every(v=>v.j),"journées et liens rechargés");
ok(L.S.params.taux===2800&&L.S.params.id===S.params.id,"taux de change rechargé");
const st=dayStats(L.S,L.S.journees[0],calc(L.S));ok(st.tot>0,"statistiques d'une journée clôturée");
console.log(fails?fails+" échec(s)":"tous les tests passent");
