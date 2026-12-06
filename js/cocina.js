// FORJA · Modo cocina: genera los pasos de cada plato a partir de sus ingredientes y gramos,
// y los anima en 3D (js/three/cocina.js)
const ICOL = {
  avena: ["#d9b77c", "grano"], leche: ["#f7f3ea", "liquido"], plátano: ["#f3d04a", "rodaja"], huevo: ["#f6c642", "huevo"], claras: ["#fffbe8", "liquido"],
  "pan integral": ["#a8703a", "pan"], "yogur griego": ["#fbfbf7", "liquido"], nueces: ["#9c6b3c", "cubo"], fruta: ["#e5304a", "esfera"], aguacate: ["#7fb547", "rodaja"],
  tomate: ["#e0322b", "rodaja"], chía: ["#3b3b3b", "grano"], "bebida de avena": ["#efe6d6", "liquido"], "tortita de arroz": ["#f1e6c8", "rodaja"], pavo: ["#f0c9b0", "loncha"],
  "queso fresco": ["#fbf8ef", "cubo"], pollo: ["#f2d4b0", "filete"], arroz: ["#f7f4ec", "grano"], brócoli: ["#2f9a3e", "esfera"], "pasta integral": ["#d6a85a", "tira"],
  atún: ["#d9b2a0", "grano"], ternera: ["#a2382c", "filete"], patata: ["#e8c98a", "cubo"], ensalada: ["#7fc25a", "hoja"], lentejas: ["#7a5230", "grano"],
  zanahoria: ["#ef7d22", "rodaja"], espinacas: ["#2f8f3a", "hoja"], salmón: ["#f2845c", "filete"], quinoa: ["#e8d9a8", "grano"], espárragos: ["#5aa64a", "tira"],
  boniato: ["#e57a2e", "cubo"], "judías verdes": ["#4f9e35", "tira"], garbanzos: ["#e1b96b", "esfera"], merluza: ["#f6f1e8", "filete"], calabaza: ["#f08a24", "cubo"],
  wrap: ["#e9d3a3", "pan"], gambas: ["#f39a7a", "tira"], champiñón: ["#d9c7ad", "rodaja"], tofu: ["#f4ecd2", "cubo"], maíz: ["#f5d142", "grano"], manzana: ["#d8392b", "rodaja"],
  almendras: ["#b07a46", "cubo"], requesón: ["#fbfbf7", "cubo"], miel: ["#e8a317", "liquido"], "crema de cacahuete": ["#b07a3a", "liquido"], hummus: ["#d9c08a", "liquido"],
  "proteína en polvo": ["#c9a36b", "polvo"], "aceite de oliva": ["#c9b13a", "liquido"], "cerdo magro": ["#e8b6a0", "filete"], cuscús: ["#ead49a", "grano"], calabacín: ["#5f9a3e", "rodaja"],
  bacalao: ["#f6f1e8", "filete"], "judías blancas": ["#f1ead9", "esfera"], pimiento: ["#d9262c", "tira"], cebolla: ["#efe0d0", "tira"], "salsa de tomate": ["#c8281f", "liquido"],
  "ternera picada": ["#a8463a", "grano"], mejillones: ["#2b2b3a", "esfera"], edamame: ["#79c043", "esfera"], sardinas: ["#8fa3b5", "filete"], berenjena: ["#4b2a5a", "rodaja"],
  pulpo: ["#c46a7a", "rodaja"], "mozzarella light": ["#fbf8ef", "rodaja"], caballa: ["#7f95a8", "filete"], sepia: ["#f2ece2", "tira"], guisantes: ["#6dbb45", "esfera"],
  pepino: ["#66a84a", "rodaja"], kéfir: ["#f7f6f0", "liquido"], "queso cottage": ["#fbfbf7", "grano"], arándanos: ["#3b4aa8", "esfera"], fresas: ["#e5304a", "rodaja"],
  granola: ["#c9893c", "grano"], "mantequilla de almendra": ["#b98a5a", "liquido"], "pan de centeno": ["#6e4a2c", "pan"], "jamón serrano": ["#b8423e", "loncha"],
  tempeh: ["#c9a46a", "cubo"], coliflor: ["#f3efe2", "esfera"], remolacha: ["#8a1e3c", "rodaja"], dátiles: ["#5a3418", "esfera"], "cacao puro": ["#3e2415", "polvo"],
  aceitunas: ["#4a5a24", "esfera"], "semillas de calabaza": ["#5f7a3a", "grano"], lubina: ["#cfd6dc", "filete"], dorada: ["#d4d0c2", "filete"],
  "pasta de legumbres": ["#d98a3a", "tira"], "tortilla de maíz": ["#f0d58a", "pan"], "pavo picado": ["#e6b7a0", "grano"], "fideos de arroz": ["#f3efe3", "tira"], "salsa de soja": ["#3a1f10", "liquido"], "queso parmesano": ["#f3dc8a", "polvo"], "leche de coco light": ["#fbf8ef", "liquido"],
};
// Crudo → cocido (multiplicador de peso)
const COCIDO = { "fideos de arroz": 2.4, arroz: 2.5, "pasta integral": 2.2, "pasta de legumbres": 2.2, quinoa: 2.7, cuscús: 2.5, lentejas: 2.5, garbanzos: 2.2, "judías blancas": 2.3 };
const N = (a) => tr(a); // nombre del ingrediente en el idioma activo
const gtxt = (a, g) => L("{0} g de {1}", g, N(a));
const lista = (I) => { const x = I.map(([a, g]) => gtxt(a, g)); return x.length > 1 ? x.slice(0, -1).join(", ") + Y() + x[x.length - 1] : x.join(""); };

