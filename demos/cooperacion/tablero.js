/* ============================================================
   DASHBOARD DE COOPERACIÓN
   Lee en vivo una hoja de Google (BASE.id) y dibuja cuatro pantallas.
   No guarda copia de los datos: si la hoja deja de compartirse, la página deja de mostrarlos.
   ============================================================ */
const HOJAS={co:"1_Cooperaciones",it:"2_Donaciones_items",mi:"3_Misiones",ins:"4_Instrumentos",va:"5_Valorizacion",ge:"6_Gestiones",pe:"7_Pendientes",ct:"8_Cooperantes",gi:"9_Gestion_interna"};
const META_POI={2026:4}; // meta anual de donaciones recibidas (POI). Añadir aquí la de cada año.
const CC="Código de cooperación", DIA=864e5;
let D={}, pest="res", busca="";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf=n=>Math.round(n).toLocaleString("es-PE").replace(/,/g," ");
const sol=n=>n>=1e6?"S/ "+(n/1e6).toFixed(2).replace(".",",")+" M":"S/ "+nf(n);
const fe=d=>d?d.toLocaleDateString("es-PE",{day:"2-digit",month:"2-digit",year:"numeric"}):"—";
const hoy=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const dd=(a,b)=>Math.round((b-a)/DIA);
const grupo=(a,f)=>{const m=new Map;a.forEach(x=>{const k=f(x);if(k!=null&&k!=="")m.set(k,(m.get(k)||[]).concat([x]))});return m};

/* ---------- 1. Leer la hoja de Google ---------- */
async function leer(h){
  const r=await fetch(`https://docs.google.com/spreadsheets/d/${BASE.id}/gviz/tq?tqx=out:json&headers=1&sheet=${h}&t=${Date.now()}`);
  const t=await r.text(), j=JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1));
  if(j.status!=="ok") throw Error("No se pudo leer la hoja "+h);
  const c=j.table.cols.map(x=>x.label.trim());
  return j.table.rows.map(f=>{const o={};f.c.forEach((v,i)=>{let x=v?v.v:null;const m=typeof x==="string"&&/^Date\((\d+),(\d+),(\d+)/.exec(x);if(m)x=new Date(+m[1],+m[2],+m[3]);o[c[i]]=x===""?null:x});return o}).filter(o=>o[c[0]]);
}
async function cargar(){
  $("#es").textContent="Leyendo la base en Google Drive…";
  try{
    const k=Object.keys(HOJAS), v=await Promise.all(k.map(x=>leer(HOJAS[x]))); const N={}; k.forEach((x,i)=>N[x]=v[i]); D=N; preparar(); filtros(); pintar();
    $("#es").textContent=`Última lectura de Google Drive: ${new Date().toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit",hour12:false})}. Se actualiza sola cada 5 minutos.`; $("#er").innerHTML="";
  }catch(e){ $("#es").textContent="Sin conexión con la base."; $("#er").innerHTML=`<div class="er"><b>No se pudo leer la base de datos.</b><br>Revise que la hoja siga compartida con «Cualquier persona con el enlace» y que no hayan cambiado los nombres de las pestañas. Detalle: ${esc(e.message)}</div>`; }
}
/* ---------- 2. Cálculos por fila (no dependen de las fórmulas de la hoja) ---------- */
function preparar(){
  const nom=new Map(D.ct.map(c=>[c["Código del cooperante"],c])), ge=grupo(D.ge,g=>g[CC]), h=hoy();
  D.va.forEach(v=>v.s=(+v["Cantidad"]||0)*(+v["Valor unitario"]||0)*(+v["Tipo de cambio"]||1));
  D.co.forEach(c=>{const t=nom.get(c["Código del cooperante"]);c.coop=t?(t["Sigla"]&&t["Sigla"].length>2&&t["Nombre oficial"].length>34?t["Sigla"]:t["Nombre oficial"]):"Sin dato";
    const f=(ge.get(c[CC])||[]).map(g=>g["Fecha"]).filter(x=>x&&x<=h);c.ult=f.length?new Date(Math.max(...f)):null;c.sin=c.ult?dd(c.ult,h):null;c.anio=(/-(\d{4})-/.exec(c[CC])||[])[1]});
}
/* ---------- 3. Filtros ---------- */
const FI=[["Año","anio"],["Modalidad","Modalidad"],["Cooperante","coop"],["Órgano usuario","Órgano usuario"],["Red","Red beneficiaria"],["Etapa","Etapa"],["Resultado","Resultado"],["Prioridad","Prioridad institucional"]]; const sel={};
function filtros(){
  $("#fi").innerHTML=FI.map(([n,k])=>{const o=[...new Set(D.co.map(c=>c[k]).filter(Boolean))].sort((a,b)=>String(a).localeCompare(b,"es"));if(sel[k]&&!o.includes(sel[k]))sel[k]="";return `<label>${n}<select data-k="${k}"><option value="">Todos</option>${o.map(x=>`<option${sel[k]===x?" selected":""}>${esc(x)}</option>`).join("")}</select></label>`}).join("")+`<button id="lim">Quitar filtros</button>`;
  $("#fi").querySelectorAll("select").forEach(s=>s.onchange=()=>{sel[s.dataset.k]=s.value;pintar()}); $("#lim").onclick=()=>{FI.forEach(f=>sel[f[1]]="");filtros();pintar()};
}
function vista(){
  const act=FI.some(f=>sel[f[1]]), co=D.co.filter(c=>FI.every(f=>!sel[f[1]]||c[f[1]]===sel[f[1]])), id=new Map(co.map(c=>[c[CC],c])), q=a=>a.filter(x=>id.has(x[CC]));
  return {co,id,it:q(D.it),mi:q(D.mi),ins:q(D.ins),va:q(D.va),ge:q(D.ge),pe:act?q(D.pe):D.pe};
}
/* ---------- 4. Piezas ---------- */
const kpi=(t,v,n)=>`<section class="c"><h2>${t}${BASE.sim?" (simulado)":""}</h2><p class="v">${v}</p><p class="n">${n}</p></section>`;
const card=(t,n,h)=>`<section class="c"><h2>${t}</h2><p class="n">${n}</p>${h}</section>`;
const vacio=t=>`<p class="va">${t}</p>`;
// barras: [etiqueta, valor, texto, detalle]
function barras(a,falta){ if(!a.length)return vacio(falta||"Sin datos en la base."); const m=Math.max(...a.map(x=>x[1]),1e-9);
  return `<div class="b">`+a.map(x=>`<span>${esc(x[0])}</span><div class="r" tabindex="0" data-t="${esc(`${x[0]}: ${x[2]??nf(x[1])}${x[3]?". "+x[3]:""}`)}">${x[1]?`<i style="width:${x[1]/m*72}%"></i>`:""}<b>${esc(x[2]??nf(x[1]))}</b></div>`).join("")+`</div>`}
const MO=[["Recibido","--a1"],["Aceptado","--a2"],["Ofrecido","--a3"]];
function valor(va,f,max=10){ const c=va.filter(v=>v["Quién aporta"]==="Cooperante"); let a=[...grupo(c,f)].map(([k,x])=>[k,MO.map(m=>x.filter(v=>v["Momento del valor"]===m[0]).reduce((s,v)=>s+v.s,0))]).map(x=>[...x,x[1].reduce((s,n)=>s+n,0)]).filter(x=>x[2]).sort((p,q)=>q[2]-p[2]).slice(0,max);
  if(!a.length)return vacio("La base no tiene montos para esta selección."); const m=a[0][2];
  return `<div class="lg">${MO.map(x=>`<span><i style="background:var(${x[1]})"></i>${x[0]}</span>`).join("")}</div><div class="b">`+a.map(x=>`<span>${esc(x[0])}</span><div class="r" tabindex="0" data-t="${esc(x[0]+": "+MO.map((o,i)=>o[0].toLowerCase()+" "+sol(x[1][i])).join("; "))}">${x[1].map((n,i)=>n?`<i style="width:${n/m*66}%;background:var(${MO[i][1]})"></i>`:"").join("")}<b>${sol(x[2])}</b></div>`).join("")+`</div>`}