// ───────── Puntos de cocción que el usuario puede elegir ─────────
// [clave, nombre, temperatura interior °C (0 = no aplica), color del interior, valor (minutos o factor)]
const PUNTOS = {
  carne: { t: "Punto de la carne", def: "punto", ops: [["poco", "Poco hecha", 52, "#b8323a", 2], ["punto", "Al punto", 57, "#d4606a", 3], ["hecha", "Hecha", 63, "#c79486", 4], ["muy", "Muy hecha", 71, "#9a7d70", 5.5]] },
  cerdo: { t: "Punto del cerdo", def: "jugoso", ops: [["jugoso", "Jugoso", 63, "#ecc0b4", 3.5], ["hecho", "Bien hecho", 71, "#dcc8bb", 5]] },
  salmon: { t: "Punto del pescado", def: "jugoso", ops: [["jugoso", "Jugoso", 50, "#f2916e", 2], ["hecho", "Hecho", 60, "#f6c6ab", 3.5]] },
  huevo: { t: "Punto del huevo", def: "mollet", ops: [["agua", "Pasado por agua", 0, "#f8b724", 3], ["mollet", "Mollet", 0, "#f5a91c", 6], ["duro", "Duro", 0, "#f3d98a", 10]] },
  revuelto: { t: "Textura del revuelto", def: "cremoso", ops: [["cremoso", "Cremoso", 0, "#f7d35a", 2], ["firme", "Firme", 0, "#f2d77e", 4]] },
  pasta: { t: "Punto de la pasta", def: "dente", ops: [["dente", "Al dente", 0, "#d6a85a", -1], ["punto", "En su punto", 0, "#ddb46c", 0], ["blanda", "Blanda", 0, "#e4c486", 2]] },
  arroz: { t: "Punto del arroz", def: "suelto", ops: [["suelto", "Suelto", 0, "#f3eee0", 15], ["tierno", "Tierno", 0, "#f7f4ec", 18]] },
  patata: { t: "Punto de la patata", def: "tierna", ops: [["firme", "Firme (ensalada)", 0, "#ecd29a", 12], ["tierna", "Tierna", 0, "#efd9a8", 15], ["pure", "Para puré", 0, "#f3e3bd", 20]] },
  verdura: { t: "Punto de la verdura", def: "cruj", ops: [["cruj", "Crujiente", 0, "#2f9a3e", .7], ["tierna", "Tierna", 0, "#5aa64a", 1]] },
};
const punto = (k) => { const P = PUNTOS[k], sel = (CK && CK.punto[k]) || P.def; return P.ops.find((o) => o[0] === sel) || P.ops[0]; };
const nf = (x) => (LANG == "en" ? String(Math.round(x * 10) / 10) : String(Math.round(x * 10) / 10).replace(".", ","));
const litros = (g, porKg, min = 1) => Math.max(min, Math.round((g / 1000) * porKg * 2) / 2); // en medios litros
const cuch = (g) => { const n = Math.max(.5, Math.round((g / 12) * 2) / 2); return n === 1 ? L("1 cucharada rasa") : L("{0} cucharadas rasas", nf(n)); }; // sal (≈ 12 g por cucharada)

// Cómo se corta cada cosa
const CORTE = {
  patata: "Pela {0} g de patata y córtala en dados de 2-3 cm, todos del mismo tamaño para que se cuezan a la vez.",
  boniato: "Pela {0} g de boniato y córtalo en dados de 2 cm.",
  cebolla: "Pela {0} g de cebolla, pártela por la mitad y córtala en tiras finas (juliana).",
  pimiento: "Lava {0} g de pimiento, quítale las semillas y córtalo en tiras de 1 cm.",
  calabacín: "Lava {0} g de calabacín y córtalo en medias lunas de 1 cm (con piel).",
  berenjena: "Lava {0} g de berenjena y córtala en dados de 2 cm.",
  champiñón: "Limpia {0} g de champiñones con papel húmedo (sin mojarlos) y lamínalos.",
  calabaza: "Pela {0} g de calabaza, quita las pepitas y córtala en dados de 2 cm.",
  tomate: "Lava {0} g de tomate y córtalo en gajos o rodajas.",
  pepino: "Lava {0} g de pepino y córtalo en rodajas finas.",
  zanahoria: "Pela {0} g de zanahoria y córtala en rodajas finas o rállala.",
  aguacate: "Abre {0} g de aguacate, quita el hueso y corta la pulpa en láminas.",
  brócoli: "Separa {0} g de brócoli en ramilletes del tamaño de un bocado.",
  coliflor: "Separa {0} g de coliflor en ramilletes pequeños.",
  remolacha: "Corta {0} g de remolacha cocida en dados.",
  ensalada: "Lava {0} g de hojas de ensalada y sécalas bien (centrifugadora o papel).",
  plátano: "Pela {0} g de plátano y córtalo en rodajas.",
  manzana: "Lava {0} g de manzana y córtala en dados (con piel, tiene más fibra).",
  fresas: "Lava {0} g de fresas, quita el tallo y córtalas por la mitad.",
  fruta: "Lava y trocea {0} g de fruta.",
};
const CORTA_TIP = {
  patata: "Si las cortas y no las cueces al momento, déjalas en agua fría para que no se oscurezcan.",
  cebolla: "Un cuchillo bien afilado y la cebolla fría de la nevera hacen que piquen menos los ojos.",
  aguacate: "Unas gotas de limón evitan que se oscurezca.",
  ensalada: "Si las hojas están mojadas, el aliño resbala y queda soso.",
};