const cuenta=(a,f,ord)=>{const r=[...grupo(a,f)].map(([k,x])=>[k,x.length]);return ord?r.sort((p,q)=>String(p[0]).localeCompare(q[0])):r.sort((p,q)=>q[1]-p[1])};
const prom=(a,f,v)=>[...grupo(a,f)].map(([k,x])=>{const m=x.reduce((s,y)=>s+v(y),0)/x.length;return [k,m,nf(m)+" días",x.length+(x.length===1?" respuesta":" respuestas")]}).sort((p,q)=>q[1]-p[1]);
const ver=(c,t)=>c?`<button class="lk" data-c="${esc(c)}">${esc(t)}</button>`:esc(t);
const tabla=(cab,filas)=>filas.length?`<div class="tw"><table><thead><tr>${cab.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.join("")}</tbody></table></div>`:vacio("No hay filas para esta selección.");
const celda=(x,u)=>`<td${u?' class="u"':""}>${x===null||x===undefined||x===""?"—":x}</td>`;
const nn=x=>x==null?null:nf(x);
const curso=c=>c["Resultado"]==="En curso";
/* ---------- 5. Pantallas ---------- */
const P={
res(V){
  const cv=V.va.filter(v=>v["Quién aporta"]==="Cooperante"), sm=a=>a.reduce((s,v)=>s+v.s,0), rec=sm(cv.filter(v=>v["Momento del valor"]==="Recibido")), tra=sm(cv.filter(v=>/Aceptado|Ofrecido/.test(v["Momento del valor"])&&curso(V.id.get(v[CC])))), nv=new Set(cv.map(v=>v[CC])).size;
  const y=sel.anio||V.co.map(c=>c.anio).filter(Boolean).sort().pop(), poi=V.co.filter(c=>c.anio===y&&c["¿Cuenta para la meta del POI?"]==="Sí").length, meta=META_POI[y];
  const be=V.co.filter(c=>c["Tipo de beneficiario"]==="Pacientes"&&c["Beneficiarios atendidos"]!=null), fin=V.co.filter(c=>!curso(c)), lo=fin.filter(c=>/^Lograda/.test(c["Resultado"])), rie=V.co.filter(c=>c["Alerta"]==="Riesgo de perder la cooperación"), ncos=sm(V.va.filter(v=>v["Quién aporta"]==="EsSalud"));
  const lleno=[["Etapa y resultado",c=>c["Etapa"]&&c["Resultado"]],["Fecha de inicio",c=>c["Fecha de inicio"]],["Red beneficiaria",c=>c["Red beneficiaria"]],["Beneficiarios previstos",c=>c["Beneficiarios previstos"]!=null],["Valor en soles",c=>cv.some(v=>v[CC]===c[CC])],["Responsable en la OFCI",c=>c["Responsable en la OFCI"]],["N.° de expediente",c=>c["N.° de expediente SGD"]]];
  return `<div class="g k">${kpi("Valor recibido",sol(rec),`Solo lo que ya llegó a EsSalud. Con monto: ${nv} de ${V.co.length} cooperaciones.`)}${kpi("Valor en trámite",sol(tra),"Ofrecido o aceptado; todavía no llega. No incluye préstamos.")}${kpi(`Donaciones para la meta ${y||""}`,poi+(meta?" de "+meta:""),meta?"Donaciones recibidas que cuentan para el POI.":"No hay meta registrada para este año.")}${kpi("Pacientes beneficiados",nf(be.reduce((s,c)=>s+c["Beneficiarios atendidos"],0)),`Dato registrado en ${be.length} cooperaciones.`)}</div>
  <div class="g c2">${card("¿En qué etapa están?",`Total: ${V.co.length}. En curso: ${V.co.length-fin.length}. Con resultado: ${fin.length}. Logradas: ${lo.length}.`,barras(cuenta(V.co,c=>c["Etapa"],1)))}${card("¿Cuáles están en riesgo?",`Cooperaciones que pueden perderse: ${rie.length}.`,rie.length?`<ul class="al">${rie.map(c=>`<li>${ver(c[CC],c["Título corto"])}<small><span class="ro">⚠ ${esc(c["Motivo de la demora"]||"")}</span> · ${esc(c["Estado en una línea"])}</small></li>`).join("")}</ul>`:vacio("Ninguna en esta selección."))}
  ${card("¿De qué modalidad viene el valor?","Aporte del cooperante, en soles.",valor(V.va,v=>V.id.get(v[CC])["Modalidad"]))}${card("¿Qué cooperante aporta más?",`Diez primeros. EsSalud pone o prevé poner ${sol(ncos)} de contrapartida.`,valor(V.va,v=>V.id.get(v[CC]).coop))}
  ${card("¿Cuántas hay por modalidad?","Número de cooperaciones.",barras(cuenta(V.co,c=>c["Modalidad"])))}${card("¿Qué tan completa está la base?","Cooperaciones que tienen el dato. Donde la barra es corta, falta registrar.",barras(lleno.map(([n,f])=>{const x=V.co.filter(f).length,p=V.co.length?x/V.co.length*100:0;return [n,p,nf(p)+" %",`${x} de ${V.co.length}`]})))}</div>
  ${card("Todas las cooperaciones","Pulse un título para ver su ficha completa.",tabla(["Cooperación","Cooperante","Modalidad","Etapa","Resultado","Último movimiento"],V.co.map(c=>`<tr>${celda(ver(c[CC],c["Título corto"]))}${celda(esc(c.coop))}${celda(esc(c["Modalidad"]))}${celda(esc(c["Etapa"]))}${celda(esc(c["Resultado"]))}${celda(fe(c.ult),1)}</tr>`)))}`},
don(V){
  const it=V.it.filter(i=>i["Repite otra cooperación"]!=="Sí"), h=hoy(), ad=it.filter(i=>i["Situación del bien"]==="En aduanas"), dn=V.co.filter(c=>/^Donación/.test(c["Modalidad"])), re=dn.filter(c=>/^Lograda/.test(c["Resultado"])), no=dn.filter(c=>/^No lograda/.test(c["Resultado"]));
  const vence=it.filter(i=>i["Fecha de vencimiento"]&&!/Distribuido|No recibido/.test(i["Situación del bien"])&&dd(h,i["Fecha de vencimiento"])<365).sort((a,b)=>a["Fecha de vencimiento"]-b["Fecha de vencimiento"]);
  const cub=it.filter(i=>i["Cantidad pedida por el área"]&&i["Cantidad recibida"]!=null).map(i=>[i["Producto"],i["Cantidad recibida"]/i["Cantidad pedida por el área"]*100,(i["Cantidad recibida"]/i["Cantidad pedida por el área"]*100).toFixed(1).replace(".",",")+" %",`Llegaron ${nf(i["Cantidad recibida"])} de ${nf(i["Cantidad pedida por el área"])}`]).sort((a,b)=>b[1]-a[1]);
  const ds=it.filter(i=>i["Fecha de arribo"]&&i["Fecha de recepción en almacén"]).map(i=>[i["Producto"],dd(i["Fecha de arribo"],i["Fecha de recepción en almacén"])]).sort((a,b)=>b[1]-a[1]).map(x=>[x[0],x[1],x[1]+" días"]);
  const f=i=>(i["Producto"]+" "+(V.id.get(i[CC])||{}).coop).toLowerCase().includes(busca);
  return `<div class="g k">${kpi("Donaciones recibidas",re.length,`De ${dn.length} gestiones de donación.`)}${kpi("Productos en aduanas",ad.length,ad.length?`El más antiguo lleva ${Math.max(0,...ad.filter(i=>i["Fecha de arribo"]).map(i=>dd(i["Fecha de arribo"],h)))} días desde su arribo.`:"Ninguno.")}${kpi("Vencen en menos de un año",vence.length,"Productos que aún no se distribuyen.")}${kpi("Pedidos sin oferta",it.filter(i=>i["Situación del bien"]==="Pedido").length,"Productos pedidos que ningún cooperante ha ofrecido.")}</div>
  <div class="g c2">${card("¿Dónde está cada producto?",`${it.length} productos. No se cuentan dos veces los que se repiten en la lista enviada a la OPS.`,barras(cuenta(it,i=>i["Situación del bien"])))}${card("¿Cuánto de lo pedido llegó?","Cantidad recibida entre cantidad pedida por el área.",barras(cub,"Ningún producto tiene a la vez cantidad pedida y recibida."))}
  ${card("¿Cuánto demora del arribo al almacén?","Días desde que llega al país hasta que entra al almacén de EsSalud.",barras(ds,"Falta registrar las fechas de arribo y de recepción."))}${card("¿Qué se está por vencer?","Productos sin distribuir, del más próximo al más lejano.",vence.length?`<ul class="al">${vence.slice(0,8).map(i=>`<li>${ver(i[CC],i["Producto"])}<small><span class="am">Vence el ${fe(i["Fecha de vencimiento"])}</span> · ${esc(i["Situación del bien"])}</small></li>`).join("")}</ul>`:vacio("Ninguno en esta selección."))}</div>
  ${no.length?`<div class="g">${card("¿Por qué no se lograron?","Gestiones de donación cerradas sin recibir el bien.",`<ul class="al">${no.map(c=>`<li>${ver(c[CC],c["Título corto"])}<small>${esc(c["Resultado"])} · ${esc(c["Estado en una línea"])}</small></li>`).join("")}</ul>`)}</div>`:""}
  ${card("Detalle por producto",`<input id="q" type="search" placeholder="Buscar producto o cooperante" aria-label="Buscar producto o cooperante" value="${esc(busca)}">`,tabla(["Producto","Cooperante","Situación","Pedido","Ofrecido","Recibido","Autorización sanitaria"],it.filter(f).map(i=>`<tr>${celda(ver(i[CC],i["Producto"]))}${celda(esc((V.id.get(i[CC])||{}).coop))}${celda(esc(i["Situación del bien"]))}${celda(nn(i["Cantidad pedida por el área"]),1)}${celda(nn(i["Cantidad ofrecida"]),1)}${celda(nn(i["Cantidad recibida"]),1)}${celda(esc(i["Autorización sanitaria"]))}</tr>`)))}`},
mis(V){
  const h=hoy(), he=V.mi.filter(m=>m["Fecha de fin"]&&m["Fecha de fin"]<h), s=k=>he.reduce((a,m)=>a+(+m[k]||0),0), vg=V.ins.filter(i=>i["Etapa del instrumento"]==="Vigente"), pv=vg.filter(i=>i["Fecha de vencimiento"]&&dd(h,i["Fecha de vencimiento"])<=90&&i["Fecha de vencimiento"]>=h);
  const et=m=>`${m["Establecimiento sede"]||"Sede por definir"} (${m["Fecha de inicio"]?m["Fecha de inicio"].toLocaleDateString("es-PE",{month:"short",year:"numeric"}):"sin fecha"})`;
  const nm=m=>(V.id.get(m[CC])||{})["Título corto"]||m["Código de misión"];
  const ag=[...V.mi.filter(m=>m["Fecha de inicio"]>=h).map(m=>[m["Fecha de inicio"],"Misión",nm(m),et(m),m[CC]]),...vg.filter(i=>i["Fecha de vencimiento"]>=h&&dd(h,i["Fecha de vencimiento"])<=183).map(i=>[i["Fecha de vencimiento"],"Vence",i["Nombre del instrumento"],"Renovar o cerrar antes de esta fecha",i[CC]])].filter(x=>dd(h,x[0])<=183).sort((a,b)=>a[0]-b[0]);
  const PM=["Declaración jurada de la Gerencia General","Autorización del Colegio Médico","Autorización del Colegio de Enfermeros","Trámite consular"];
  return `<div class="g k">${kpi("Misiones realizadas",he.length,`${nf(s("Voluntarios extranjeros"))} voluntarios extranjeros.`)}${kpi("Pacientes operados",nf(s("Pacientes operados")),`Dato registrado en ${he.filter(m=>m["Pacientes operados"]!=null).length} de ${he.length} misiones.`)}${kpi("Instrumentos vigentes",vg.length,`De ${V.ins.length} convenios, memorandos y membresías.`)}${kpi("Vencen en 90 días",pv.length,pv.length?esc(pv.map(i=>i["Nombre del instrumento"]).join(", ")):"Ninguno con fecha registrada.")}</div>
  <div class="g c2">${card("¿Cuántos pacientes operó cada misión?","Una persona se cuenta una vez, aunque tenga varias cirugías.",barras(he.filter(m=>m["Pacientes operados"]!=null).map(m=>[nm(m),+m["Pacientes operados"],null,`${nf(m["Procedimientos quirúrgicos"]||0)} cirugías registradas`]).sort((a,b)=>b[1]-a[1]),"Ninguna misión tiene este dato."))}${card("¿En qué paso está cada convenio?","Número de instrumentos.",barras(cuenta(V.ins,i=>i["Etapa del instrumento"])))}
  ${card("¿Qué viene en los próximos seis meses?","Misiones programadas y convenios que vencen.",ag.length?`<ul class="al">${ag.map(x=>`<li><b>${fe(x[0])}</b> · ${x[1]} · ${ver(x[4],x[2])}<small>${esc(x[3])}</small></li>`).join("")}</ul>`:vacio("No hay fechas registradas en ese plazo."))}${card("¿A qué redes llega la cooperación?",`Cooperaciones con red registrada: ${V.co.filter(c=>c["Red beneficiaria"]).length} de ${V.co.length}.`,barras(cuenta(V.co,c=>c["Red beneficiaria"])))}</div>
  <div class="g">${card("Permisos de las próximas misiones","Qué falta para que el equipo pueda operar.",tabla(["Misión","Inicio","Declaración jurada GG","Colegio Médico","Colegio de Enfermeros","Trámite consular"],V.mi.filter(m=>!(m["Fecha de fin"]&&m["Fecha de fin"]<h)).map(m=>`<tr>${celda(ver(m[CC],nm(m)))}${celda(fe(m["Fecha de inicio"]),1)}${PM.map(p=>celda(esc(m[p]))).join("")}</tr>`)))}</div>
  ${card("Convenios e instrumentos","Estado de cada uno.",tabla(["Instrumento","Etapa","Qué permite hacer","Vence","¿Plan de trabajo?"],V.ins.map(i=>`<tr>${celda(ver(i[CC],i["Nombre del instrumento"]))}${celda(esc(i["Etapa del instrumento"]))}${celda(esc(i["Qué permite hacer"]))}${celda(fe(i["Fecha de vencimiento"]),1)}${celda(esc(i["¿Tiene plan de trabajo?"]))}</tr>`)))}`},
seg(V){
  const h=hoy(), ab=V.pe.filter(p=>/Abierto|En proceso/.test(p["Estado del pendiente"])), ve=ab.filter(p=>p["Fecha límite"]&&p["Fecha límite"]<h), cf=ab.filter(p=>p["Fecha límite"]).length, qt=V.co.filter(c=>curso(c)&&c.sin>30).sort((a,b)=>b.sin-a.sin), rp=V.co.filter(c=>c["Reporte al cooperante"]==="Pendiente");
  const rs=V.ge.filter(g=>g["Fecha"]&&g["Fecha de la respuesta"]&&g["Precisión de la fecha"]!=="Solo mes").map(g=>({...g,d:dd(g["Fecha"],g["Fecha de la respuesta"])})), ti=new Map([...D.co.map(c=>[c[CC],c["Título corto"]]),...D.gi.map(g=>[g["Código de gestión interna"],g["Título"]])]);
  const mes=new Map; V.ge.forEach(g=>{const f=g["Fecha"];if(f&&f<=h&&g["Tipo de gestión"]!=="Documento de sustento"&&dd(f,h)<=366){const k=f.getFullYear()+"-"+String(f.getMonth()+1).padStart(2,"0");mes.set(k,(mes.get(k)||0)+1)}});
  const f=p=>(p["Qué falta"]+" "+p["Órgano responsable"]+" "+(ti.get(p[CC])||"")).toLowerCase().includes(busca);
  return `<div class="g k">${kpi("Pendientes abiertos",ab.length,`${new Set(ab.map(p=>p[CC])).size} casos tienen al menos uno.`)}${kpi("Pendientes vencidos",cf?ve.length:"Sin dato",cf?`De ${cf} con fecha límite.`:"Ningún pendiente tiene fecha límite registrada.")}${kpi("Sin movimiento en 30 días",qt.length,"Cooperaciones en curso con fecha de última gestión.")}${kpi("Reportes que espera el cooperante",rp.length,rp.length?"Sin el reporte, puede no haber otra donación.":"Ninguno pendiente.")}</div>
  <div class="g c2">${card("¿Qué área debe cada pendiente?","Pendientes abiertos. Cuando la memoria no nombra al área, se asigna a la OFCI.",barras(cuenta(ab,p=>p["Órgano responsable"])))}${card("¿Qué casos están detenidos?","Días desde la última gestión con fecha.",barras(qt.slice(0,10).map(c=>[c["Título corto"],c.sin,c.sin+" días"]),"Ninguno en esta selección."))}
  ${card("¿Cuánto demora cada respuesta?","Promedio de días, según el tipo de gestión.",barras(prom(rs,g=>g["Tipo de gestión"],g=>g.d),"Falta registrar la fecha de respuesta en «6_Gestiones»."))}${card("¿Qué vía responde antes?","Promedio de días de respuesta a solicitudes, según el canal.",barras(prom(rs.filter(g=>/Solicitud|Reiter/.test(g["Tipo de gestión"])&&V.id.get(g[CC])),g=>V.id.get(g[CC])["Canal"],g=>g.d),"Falta registrar la fecha de respuesta en «6_Gestiones»."))}
  ${card("¿Cuánto trabajo hubo cada mes?","Gestiones con fecha, últimos doce meses.",barras([...mes].sort().map(([k,n])=>[new Date(+k.slice(0,4),k.slice(5)-1,1).toLocaleDateString("es-PE",{month:"long",year:"numeric"}),n])))}${card("Trabajo interno de la oficina","Normas, plataformas, informes y pedidos de información.",`<ul class="al">${D.gi.map(g=>`<li>${esc(g["Título"])}<small>${esc(g["Tipo de gestión interna"])} · ${esc(g["Estado de la gestión interna"])}</small></li>`).join("")}</ul>`)}</div>
  ${card("Lista de pendientes",`<input id="q" type="search" placeholder="Buscar pendiente, área o caso" aria-label="Buscar pendiente" value="${esc(busca)}">`,tabla(["Qué falta","Caso","Responsable","Fecha límite","Atraso","Estado"],ab.filter(f).sort((a,b)=>(a["Fecha límite"]||9e15)-(b["Fecha límite"]||9e15)).map(p=>`<tr>${celda(esc(p["Qué falta"]))}${celda(ver(V.id.has(p[CC])?p[CC]:"",ti.get(p[CC])||p[CC]))}${celda(esc(p["Órgano responsable"]))}${celda(fe(p["Fecha límite"]),1)}${celda(p["Fecha límite"]&&p["Fecha límite"]<h?`<span class="ro">${dd(p["Fecha límite"],h)} días</span>`:null,1)}${celda(esc(p["Estado del pendiente"]))}</tr>`)))}`}};