function pasos(m, I) {
  const n = m.n.toLowerCase(), has = (a) => I.find((x) => x[0] === a), S = [];
  const P = (o) => S.push(o);
  const batido = /batido|smoothie/.test(n);
  if (batido) {
    const liq = I.filter(([a]) => ICOL[a]?.[1] === "liquido"), solido = I.filter(([a]) => ICOL[a]?.[1] !== "liquido");
    const trocear = solido.filter(([a]) => !["grano", "polvo"].includes(ICOL[a]?.[1])), polvos = solido.filter((x) => !trocear.includes(x));
    if (trocear.length) P({ a: "cortar", tit: "Trocear", t: L("Trocea en trozos pequeños: {0}. Si usas fruta congelada, el batido quedará más frío y espeso.", lista(trocear)), ing: trocear.map((x) => x[0]) });
    P({ a: "verter", tit: "A la batidora", t: liq.length ? L("Pon primero los líquidos en el vaso de la batidora ({0}) y después lo demás: {1}.", lista(liq), lista(solido)) : L("Pon en el vaso de la batidora: {0}.", lista(I)), ing: I.map((x) => x[0]), tips: ["Lo líquido abajo y lo duro arriba: la batidora no se atasca."].concat(polvos.some(([a]) => a === "proteína en polvo") ? ["Echa la proteína en polvo después del líquido para que no se pegue al fondo."] : []) });
    P({ a: "batir", tit: "Batir", t: L("Bate 30 segundos a velocidad baja y luego 30-45 segundos a máxima potencia hasta que no quede ningún grumo."), seg: 60, listo: "Textura lisa y uniforme, sin trozos al inclinar el vaso.", ing: I.map((x) => x[0]) });
    P({ a: "emplatar", tit: "Servir", t: L("Sírvelo en un vaso grande y tómalo al momento (las vitaminas y la espuma se pierden si espera)."), ing: I.map((x) => x[0]) });
    return S;
  }
  const horno = /horno|gratinad|rellen|asad/.test(n), crema = /crema de|puré/.test(n);
  let aceiteUsado = false;
  // 1 · Preparar y cortar
  const cortables = I.filter(([a]) => CORTE[a] && !(crema && a === "calabaza" && false));
  const principales = cortables.slice(0, 3), resto = cortables.slice(3);
  for (const [a, g] of principales) P({ a: "cortar", v: a === "ensalada" ? "centrifugar" : undefined, tit: "Preparar", t: L(CORTE[a], g), ing: [a], pela: /^Pela/.test(CORTE[a]), tips: CORTA_TIP[a] ? [CORTA_TIP[a]] : null });
  if (resto.length) P({ a: "cortar", tit: "Preparar", t: L("Lava y corta en trozos de bocado: {0}.", lista(resto)), ing: resto.map((x) => x[0]) });

  // 2 · Hidratos que se cuecen (lo que más tarda va primero)
  if (has("patata") && !horno) {
    const g = has("patata")[1], l = litros(g, 4), p = punto("patata");
    P({ a: "hervir", f: "meter", tit: "Patatas a la olla", t: L("Pon los {0} g de patata en una olla con {1} L de agua FRÍA y {2} g de sal (≈ {3}). El agua debe cubrirlas dos dedos. Fuego alto.", g, nf(l), Math.round(l * 10), cuch(l * 10)), fuego: 3, seg: 8 * 60, ing: ["patata"], listo: "Cuando el agua hierva a borbotones, pasa al siguiente paso.", tips: ["Se empiezan en agua fría: así se cuecen igual por dentro que por fuera y no se deshacen."], alerta: "El agua ya debería estar hirviendo" });
    P({ a: "hervir", f: "cocer", tapa: 1, tit: "Cocer patatas", t: L("En cuanto hierva, baja a fuego medio y cuece {0} minutos con la olla medio tapada.", p[4]), fuego: 2, seg: p[4] * 60, ing: ["patata"], punto: "patata", listo: "Al pinchar una patata con un cuchillo entra sin resistencia.", tips: ["Mientras se cuecen puedes avanzar con los siguientes pasos.", "Si se rompen por fuera y siguen duras por dentro, el fuego está demasiado fuerte."], alerta: "¡Pincha una patata para comprobarla!" });
    P({ a: "hervir", f: "sacar", tit: "Escurrir", t: L("Saca las patatas con una espumadera o escúrrelas en un colador y deja que suelten el vapor 2 minutos."), ing: ["patata"], tips: ["Para ensalada, pásalas por agua fría: dejan de cocerse y quedan firmes."] });
  }
  if (has("boniato") || (has("patata") && horno)) {
    const tub = I.filter(([a]) => a === "patata" || a === "boniato");
    P({ a: "horno", f: "precalentar", tit: "Precalentar", t: L("Precalienta el horno a 200 °C, calor arriba y abajo."), fuego: 3, seg: 10 * 60, ing: tub.map((x) => x[0]), tips: ["Meterlo con el horno frío hace que se cuezan en vez de dorarse."] });
    P({ a: "horno", f: "meter", v: "bandeja", tit: "A la bandeja", t: L("Mezcla {0} con 1 cucharadita de aceite, sal y pimentón o romero, y repártelo en la bandeja sin amontonar.", lista(tub)), ing: tub.map((x) => x[0]), tips: ["Si se tocan unos con otros, sueltan vapor y no se doran."] });
    P({ a: "horno", f: "cocer", tit: "Hornear", t: L("Hornea 25 minutos y dales la vuelta a mitad de tiempo."), seg: 25 * 60, fuego: 3, ing: tub.map((x) => x[0]), listo: "Dorados por fuera y tiernos al pincharlos.", alerta: "Revisa el horno: deberían estar dorados" });
  }
  for (const [a, g] of I.filter(([a]) => COCIDO[a])) {
    const c = Math.round(g * COCIDO[a]);
    if (/lentejas|garbanzos|judías/.test(a)) {
      P({ a: "verter", v: "bote", tit: "Legumbre", t: L("Usa {0} de bote: escurre y lava bajo el grifo {1} g (equivalen a tus {2} g en seco). Así quitas el líquido salado del bote.", N(a), c, g), ing: [a], tips: ["Si las cueces tú desde seco: remojo 12 h y cocción 25-35 min en olla rápida."] });
      P({ a: "hervir", f: "cocer", v: "cazo", tit: "Calentar", t: L("Caliéntalas 5 minutos en un cazo con un chorrito de agua a fuego medio (o añádelas a la sartén con las verduras al final)."), seg: 300, fuego: 2, ing: [a] });
    } else if (a === "cuscús") {
      P({ a: "hervir", f: "agua", v: "hervidor", tit: "Hervir agua", t: L("Calienta {0} ml de agua con una pizca de sal hasta que hierva (en hervidor o en un cazo).", g), seg: 180, fuego: 3, ing: [a] });
      P({ a: "reposar", v: "cuscus", tit: "Hidratar", t: L("Pon {0} g de cuscús en un bol, vierte encima el agua hirviendo, tapa con un plato y espera 5 minutos. Luego separa los granos con un tenedor (quedan ≈ {1} g).", g, c), seg: 300, ing: [a], listo: "Ha absorbido toda el agua y el grano está suelto.", tips: ["Una cucharadita de aceite antes de soltarlo con el tenedor evita que se apelmace."] });
    } else if (a === "quinoa") {
      P({ a: "mezclar", v: "lavar", tit: "Lavar", t: L("Lava {0} g de quinoa en un colador fino frotándola con los dedos: así le quitas el amargor.", g), ing: [a] });
      P({ a: "hervir", f: "cocer", tapa: 1, tit: "Cocer quinoa", t: L("Ponla en un cazo con {0} ml de agua (el doble) y una pizca de sal. Cuando hierva, tapa y cuece 12 minutos a fuego bajo.", g * 2), seg: 12 * 60, fuego: 1, ing: [a], listo: "Se ve el «anillo» blanco del germen alrededor de cada grano.", alerta: "Apaga el fuego y deja reposar tapada" });
      P({ a: "reposar", v: "olla", tit: "Reposar", t: L("Apaga y deja reposar 5 minutos sin destapar. Suelta con un tenedor (≈ {0} g).", c), seg: 300, ing: [a] });
    } else if (a === "arroz") {
      const l = litros(g, 10), p = punto("arroz");
      P({ a: "mezclar", v: "lavar", tit: "Lavar", t: L("Lava {0} g de arroz bajo el grifo removiendo con la mano hasta que el agua salga casi transparente.", g), ing: [a], tips: ["Lavarlo quita el almidón suelto: queda más suelto y no se pega."] });
      P({ a: "hervir", f: "agua", tit: "Hervir agua", t: L("Pon a hervir {0} L de agua con {1} g de sal a fuego alto.", nf(l), Math.round(l * 8)), seg: 7 * 60, fuego: 3, ing: [a], alerta: "El agua ya hierve: echa el arroz" });
      P({ a: "hervir", f: "meter", tit: "Echar el arroz", t: L("Echa el arroz cuando hierva y remueve una vez para que no se pegue al fondo."), ing: [a] });
      P({ a: "hervir", f: "cocer", tit: "Cocer arroz", t: L("Cuece {0} minutos a fuego medio sin tapar.", p[4]), seg: p[4] * 60, fuego: 2, ing: [a], punto: "arroz", listo: "El grano está tierno pero entero, sin centro duro.", tips: ["Si es integral, cuécelo 30-35 minutos."], alerta: "¡Prueba un grano!" });
      P({ a: "hervir", f: "sacar", v: "escurrir", tit: "Escurrir", t: L("Escúrrelo en un colador y déjalo reposar 2 minutos (quedan ≈ {0} g cocidos).", c), ing: [a] });
    } else {
      const l = litros(g, 10), p = punto("pasta"), base = /legumbres/.test(a) ? 8 : /fideos/.test(a) ? 4 : 11, mn = base + p[4];
      P({ a: "hervir", f: "agua", tit: "Hervir agua", t: L("Pon a hervir {0} L de agua en una olla grande a fuego alto (1 litro por cada 100 g de pasta).", nf(l)), seg: 8 * 60, fuego: 3, ing: [a], tips: ["Con la tapa puesta hierve antes y gastas menos."], alerta: "El agua ya hierve: añade sal y pasta" });
      P({ a: "hervir", f: "meter", tit: "Echar la pasta", t: L("Cuando hierva a borbotones añade {0} g de sal y después {1}. Remueve durante el primer minuto para que no se pegue.", Math.round(l * 10), gtxt(a, g)), ing: [a], tips: ["No eches aceite al agua: no evita que se pegue y luego la salsa resbala."] });
      P({ a: "hervir", f: "cocer", tit: "Cocer pasta", t: L("Cuece {0} minutos a fuego medio-alto, removiendo de vez en cuando (mira también el tiempo del paquete).", mn), seg: mn * 60, fuego: 2, ing: [a], punto: "pasta", listo: "Muerde una: tierna por fuera con un punto firme en el centro.", alerta: "¡Prueba la pasta!" });
      P({ a: "hervir", f: "sacar", v: "escurrir", tit: "Escurrir", t: L("Escúrrela y guarda medio vaso del agua de cocción para ligar la salsa (quedan ≈ {0} g cocidos).", c), ing: [a] });
    }
  }
  if (has("avena") && !/tortita|tortilla/.test(n)) {
    const liq = has("leche") || has("bebida de avena");
    P({ a: "hervir", f: "cocer", v: "cazo", tit: "Gachas", t: liq ? L("Pon en un cazo {0} y {1}. Fuego medio y remueve sin parar 4-5 minutos.", gtxt("avena", has("avena")[1]), gtxt(liq[0], liq[1])) : L("Pon en un cazo {0} con el doble de agua. Fuego medio y remueve sin parar 4-5 minutos.", gtxt("avena", has("avena")[1])), seg: 270, fuego: 2, ing: ["avena"], listo: "La cuchara deja surco y la textura es cremosa.", tips: ["Si espesa demasiado, añade un chorrito de leche o agua."] });
  }

  // 3 · Huevos
  const hv = has("huevo"), cl = has("claras"), huevos = [hv, cl].filter(Boolean), yaHecho = new Set();
  if (huevos.length) {
    const nh = hv ? Math.max(1, Math.round(hv[1] / 60)) : 0, h = lista(huevos);
    if (/tortilla|tortitas/.test(n)) {
      P({ a: "batir", f: "bol", v: "batirh", tit: "Batir", t: has("avena") ? L("Bate {0} con una pizca de sal y {1} hasta que no queden grumos.", h, gtxt("avena", has("avena")[1])) : L("Bate {0} con una pizca de sal hasta que haga algo de espuma.", h) + (nh ? " " + L("(≈ {0} huevos)", nh) : ""), ing: huevos.map((x) => x[0]) });
      P({ a: "plancha", f: "calentar", tit: "Calentar sartén", t: L("Sartén antiadherente a fuego medio con unas gotas de aceite extendidas con papel."), seg: 60, fuego: 2, ing: ["huevo"] });
      P({ a: "plancha", f: "cocer", v: "tortilla", tit: "Cuajar", t: L("Vierte el huevo, deja que cuaje 2 minutos sin tocar, dale la vuelta ayudándote de un plato y cocina 1 minuto más."), seg: 180, fuego: 2, ing: ["huevo"], listo: "Los bordes se despegan solos y el centro ya no tiembla.", alerta: "Dale la vuelta o sácala" });
    } else if (/revuelto|revueltos/.test(n)) {
      const p = punto("revuelto");
      P({ a: "batir", f: "bol", v: "batirh", tit: "Batir", t: L("Bate {0} con una pizca de sal.", h), ing: huevos.map((x) => x[0]) });
      // las verduras del revuelto se hacen antes, en la misma sartén
      const vr = I.filter(([a]) => ["champiñón", "espinacas", "cebolla", "pimiento", "calabacín", "espárragos", "gambas"].includes(a));
      if (vr.length) { vr.forEach(([a]) => yaHecho.add(a)); P({ a: "saltear", f: "remover", tit: "Saltear", t: L("Saltea primero {0} 4 minutos a fuego medio con unas gotas de aceite, hasta que suelten el agua.", lista(vr)), seg: 240, fuego: 2, ing: vr.map((x) => x[0]), listo: "Doradas y sin líquido en la sartén." }); }
      P({ a: "saltear", f: "remover", v: "revuelto", con: [...yaHecho], tit: "Revolver", t: L("Fuego bajo y unas gotas de aceite. Echa el huevo y remueve sin parar con una espátula {0} minutos.", p[4]), seg: p[4] * 60, fuego: 1, ing: ["huevo"], punto: "revuelto", listo: "Retíralo cuando aún brille: termina de cuajar fuera del fuego.", tips: ["El fuego bajo es el secreto de un revuelto cremoso."] });
    } else if (/al plato/.test(n)) {
      // orden real: horno encendido → verdura → salsa → huevos encima → horno
      const vr = I.filter(([a]) => ["calabacín", "pimiento", "cebolla", "champiñón", "espinacas", "berenjena", "espárragos", "guisantes"].includes(a)), sz = has("salsa de tomate");
      P({ a: "horno", f: "precalentar", tit: "Precalentar", t: L("Precalienta el horno a 200 °C."), seg: 600, fuego: 3, ing: huevos.map((x) => x[0]) });
      if (vr.length) { vr.forEach(([a]) => yaHecho.add(a)); P({ a: "saltear", f: "remover", tit: "Saltear", t: L("Saltea primero {0} 4 minutos a fuego medio con unas gotas de aceite, hasta que suelten el agua.", lista(vr)), seg: 240, fuego: 2, ing: vr.map((x) => x[0]), listo: "Doradas y sin líquido en la sartén." }); }
      if (sz) { yaHecho.add("salsa de tomate"); P({ a: "saltear", f: "remover", tit: "Salsa", t: L("Añade {0} y deja que se caliente 2 minutos. Pásalo todo a una cazuela apta para horno.", gtxt("salsa de tomate", sz[1])), seg: 120, fuego: 2, ing: ["salsa de tomate", ...vr.map((x) => x[0])] }); }
      P({ a: "horno", f: "cocer", v: "cazuela", tit: "Huevos al horno", t: L("Haz huecos en la salsa con una cuchara, casca {0} dentro y hornea a 200 °C 8-10 minutos.", h), seg: 540, fuego: 3, ing: huevos.map((x) => x[0]), listo: "La clara está blanca y cuajada y la yema aún brilla.", alerta: "Saca la cazuela del horno", tips: ["Casca cada huevo primero en un vaso: si se rompe la yema o cae cáscara, lo arreglas antes de echarlo."] });
    } else if (hv) {
      const p = punto("huevo");
      P({ a: "hervir", f: "agua", tit: "Hervir agua", t: L("Pon a hervir agua suficiente para cubrir los huevos dos dedos (≈ 1 L).", nh), seg: 6 * 60, fuego: 3, ing: ["huevo"], alerta: "El agua ya hierve: mete los huevos" });
      P({ a: "hervir", f: "meter", v: "cuchara", tit: "Meter huevos", t: L("Baja a fuego medio y mete con cuidado {0} huevos con una cuchara para que no choquen con el fondo.", nh), ing: ["huevo"], tips: ["Mejor a temperatura ambiente: si salen de la nevera se agrietan más."] });
      P({ a: "hervir", f: "cocer", tit: "Cocer huevos", t: L("Cuece {0} minutos exactos desde que entran en el agua.", p[4]), seg: p[4] * 60, fuego: 2, ing: ["huevo"], punto: "huevo", listo: p[0] === "agua" ? "Clara apenas cuajada y yema líquida." : p[0] === "mollet" ? "Clara cuajada y yema cremosa, como mermelada." : "Yema firme y amarilla, sin anillo verde.", alerta: "¡Saca los huevos ya!" });
      P({ a: "hervir", f: "sacar", v: "pelar", tit: "Enfriar y pelar", t: L("Sácalos a un bol con agua y hielo 2 minutos y pélalos bajo el grifo, empezando por la parte ancha."), seg: 120, ing: ["huevo"], tips: ["El choque de frío corta la cocción y hace que la cáscara salga entera."] });
    }
  }

  // Verduras: al vapor o en crema antes de la proteína (así la carne se sirve recién hecha); salteadas después
  function verduras(vaporAhora) {
  const VAP = { brócoli: [4, 6], "judías verdes": [6, 8], espárragos: [3, 5], coliflor: [5, 8], guisantes: [3, 4] };
  const verd = I.filter(([a]) => ["brócoli", "judías verdes", "espárragos", "coliflor", "calabacín", "berenjena", "pimiento", "champiñón", "espinacas", "calabaza", "cebolla", "guisantes"].includes(a) && !yaHecho.has(a));
  const vap = crema || (verd.length && verd.every(([a]) => VAP[a]));
  if (verd.length && vap === vaporAhora) {
    if (crema) {
      P({ a: "hervir", f: "cocer", tit: "Cocer verduras", t: L("Pon {0} en una olla, cúbrelas justo con agua, añade sal y cuece 15 minutos a fuego medio.", lista(verd)), seg: 900, fuego: 2, ing: verd.map((x) => x[0]), listo: "Se aplastan fácilmente con una cuchara." });
      P({ a: "batir", f: "crema", v: "minipimer", tit: "Triturar", t: L("Quita parte del caldo (guárdalo) y tritura con la batidora; ve añadiendo caldo hasta la textura que te guste."), seg: 60, ing: verd.map((x) => x[0]), tips: ["Un chorrito de aceite de oliva en crudo al final la hace más fina."] });
    } else if (verd.every(([a]) => VAP[a])) {
      const p = punto("verdura"), mn = Math.round(Math.max(...verd.map(([a]) => VAP[a][p[0] === "cruj" ? 0 : 1])));
      P({ a: "hervir", f: "agua", v: "vaporera", tit: "Preparar vapor", t: L("Pon tres dedos de agua en una olla, coloca la vaporera encima y llévala a ebullición a fuego alto."), seg: 300, fuego: 3, ing: verd.map((x) => x[0]) });
      P({ a: "hervir", f: "vapor", tit: "Al vapor", t: L("Mete {0} en la vaporera, tapa y cuece {1} minutos.", lista(verd), mn), seg: mn * 60, fuego: 2, ing: verd.map((x) => x[0]), punto: "verdura", listo: p[0] === "cruj" ? "Verde intenso y aún crujiente al morder." : "Tierno al pincharlo, pero sin deshacerse.", alerta: "Saca la verdura", tips: ["Al vapor conserva más vitaminas que hervida."] });
    } else {
      const duras = verd.filter(([a]) => ["cebolla", "pimiento", "calabaza", "berenjena"].includes(a)), tiernas = verd.filter((x) => !duras.includes(x));
      const oil = has("aceite de oliva"); if (oil && duras.length) aceiteUsado = true;
      if (duras.length) P({ a: "saltear", f: "remover", tit: "Saltear", t: oil ? L("Calienta {0} en la sartén a fuego medio y saltea primero lo que más tarda: {1}, 5 minutos.", gtxt("aceite de oliva", oil[1]), lista(duras)) : L("Sartén a fuego medio con 1 cucharadita de aceite; saltea primero lo que más tarda: {0}, 5 minutos.", lista(duras)), seg: 300, fuego: 2, ing: duras.map((x) => x[0]), listo: "La cebolla está transparente y el pimiento blando." });
      if (tiernas.length) P({ a: "saltear", f: "remover", tit: "Saltear", t: L("Añade {0} y saltea 4 minutos más a fuego medio-alto, removiendo.", lista(tiernas)), seg: 240, fuego: 3, ing: tiernas.map((x) => x[0]), listo: "Tiernas, con color y ligeramente doradas.", tips: ["No llenes demasiado la sartén: si se amontonan, cuecen en vez de dorarse."] });
    }
  }
  }
  verduras(true);
  // 4 · Proteína principal
  const PROT = ["pollo", "pavo", "ternera", "cerdo magro", "ternera picada", "pavo picado", "salmón", "merluza", "bacalao", "lubina", "dorada", "sardinas", "caballa", "sepia", "pulpo", "gambas", "mejillones", "tofu", "tempeh"];
  for (const [a, g] of I.filter(([a]) => PROT.includes(a) && !yaHecho.has(a))) {
    const grueso = g > 200 ? 1 : 0;
    if (/picad/.test(a)) {
      P({ a: "saltear", f: "remover", tit: "Dorar la carne", t: L("Sartén a fuego medio-alto con 1 cucharadita de aceite. Echa {0} y no la toques el primer minuto; luego desmenúzala con la espátula y cocina 6-7 minutos.", gtxt(a, g)), seg: 7 * 60, fuego: 3, ing: [a], listo: "No queda ninguna zona rosada y ha soltado el agua.", tips: ["Si la mueves al principio, cuece en su jugo en lugar de dorarse."] });
    } else if (a === "pavo" && /tortita|sándwich|pan de|tostada|tomate$|wrap|ensalada/i.test(n)) {
      P({ a: "emplatar", v: "lonchas", tit: "Pavo", t: L("Coloca {0} de pavo en lonchas (no necesita cocinarse).", g + " g"), ing: [a] });
    } else if (a === "gambas") {
      P({ a: "saltear", f: "remover", tit: "Saltear gambas", t: L("Sartén muy caliente con unas gotas de aceite (y un ajo laminado si te gusta). Saltea {0} 1-2 minutos por cada lado.", gtxt(a, g)), seg: 150, fuego: 3, ing: [a], listo: "Rosadas y curvadas en forma de C. Si se cierran en O, se han pasado.", alerta: "¡Fuera del fuego!" });
    } else if (a === "mejillones") {
      P({ a: "hervir", f: "cocer", v: "mejillones", tit: "Al vapor", t: L("Lava {0} y ponlos en una olla con un dedo de agua, tapada y a fuego alto.", gtxt(a, g)), seg: 300, fuego: 3, ing: [a], listo: "Se han abierto todos; tira los que sigan cerrados." });
    } else if (a === "pulpo") {
      P({ a: "plancha", f: "cocer", tit: "Marcar pulpo", t: L("Corta {0} (ya cocido) en rodajas y márcalo 1 minuto por lado en la plancha muy caliente.", gtxt(a, g)), seg: 120, fuego: 3, ing: [a] });
    } else if (a === "tofu" || a === "tempeh") {
      P({ a: "cortar", v: "prensar", tit: "Secar y cortar", t: L("Envuelve {0} en papel de cocina y aprieta 5 minutos con algo de peso encima; córtalo en dados de 2 cm.", gtxt(a, g)), seg: 300, ing: [a], tips: ["Cuanto más seco, más crujiente queda."] });
      P({ a: "saltear", f: "remover", tit: "Dorar", t: L("Dóralo 7 minutos a fuego medio-alto con 1 cucharadita de aceite, girando los dados para que se doren por todas las caras."), seg: 420, fuego: 3, ing: [a], listo: "Costra dorada por todos los lados.", tips: ["Un chorrito de salsa de soja al final le da mucho sabor."] });
    } else if (horno && /salmón|merluza|bacalao|lubina|dorada/.test(a)) {
      const mn = /lubina|dorada/.test(a) ? 18 : a === "salmón" ? (punto("salmon")[0] === "jugoso" ? 10 : 13) : 12;
      P({ a: "horno", f: "precalentar", tit: "Precalentar", t: L("Precalienta el horno a 200 °C."), seg: 600, fuego: 3, ing: [a] });
      P({ a: "horno", f: "cocer", tit: "Hornear pescado", t: L("Pon {0} en la bandeja con sal, unas gotas de aceite y rodajas de limón. Hornea {1} minutos.", gtxt(a, g), mn), seg: mn * 60, fuego: 3, ing: [a], punto: a === "salmón" ? "salmon" : null, listo: "La carne se separa en láminas al presionarla con un tenedor.", alerta: "Saca el pescado del horno" });
    } else if (/salmón|merluza|bacalao|lubina|dorada|caballa|sardinas|sepia/.test(a)) {
      const sal = a === "salmón", p = sal ? punto("salmon") : null, l1 = sal ? 4 : a === "sepia" ? 2 : 3, l2 = sal ? p[4] : 2;
      P({ a: "plancha", f: "preparar", tit: "Preparar pescado", t: L("Seca bien {0} con papel de cocina y sala justo antes de cocinar.", gtxt(a, g)), ing: [a], tips: ["Si está húmedo se pega a la sartén y no se dora."] });
      P({ a: "plancha", f: "calentar", tit: "Calentar sartén", t: L("Calienta la sartén a fuego medio-alto 2 minutos con unas gotas de aceite."), seg: 120, fuego: 3, ing: [a] });
      P({ a: "plancha", f: "lado1", tit: "Primer lado", t: L("Pon el pescado con la piel hacia abajo y presiona 10 segundos con la espátula para que no se arquee. Cocina {0} minutos sin moverlo.", l1), seg: l1 * 60, fuego: 2, ing: [a], listo: "El color opaco sube por el lateral hasta más de la mitad.", alerta: "¡Dale la vuelta!" });
      P({ a: "plancha", f: "lado2", tit: "Vuelta", t: L("Dale la vuelta con cuidado y cocina {0} minutos más.", nf(l2)), seg: Math.round(l2 * 60), fuego: 2, ing: [a], punto: sal ? "salmon" : null, listo: sal ? (p[0] === "jugoso" ? "El centro aún está rosado y brillante (≈ 50 °C)." : "Opaco por completo; se separa en láminas (≈ 60 °C).") : "La carne está blanca y se separa en láminas.", alerta: "Saca el pescado" });
    } else {
      // carnes a la plancha
      const esRoja = a === "ternera", esCerdo = a === "cerdo magro";
      const p = esRoja ? punto("carne") : esCerdo ? punto("cerdo") : null;
      const lado = esRoja || esCerdo ? p[4] + grueso : 5 + grueso, lado2 = esRoja || esCerdo ? p[4] + grueso : 4 + grueso;
      P({ a: "plancha", f: "preparar", tit: "Preparar la carne", t: esRoja ? L("Saca {0} de la nevera 15 minutos antes. Sécala con papel y sala justo antes de cocinar.", gtxt(a, g)) : L("Si {0} es grueso, ábrelo en libro o aplánalo para que quede de 1,5 cm igual por todo. Sal y pimienta.", gtxt(a, g)), ing: [a], tips: [esRoja ? "Carne a temperatura ambiente = se hace igual por dentro y por fuera." : "Mismo grosor por todo = se hace a la vez y no se seca."] });
      P({ a: "plancha", f: "calentar", tit: "Calentar sartén", t: esRoja ? L("Calienta la sartén a fuego ALTO 2 minutos con unas gotas de aceite, hasta que empiece a humear.") : L("Calienta la sartén a fuego medio-alto 2 minutos con unas gotas de aceite."), seg: 120, fuego: 3, ing: [a] });
      P({ a: "plancha", f: "lado1", tit: "Primer lado", t: L("Pon la carne y no la muevas: {0} minutos por el primer lado.", nf(lado)), seg: Math.round(lado * 60), fuego: esRoja ? 3 : 2, ing: [a], punto: esRoja ? "carne" : esCerdo ? "cerdo" : null, listo: "Se despega sola y tiene una costra dorada.", alerta: "¡Dale la vuelta!", tips: ["Si se pega, aún no está lista para girarla: espera 30 segundos."] });
      P({ a: "plancha", f: "lado2", tit: "Vuelta", t: L("Dale la vuelta con unas pinzas (sin pincharla para que no pierda jugo) y cocina {0} minutos más.", nf(lado2)), seg: Math.round(lado2 * 60), fuego: esRoja ? 3 : 2, ing: [a], punto: esRoja ? "carne" : esCerdo ? "cerdo" : null, listo: p ? L("Temperatura en el centro: {0} °C ({1}).", p[2], tr(p[1])) : "Por dentro blanco, sin zonas rosadas y con los jugos transparentes (74 °C).", alerta: "Saca la carne del fuego" });
      P({ a: "reposar", f: "carne", tit: "Reposar", t: L("Deja reposar la carne 3 minutos en el plato antes de cortarla: los jugos se reparten y no se queda seca."), seg: 180, ing: [a], punto: esRoja ? "carne" : esCerdo ? "cerdo" : null, tips: esRoja || esCerdo ? ["Córtala en contra de la fibra: queda más tierna."] : ["El pollo y el pavo siempre bien hechos; para que queden jugosos no te pases de tiempo y deja reposar."] });
    }
  }

  verduras(false);
  // 6 · Pan, wraps y fríos
  if (has("pan integral") || has("pan de centeno")) P({ a: "tostar", tit: "Tostar", t: L("Tuesta {0} 2-3 minutos.", lista(I.filter(([a]) => /^pan/.test(a)))), seg: 150, fuego: 2, ing: I.filter(([a]) => /^pan/.test(a)).map((x) => x[0]), listo: "Dorado y crujiente por fuera." });
  if (has("wrap") || has("tortilla de maíz")) P({ a: "plancha", f: "pan", v: "wrap", tit: "Calentar", t: L("Calienta {0} 30 segundos por cada lado en la sartén sin aceite: así se dobla sin romperse.", lista(I.filter(([a]) => a === "wrap" || a === "tortilla de maíz"))), seg: 60, fuego: 2, ing: I.filter(([a]) => a === "wrap" || a === "tortilla de maíz").map((x) => x[0]) });
  const frios = I.filter(([a]) => ["yogur griego", "kéfir", "queso cottage", "requesón", "queso fresco", "hummus", "leche", "bebida de avena", "salsa de tomate"].includes(a) && !yaHecho.has(a) && !((a === "leche" || a === "bebida de avena") && has("avena")));
  if (frios.length) P({ a: "verter", v: "servir", tit: "Servir", t: L("Pesa y sirve {0}.", lista(frios)), ing: frios.map((x) => x[0]), pesos: frios, tips: ["Pon el bol en la báscula y pulsa «tara» antes de echar cada cosa: así pesas solo lo que añades."] });
  const top = I.filter(([a]) => ["nueces", "almendras", "chía", "miel", "granola", "semillas de calabaza", "cacao puro", "crema de cacahuete", "mantequilla de almendra", "arándanos", "dátiles", "aceitunas", "mozzarella light", "jamón serrano", "atún", "maíz", "edamame", "proteína en polvo", "queso parmesano", "salsa de soja"].includes(a));
  if (top.length) P({ a: "mezclar", v: "toppings", tit: "Añadir", t: L("Añade y mezcla: {0}.", lista(top)), ing: top.map((x) => x[0]), tips: has("proteína en polvo") ? ["La proteína en polvo, siempre fuera del fuego: si hierve se apelmaza."] : null });
  const oil = !aceiteUsado && has("aceite de oliva");
  P({ a: "emplatar", tit: "Emplatar", t: oil ? L("Emplata y aliña con {0} (≈ {1}). ¡Listo para comer!", gtxt("aceite de oliva", oil[1]), cuch(oil[1] * 1.2).replace(L(" rasas"), "").replace(L(" rasa"), "")) : L("Emplata todo junto. ¡Listo para comer!"), ing: I.map((x) => x[0]), tips: ["Pesa la ración en el plato: así las calorías del día cuadran al gramo."] });
  return S;
}
const recipiente = (n) => (/batido|smoothie|kéfir con|pudin/i.test(n) ? "vaso" : /bowl|crema|yogur|porridge|gachas|lentejas|curry|ensalada|hummus|requesón|cottage|edamame|aceitunas/i.test(n) ? "bol" : "plato");