/* ---------- 6. Ficha de una cooperación ---------- */
function ficha(id){
  const c=D.co.find(x=>x[CC]===id); if(!c)return; const q=a=>a.filter(x=>x[CC]===id), dl=a=>`<dl>${a.filter(x=>x[1]!=null&&x[1]!=="").map(([k,v])=>`<dt>${k}</dt><dd>${esc(v instanceof Date?fe(v):typeof v==="number"?nf(v):v)}</dd>`).join("")}</dl>`;
  const ge=q(D.ge).sort((a,b)=>(b["Fecha"]||0)-(a["Fecha"]||0));
  $("#di").innerHTML=`<div class="di"><form method="dialog"><button>Cerrar</button></form><h2>${esc(c["Título corto"])}</h2>${dl([["Código",c[CC]],["Cooperante",c.coop],["Modalidad",c["Modalidad"]],["Objeto",c["Objeto"]],["Etapa",c["Etapa"]],["Resultado",c["Resultado"]],["Estado",c["Estado según la memoria"]||c["Estado en una línea"]],["Qué lo demora",c["Motivo de la demora"]],["Órgano usuario",c["Órgano usuario"]],["Red",c["Red beneficiaria"]],["Establecimiento",c["Establecimiento beneficiario"]],["Responsable en la OFCI",c["Responsable en la OFCI"]],["Beneficiarios previstos",c["Beneficiarios previstos"]],["Beneficiarios atendidos",c["Beneficiarios atendidos"]],["Ficha de la memoria",c["Ficha de la memoria"]],["Campos ficticios",c["Campos ficticios"]]])}
  ${q(D.va).length?`<h3>Valor</h3>${tabla(["Descripción","Aporta","Momento","Soles","Fuente"],q(D.va).map(v=>`<tr>${celda(esc(v["Descripción"]))}${celda(esc(v["Quién aporta"]))}${celda(esc(v["Momento del valor"]))}${celda(nf(v.s),1)}${celda(esc(v["Documento fuente"]))}</tr>`))}`:""}
  ${q(D.it).length?`<h3>Productos</h3>${tabla(["Producto","Situación","Pedido","Ofrecido","Recibido"],q(D.it).map(i=>`<tr>${celda(esc(i["Producto"]))}${celda(esc(i["Situación del bien"]))}${celda(nn(i["Cantidad pedida por el área"]),1)}${celda(nn(i["Cantidad ofrecida"]),1)}${celda(nn(i["Cantidad recibida"]),1)}</tr>`))}`:""}
  ${q(D.pe).length?`<h3>Pendientes</h3><ul>${q(D.pe).map(p=>`<li>${esc(p["Qué falta"])} <b>(${esc(p["Órgano responsable"])})</b></li>`).join("")}</ul>`:""}
  ${ge.length?`<h3>Gestiones</h3>${tabla(["Fecha","Qué se hizo","Documento"],ge.map(g=>`<tr>${celda(g["Precisión de la fecha"]==="Día"||!g["Precisión de la fecha"]?fe(g["Fecha"]):esc(g["Fecha como dice la memoria"]||"Sin fecha"),1)}${celda(esc(g["Qué se hizo"]))}${celda(esc(g["N.° de documento"]))}</tr>`))}`:""}</div>`; $("#di").showModal();
}
/* ---------- 7. Dibujar y escuchar ---------- */
function pintar(){ document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-selected",b.dataset.p===pest)); $("#ma").innerHTML=P[pest](vista());
  const q=$("#q"); if(q)q.oninput=()=>{busca=q.value.toLowerCase();const p=q.selectionStart;pintar();const n=$("#q");n.focus();n.setSelectionRange(p,p)}; }
document.body.innerHTML=`${BASE.sim?`<div class="sim"><div class="w">SIMULACIÓN: esta página mezcla datos reales con datos ficticios. No use sus cifras.</div></div>`:""}<div class="w"><header><h1>${BASE.titulo}</h1><p>${BASE.sub}</p></header><div class="st"><span id="es" role="status"></span><button id="re">Actualizar ahora</button></div><div id="er"></div><div class="fi" id="fi"></div><nav role="tablist">${[["res","Resumen"],["don","Donaciones"],["mis","Misiones y convenios"],["seg","Seguimiento y pendientes"]].map(x=>`<button role="tab" data-p="${x[0]}">${x[1]}</button>`).join("")}</nav><main id="ma"></main><footer>${BASE.pie}</footer></div><dialog id="di"></dialog><div id="tip"></div>`;
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{pest=b.dataset.p;busca="";pintar()});
$("#re").onclick=cargar;
document.addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(b)ficha(b.dataset.c);if(e.target.id==="di")e.target.close()});
const tip=$("#tip"), mos=(e,x,y)=>{const r=e.closest&&e.closest("[data-t]");if(!r){tip.style.display="none";return}tip.textContent=r.dataset.t;tip.style.display="block";const b=r.getBoundingClientRect();x??=b.left+60;y??=b.bottom;tip.style.left=Math.min(x+12,innerWidth-tip.offsetWidth-8)+"px";tip.style.top=Math.min(y+14,innerHeight-tip.offsetHeight-8)+"px"};
document.addEventListener("pointermove",e=>mos(e.target,e.clientX,e.clientY)); document.addEventListener("focusin",e=>mos(e.target));
cargar(); setInterval(()=>{if(!document.hidden&&!$("#di").open)cargar()},3e5);