// ───────── Hoja de cocina: pasos, punto, temporizadores que siguen corriendo ─────────
let CK = null;
const FUEGO = ["", "Fuego bajo", "Fuego medio", "Fuego alto"];
async function cook(d, tp) {
  const x = dayPlan(d).meals.find((q) => q.tp === tp); if (!x) return;
  CK = { x, i: 0, punto: { ...(U.punto || {}) }, timers: [], scene: null, tick: null };
  ckBuild();
  $("#xm").innerHTML = `<div class="sheet cook"><div class=row><div><small>👩‍🍳 Cocínalo tú · ${Math.round(x.k)} kcal · ${f1(x.M.p)} g proteína</small><br><b style="font-size:19px">${esc(x.m.n)}</b></div><button class=lnk onclick="cm()">✕</button></div>
<div class=ck3d id=ck3d><span class=cka id=cka></span><span class=ckfu id=ckfu></span><div class=ckload id=ckload>Preparando la cocina…</div></div><div class=sdots id=sdots></div>
<div id=cktimers class=cktimers></div>
<h3 class=ckh id=ckh></h3><p class=ckt id=ckt></p><div id=ckpt></div><div id=ckm></div><div id=ckx></div>
<div class=row style="gap:8px;margin-top:8px"><button class="btn ghost" onclick="ckGo(-1)">←</button><button class="btn ghost" style="width:auto" onclick="ckVoz()" title="Leer en voz alta">🔊</button><button class=btn id=ckn onclick="ckGo(1)">Siguiente →</button></div>
<details class=ckall><summary>Ver todos los pasos</summary><ol id=ckall></ol></details>
<h2>Ingredientes</h2><div class=ckig>${x.I.map(([a, g]) => `<label><input type=checkbox><i style="background:${(ICOL[a] || ["#ccc"])[0]}"></i><b>${g} g</b> ${a}${unitTxt(a, g) ? ` <small>${unitTxt(a, g)}</small>` : ""}</label>`).join("")}</div></div>`;
  $("#xm").classList.add("open");
  CK.tick = setInterval(ckTick, 1000);
  ckGo(0);
  try {
    const { KitchenScene } = await import("./three/cocina.js");
    if (!CK || !$("#ck3d")) return;
    CK.scene = new KitchenScene($("#ck3d"));
    await CK.scene.ready;
    if (!CK) return;
    $("#ckload")?.remove();
    CK.scene.setStep(CK.steps[CK.i], CK.rec, CK.i);
  } catch (e) { console.error("3D cocina", e); $("#ckload") && ($("#ckload").textContent = "Tu navegador no puede mostrar el 3D."); }
}
function ckBuild() {
  const x = CK.x;
  CK.steps = pasos(x.m, x.I);
  CK.rec = { id: x.m.n, ing: x.I.map(([a, g]) => ({ n: a, g, col: (ICOL[a] || ["#ccc"])[0], forma: (ICOL[a] || [0, "cubo"])[1] })), recipiente: recipiente(x.m.n), punto: CK.punto };
  CK.i = Math.min(CK.i, CK.steps.length - 1);
  const ks = [...new Set(CK.steps.map((s) => s.punto).filter(Boolean))];
  CK.pks = ks;
}
// Selector de punto: solo los que aplican a este plato
// En el primer paso se eligen todos; después, solo el que afecta al paso actual
function ckPuntos() {
  const el = $("#ckpt"); if (!el) return;
  const s = CK.steps[CK.i], ks = CK.i === 0 ? CK.pks : s.punto ? [s.punto] : [];
  el.innerHTML = (CK.i === 0 && ks.length ? `<small class=mut style="display:block;margin-bottom:-4px">Elige cómo lo quieres antes de empezar:</small>` : "") + ks.map((k) => {
    const P = PUNTOS[k], sel = CK.punto[k] || P.def;
    return `<div class=ckpt><small>${P.t}</small><div class=ckops>${P.ops.map((o) => `<button class="${o[0] === sel ? "on" : ""}" onclick="ckPunto('${k}','${o[0]}')"><i style="background:${o[3]}"></i>${o[1]}${o[2] ? `<small>${o[2]} °C</small>` : ""}</button>`).join("")}</div></div>`;
  }).join("");
}
function ckPunto(k, v) {
  CK.punto[k] = v; U.punto = { ...(U.punto || {}), [k]: v }; sv();
  ckBuild(); ckGo(0, true);
}
function ckGo(dx, keep) {
  if (!CK) return;
  if (dx > 0 && CK.i === CK.steps.length - 1) { boom(); toast("¡Que aproveche! 💪"); return cm(); }
  if (!keep) CK.i = Math.max(0, Math.min(CK.steps.length - 1, CK.i + dx));
  const s = CK.steps[CK.i], tot = CK.steps.length;
  $("#cka").textContent = `${CK.i + 1}/${tot} · ${tr(s.tit || "Paso")}`;
  const fu = $("#ckfu"); fu.innerHTML = s.fuego ? `<b>${"🔥".repeat(s.fuego)}</b> ${tr(FUEGO[s.fuego])}` : ""; fu.style.display = s.fuego ? "" : "none";
  $("#ckh").textContent = tr(s.tit || "");
  $("#ckt").textContent = s.t; $("#ckt").setAttribute("data-notr", "");
  $("#sdots").innerHTML = CK.steps.map((_, i) => `<i class="${i <= CK.i ? "on" : ""}" onclick="CK.i=${i};ckGo(0,1)"></i>`).join("");
  $("#ckx").innerHTML = (s.listo ? `<div class=cklisto><b>✅ Está listo cuando…</b><span>${tr(s.listo)}</span></div>` : "") + (s.tips ? s.tips.map((t) => `<div class=cktip><b>💡</b><span>${tr(t)}</span></div>`).join("") : "");
  $("#ckn").textContent = CK.i === tot - 1 ? "¡Terminado! 🎉" : "Siguiente →";
  $("#ckall").innerHTML = CK.steps.map((p, i) => `<li class="${i === CK.i ? "on" : i < CK.i ? "ok" : ""}" onclick="CK.i=${i};ckGo(0,1)"><b>${tr(p.tit || "")}</b>${p.seg ? ` <small>· ${fmtT(p.seg)}</small>` : ""}<br><span data-notr>${esc(p.t)}</span></li>`).join("");
  CK.scene?.setStep(s, CK.rec, CK.i);
  ckPuntos();
  ckT();
}
const fmtT = (s) => Math.floor(s / 60) + ":" + String(Math.round(s) % 60).padStart(2, "0");
// Un temporizador por paso; los que están en marcha siguen corriendo aunque cambies de paso
function ckTimer(i) { return CK.timers.find((t) => t.i === i); }
function ckT() {
  const s = CK.steps[CK.i], el = $("#ckm"); if (!el) return;
  const T = ckTimer(CK.i);
  if (!s.seg) el.innerHTML = "";
  else {
    const left = T ? T.left : s.seg, run = T && T.run, pct = 100 - (left / s.seg) * 100;
    el.innerHTML = `<div class="cktm ${T && T.left <= 0 ? "fin" : ""}"><div class=ckring style="--p:${pct}%"><b>${fmtT(Math.max(0, left))}</b></div><div style="flex:1;display:grid;gap:6px"><button class="btn sm" onclick="ckPlay()">${run ? "⏸ Pausar" : T && T.left <= 0 ? "✓ Hecho" : T ? "▶ Seguir" : "▶ Iniciar temporizador"}</button>${T ? `<button class="btn sm ghost" onclick="ckReset()">↺ Reiniciar</button>` : ""}</div></div>`;
  }
  const otros = CK.timers.filter((t) => t.i !== CK.i && t.left > -600);
  $("#cktimers").innerHTML = otros.map((t) => `<button class="${t.left <= 0 ? "fin" : ""}" onclick="CK.i=${t.i};ckGo(0,1)">⏱ <b>${fmtT(Math.max(0, t.left))}</b> ${tr(CK.steps[t.i]?.tit || "")}</button>`).join("");
}
function ckPlay() {
  const s = CK.steps[CK.i]; let T = ckTimer(CK.i);
  if (T && T.left <= 0) { CK.timers = CK.timers.filter((t) => t !== T); return ckGo(1); }
  if (!T) { T = { i: CK.i, left: s.seg, run: false }; CK.timers.push(T); }
  T.run = !T.run; ckT();
}
function ckReset() { CK.timers = CK.timers.filter((t) => t.i !== CK.i); ckT(); }
function ckTick() {
  if (!CK || !$("#ckm")) { clearInterval(CK?.tick); return; }
  for (const T of CK.timers) if (T.run) {
    T.left--;
    if (T.left === 0) {
      T.run = false;
      const s = CK.steps[T.i];
      try { navigator.vibrate && navigator.vibrate([250, 120, 250, 120, 250]); } catch (e) {}
      ckPitido();
      toast("⏰ " + tr(s.alerta || "¡Tiempo!"));
    }
  }
  ckT();
}
function ckPitido() {
  try {
    const A = new (window.AudioContext || window.webkitAudioContext)();
    [0, .35, .7].forEach((d) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 880; o.connect(g); g.connect(A.destination); g.gain.setValueAtTime(.0001, A.currentTime + d); g.gain.exponentialRampToValueAtTime(.3, A.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + d + .25); o.start(A.currentTime + d); o.stop(A.currentTime + d + .3); });
  } catch (e) {}
}
function ckVoz() {
  if (!("speechSynthesis" in window) || !CK) return;
  const s = CK.steps[CK.i]; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance([s.t, s.listo && tr("Está listo cuando") + ": " + tr(s.listo)].filter(Boolean).join(". "));
  u.lang = LANGS[LANG][2]; speechSynthesis.speak(u);
}
function ckClose() { if (!CK) return; clearInterval(CK.tick); try { speechSynthesis.cancel(); } catch (e) {} CK.scene?.dispose(); CK = null; }
