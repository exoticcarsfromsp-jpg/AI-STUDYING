// FORJA · Coach sin IA: base de conocimiento local con cientos de preguntas preparadas.
// Busca la más parecida (tolera faltas de ortografía y otras formas de decirlo) y, si no la encuentra,
// sugiere preguntas cercanas. Algunas respuestas usan los datos del usuario ({kcal}, {prot}, {agua}...).
// Formato: [categoría, "pregunta principal|otras formas|palabras clave", respuesta]
const KB = [
  // ───── Saludo y coach ─────
  ["hola", "Hola|buenas|hey|buenos dias|buenas tardes|hello|hi|que tal", "¡Hola{nombre2}! 💪 Soy el coach de FORJA. Pregúntame sobre entrenamiento, dieta, suplementos, cocina o cómo usar la app."],
  ["hola", "Gracias|muchas gracias|genial gracias|perfecto|vale gracias|thanks|thank you", "¡A ti! Si te surge otra duda, aquí estoy. A por ello 🔥"],
  ["hola", "Adiós|hasta luego|chao|nos vemos|bye", "¡Hasta luego! Recuerda: la constancia gana a la perfección. 💪"],
  ["hola", "¿Quién eres?|que eres|eres una ia|eres un robot|como funcionas|eres chatgpt", "Soy el coach de FORJA: no soy una inteligencia artificial, sino una base de respuestas preparadas por entrenadores y nutricionistas. Busco la pregunta que más se parece a la tuya. Si no sé algo, te lo digo."],
  ["hola", "¿Qué puedo preguntarte?|que sabes|ayuda|help|en que me ayudas|temas", "Puedo ayudarte con: 🏋️ entrenamiento (series, técnica, progresión), 🥗 dieta (calorías, proteína, comidas), 💊 suplementos, 👩‍🍳 cocina (tiempos y puntos) y 📱 cómo usar la app. Prueba con «¿Cuánta proteína necesito?»."],
  // ───── Datos personales ─────
  ["nut", "¿Cuántas calorías debo comer?|cuantas kcal necesito|calorias diarias|mis calorias|cuanto debo comer al dia|calorias objetivo", "Tu objetivo es **{kcal} kcal al día** ({obj}). Tu metabolismo basal es de unas {bmr} kcal y el resto lo gastas moviéndote y entrenando. Tu plan de dieta ya está calculado para cuadrar esa cifra al gramo."],
  ["nut", "¿Cuánta proteína necesito?|cuanta proteina al dia|gramos de proteina|proteina diaria|cuanta prote tomar", "Para ti: **{prot} g de proteína al día** (≈ {protkg} g por kilo). Repártela en 3-5 tomas de 25-40 g. Fuentes: pollo, pavo, huevos, pescado, lácteos, legumbres, tofu."],
  ["nut", "¿Cuántos hidratos debo comer?|carbohidratos al dia|cuantos carbos|hidratos de carbono diarios", "Tu plan lleva unos **{carb} g de hidratos** al día. Prioriza arroz, avena, patata, legumbres, fruta y pan integral, sobre todo antes y después de entrenar."],
  ["nut", "¿Cuánta grasa debo comer?|grasas al dia|gramos de grasa", "Unos **{grasa} g de grasa** al día. No bajes de 0,6 g por kilo: las grasas son necesarias para las hormonas. Mejor aceite de oliva, frutos secos, aguacate y pescado azul."],
  ["nut", "¿Cuánta agua debo beber?|agua|litros de agua al dia|hidratacion|cuanta agua beber|beber agua", "Tu objetivo base es **{agua} L al día** (35 ml por kilo) y unos 0,6 L más los días que entrenas. Si la orina es clara, vas bien."],
  ["ent", "¿Qué me toca hoy?|que entreno hoy|mi rutina de hoy|entrenamiento de hoy|que hago hoy", "Hoy tienes **{hoy}**. Empieza por el calentamiento de la pestaña Rutina: está hecho a medida para esos músculos."],
  ["app", "¿Cuál es mi rango?|que rango tengo|mi nivel|mi rango", "Tu rango global ahora es **{rango}**. Sube registrando más peso o repeticiones en tus ejercicios: cada músculo tiene su propio rango en la pestaña Progreso."],
  ["sal", "¿Cuál es mi IMC?|indice de masa corporal|imc|estoy gordo|mi peso es normal", "Tu IMC es **{imc}**. Ojo: el IMC no distingue músculo de grasa; si entrenas fuerza, el perímetro de cintura y las fotos son mejores indicadores."],
  // ───── Entrenamiento: básicos ─────
  ["ent", "¿Cuántas series hago por músculo?|series por semana|volumen de entrenamiento|cuantas series por grupo muscular", "Entre **10 y 20 series efectivas por músculo a la semana**. Si empiezas, 8-12 es suficiente. Repártelas en 2 días por músculo para mejores resultados."],
  ["ent", "¿Cuántas repeticiones hago?|rango de repeticiones|cuantas reps para ganar musculo|reps para hipertrofia", "Para ganar músculo funciona casi cualquier rango entre 6 y 20 repeticiones si llegas cerca del fallo. Lo práctico: 6-10 en ejercicios básicos (sentadilla, press) y 10-15 en aislamiento."],
  ["ent", "¿Cuánto descanso entre series?|tiempo de descanso|descanso entre series|cuanto descansar", "Básicos pesados: **2-3 minutos**. Ejercicios de aislamiento: **60-90 segundos**. Descansar poco no quema más grasa y te hace levantar menos."],
  ["ent", "¿Cuántos días a la semana entreno?|frecuencia de entrenamiento|cuantas veces por semana ir al gimnasio|dias de gym", "Con **3-4 días** se progresa muy bien. 5-6 días solo si duermes y comes bien. Lo importante es poder mantenerlo durante meses."],
  ["ent", "¿Qué es el RIR?|rir|rpe|repeticiones en reserva|cerca del fallo", "RIR = repeticiones que te quedan en reserva. RIR 2 significa que podrías hacer 2 más. Entrena casi siempre a RIR 1-3: estímulo máximo con poca fatiga."],
  ["ent", "¿Debo llegar al fallo?|entrenar al fallo|fallo muscular|ir al fallo", "No hace falta en cada serie. Llega al fallo solo en la última serie de ejercicios seguros (máquinas, aislamiento). En sentadilla o peso muerto, quédate a 1-2 repeticiones."],
  ["ent", "¿Cómo progreso?|sobrecarga progresiva|como subir peso|cuando subir peso|progresion de cargas", "Usa la **doble progresión**: elige un rango (p. ej. 8-12). Cuando hagas 12 en todas las series, sube el peso un 2,5-5 % y vuelve a 8. FORJA te marca el objetivo en cada ejercicio."],
  ["ent", "Estoy estancado|no progreso|no subo peso|estancamiento|meseta", "Revisa por orden: 1) ¿duermes 7-9 h? 2) ¿comes suficiente proteína y calorías? 3) ¿llevas 6-8 semanas sin descargar? Prueba una semana de descarga, cambia el rango de reps o la variante del ejercicio."],
  ["ent", "¿Qué es una descarga?|semana de descarga|deload|descargar", "Una semana con la mitad de series y algo menos de peso, cada 6-8 semanas. Reduce la fatiga acumulada y después sueles volver más fuerte."],
  ["ent", "¿Cuánto debe durar el entrenamiento?|duracion del entreno|cuanto tiempo entrenar|entreno de una hora", "Entre 45 y 75 minutos es lo ideal. Más tiempo no es mejor: a partir de cierto punto bajas calidad. Si vas justo, haz superseries."],
  ["ent", "¿Qué son las superseries?|superserie|biserie|superset", "Dos ejercicios seguidos sin descanso, normalmente de músculos opuestos (p. ej. press + remo). Ahorras tiempo sin perder rendimiento."],
  ["ent", "¿Qué son las series descendentes?|drop set|series descendentes|dropset", "Haces una serie al fallo, bajas el peso un 20-30 % y sigues sin descanso. Úsalas solo en la última serie de un ejercicio de aislamiento."],
  ["ent", "¿Hago antes cardio o pesas?|cardio antes o despues|orden cardio pesas", "Si tu objetivo es fuerza o músculo: **pesas primero** y cardio después o en otro momento. Un calentamiento de 5 min de cardio antes sí es buena idea."],
  ["ent", "¿Cómo debo calentar?|calentamiento|como calentar|calentar antes de entrenar", "5 min de cardio suave, movilidad de las articulaciones que vas a usar y 2-3 series de aproximación del primer ejercicio. En la pestaña Rutina tienes un calentamiento guiado hecho a medida."],
  ["ent", "¿Es bueno estirar antes de entrenar?|estiramientos|estirar antes|estirar despues", "Antes: movilidad dinámica (balanceos, círculos). Los estiramientos estáticos largos, mejor después o en otro momento: antes del entreno pueden restar algo de fuerza."],
  ["ent", "Tengo agujetas|agujetas|me duele todo despues de entrenar|dolor muscular|doms", "Las agujetas son normales al empezar o cambiar ejercicios; se pasan en 2-4 días. Ayuda moverte suave, dormir bien y comer proteína. No significan que el entreno fuera mejor."],
  ["ent", "¿Puedo entrenar con agujetas?|entrenar con agujetas", "Sí, si son leves: el movimiento incluso las alivia. Si son muy fuertes, entrena otro grupo muscular ese día."],
  ["ent", "¿Cuánto tardo en ver resultados?|cuando vere resultados|cuanto tiempo para ganar musculo|resultados", "En 4-6 semanas notas más fuerza; en 8-12, cambios visibles. Con buena constancia se ganan 0,5-1 kg de músculo al mes el primer año (menos en mujeres y en personas avanzadas)."],
  ["ent", "Soy principiante, ¿por dónde empiezo?|empezar en el gimnasio|novato|primera vez en el gym|principiante", "Empieza con 3 días de cuerpo completo: sentadilla, press, remo, bisagra de cadera y core. Técnica primero, peso después. Tu plan de FORJA ya está ajustado a tu nivel."],
  ["ent", "¿Full body o rutina dividida?|full body o weider|rutina dividida|torso pierna|ppl", "Con 2-3 días: full body. Con 4: torso-pierna. Con 5-6: push-pull-legs. Lo que importa es entrenar cada músculo unas 2 veces por semana."],
  ["ent", "¿Puedo entrenar todos los días?|entrenar diario|entrenar 7 dias", "Puedes moverte todos los días, pero cada músculo necesita 48-72 h para recuperarse de un entreno duro. Deja al menos 1-2 días de descanso a la semana."],
  ["ent", "¿Cómo gano fuerza?|ganar fuerza|ser mas fuerte|fuerza maxima", "Entrena los básicos con 3-6 repeticiones, descansos de 3 min y progresión semanal pequeña. Mantén algo de trabajo de 8-12 para el músculo."],
  ["ent", "¿Cómo hago una buena sentadilla?|tecnica sentadilla|sentadilla correcta|como hacer sentadilla|squat", "Pies a la anchura de los hombros, puntas algo abiertas. Coge aire, aprieta el abdomen y baja como si te sentaras entre los talones, rodillas en la línea de los pies. Baja hasta donde mantengas la espalda neutra y sube empujando el suelo."],
  ["ent", "¿Cómo hago el press de banca?|tecnica press banca|banca correcta|bench press", "Escápulas juntas y hacia abajo, ligero arco, pies firmes. Baja la barra controlada hasta la parte baja del pecho con los codos a unos 45° y empuja hacia arriba y algo hacia atrás."],
  ["ent", "¿Cómo hago el peso muerto?|tecnica peso muerto|deadlift|peso muerto correcto", "Barra sobre el medio del pie, agárrala, saca pecho y tensa la espalda. Empuja el suelo con las piernas y extiende la cadera a la vez, con la barra rozando las piernas. Nunca redondees la zona lumbar."],
  ["ent", "¿Cómo hago dominadas si no puedo ninguna?|no puedo hacer dominadas|primera dominada|progresion dominadas", "1) Colgarte 20-30 s. 2) Retracciones escapulares colgado. 3) Negativas: sube con un salto y baja en 5 s. 4) Dominadas con goma. En 4-8 semanas suele salir la primera."],
  ["ent", "¿Cómo hago más flexiones?|no puedo hacer flexiones|progresion flexiones|mejorar flexiones", "Empieza con flexiones inclinadas (manos en un banco) y baja la altura cada semana. Haz series cerca del fallo 3 veces por semana y añade negativas lentas."],
  ["ent", "¿Cómo hago el press militar?|press militar tecnica|press de hombro|overhead press", "De pie, glúteos y abdomen apretados. Barra desde la clavícula hacia arriba, aparta la cabeza un poco y métela debajo al final. No arquees la zona lumbar."],
  ["ent", "¿Cómo hago el remo con barra?|remo con barra tecnica|remo inclinado", "Inclínate unos 45° con la espalda recta y las rodillas algo flexionadas. Tira de la barra hacia el ombligo llevando los codos atrás y aprieta la espalda arriba un segundo."],
  ["ent", "¿Cómo hago el hip thrust?|hip thrust tecnica|empuje de cadera", "Espalda alta apoyada en un banco, barra sobre la cadera con almohadilla. Empuja con los talones hasta que el tronco quede paralelo al suelo y aprieta glúteos arriba, con la barbilla recogida."],
  ["ent", "¿Cómo marco abdominales?|six pack|abdominales marcados|marcar abdomen|tableta", "Los abdominales se marcan sobre todo bajando grasa corporal (hombres ≈ 10-12 %, mujeres ≈ 18-20 %). Entrénalos 2-3 veces por semana con cargas progresivas, pero la dieta es la que los saca a la luz."],
  ["ent", "¿Puedo quemar grasa solo de la barriga?|perder grasa localizada|quemar grasa abdominal|grasa de la tripa", "No: la grasa se pierde en todo el cuerpo a la vez y la genética decide de dónde sale antes. El déficit calórico + fuerza + pasos diarios es lo que funciona."],
  ["ent", "¿Cuántos pasos debo caminar?|pasos diarios|caminar 10000 pasos|caminar para adelgazar", "Entre 7.000 y 10.000 pasos al día es un gran objetivo. Caminar quema muchas calorías a lo largo de la semana sin afectar a la recuperación."],
  ["ent", "¿Es bueno el HIIT?|hiit|intervalos de alta intensidad|tabata", "Sí: mejora la forma física en poco tiempo. Pero cansa mucho; 1-2 sesiones semanales bastan si además haces pesas. Para perder grasa, caminar funciona igual de bien y fatiga menos."],
  ["ent", "¿Cuánto cardio hago para perder grasa?|cardio para adelgazar|cuanto cardio|cardio quemar grasa", "2-3 sesiones de 20-40 min a ritmo moderado + pasos diarios. El cardio ayuda, pero la dieta es lo que más pesa en la pérdida de grasa."],
  ["ent", "¿Las mujeres deben entrenar con pesas?|mujeres pesas|me pondre muy grande|chicas gimnasio", "¡Sí! Las pesas no te harán «enorme»: construyen un cuerpo más firme, fuerte y con mejor metabolismo y huesos. Ganar mucho músculo cuesta años."],
  ["ent", "¿Puedo entrenar si soy mayor?|entrenar con 50 años|entrenar con 60|personas mayores pesas", "Sí, y es de lo mejor que puedes hacer: la fuerza protege huesos, articulaciones y autonomía. Empieza suave, prioriza técnica y progresa poco a poco."],
  ["ent", "¿Pueden entrenar los adolescentes?|entrenar con 15 años|pesas en adolescentes|crecer pesas", "Sí, con buena técnica y supervisión. Las pesas no frenan el crecimiento. Evita los máximos a 1 repetición y céntrate en aprender los movimientos."],
  ["ent", "¿Máquinas o peso libre?|maquinas o mancuernas|peso libre", "Los dos sirven para ganar músculo. El peso libre trabaja más estabilidad; las máquinas permiten llegar al fallo con seguridad. Lo ideal es combinarlos."],
  ["ent", "¿Puedo ganar músculo en casa?|entrenar en casa|sin gimnasio|rutina en casa", "Sí: con flexiones, sentadillas búlgaras, dominadas, mochila con peso y gomas puedes progresar mucho. La clave es ir haciendo variantes más difíciles."],
  ["ent", "¿Qué es la calistenia?|calistenia|street workout|barras parque", "Entrenar con tu peso corporal: dominadas, fondos, flexiones, sentadillas y progresiones como el muscle-up. FORJA tiene un plan de parque de calistenia."],
  ["ent", "¿Cómo respiro al levantar?|respiracion al levantar peso|cuando coger aire", "Coge aire antes de bajar y aprieta el abdomen (bloqueo). Suelta el aire al final de la subida. En series largas, respira en cada repetición."],
  ["ent", "¿Qué es el tempo?|tempo de repeticion|bajar lento|fase excentrica", "Es la velocidad de cada fase. Baja controlado (2-3 s), sin pausa o con una corta, y sube con intención. El visor 3D te enseña el tempo de cada ejercicio."],
  ["ent", "¿Cuánto peso debo usar?|que peso coger|peso adecuado|cuanto peso levanto|cuanto peso pongo|cuantos kilos pongo|con cuanto peso empiezo", "El que te permita completar las repeticiones objetivo dejando 1-3 en reserva con buena técnica. Si te sobran más de 3, sube; si no llegas, baja."],
  ["ent", "¿Qué hago si me salto un día?|me he saltado el entreno|falte al gym", "Nada grave: retoma la rutina en el siguiente día que te toque. No intentes recuperar haciendo doble sesión."],
  ["ent", "¿Puedo entrenar si estoy enfermo?|entrenar resfriado|entrenar con fiebre", "Con un resfriado leve (síntomas de cuello para arriba) puedes hacer algo suave. Con fiebre o síntomas en el pecho, descansa del todo."],
  ["ent", "¿Cuántos ejercicios por sesión?|cuantos ejercicios hacer", "Entre 4 y 7 ejercicios suele ser suficiente: 2-3 básicos y 2-4 accesorios."],
  ["ent", "¿Cómo entreno glúteos?|crecer gluteo|ejercicios gluteos|aumentar gluteos", "Hip thrust, peso muerto rumano, sentadilla búlgara, zancadas y abducciones. 12-20 series semanales y progresión de cargas. Tienes el plan «Enfoque glúteo y pierna»."],
  ["ent", "¿Cómo crezco los brazos?|brazos grandes|biceps grandes|crecer biceps|crecer triceps", "Tríceps = 2/3 del brazo: press francés, fondos, extensiones en polea. Bíceps: curl con barra, inclinado y martillo. 10-16 series semanales de cada uno."],
  ["ent", "¿Cómo ensancho la espalda?|espalda ancha|dorsal ancho|forma de v", "Dominadas y jalones (agarre medio), remos con codos abiertos y pull-over. Unos hombros laterales fuertes (elevaciones laterales) aumentan el efecto de V."],
  ["ent", "¿Cómo crezco el pecho?|pecho grande|pectoral|ganar pecho", "Press inclinado y plano con barra o mancuernas, fondos y aperturas. 10-20 series semanales y controla la bajada."],
  ["ent", "¿Cómo crezco las piernas?|piernas grandes|cuadriceps|crecer piernas", "Sentadilla, prensa, zancadas, peso muerto rumano y curl femoral. Las piernas responden muy bien a 10-20 repeticiones."],
  ["ent", "¿Cómo crezco los gemelos?|gemelos|pantorrillas", "Elevaciones de talón de pie y sentado con recorrido completo: pausa de 2 s abajo estirando. 10-15 series semanales; son tozudos, ten paciencia."],
  ["ent", "¿Cómo mejoro la movilidad?|movilidad|flexibilidad|soy muy rigido", "10 minutos al día de movilidad (cadera, tobillos, columna torácica) y entrenar con recorrido completo mejoran mucho la flexibilidad en pocas semanas."],
  ["ent", "¿Uso cinturón de levantamiento?|cinturon lumbar|faja gimnasio", "Solo en series muy pesadas de sentadilla y peso muerto, cuando ya dominas la técnica y el bloqueo abdominal. No es necesario al empezar."],
  ["ent", "¿Uso guantes o magnesio?|guantes gimnasio|magnesio|callos manos", "El magnesio mejora el agarre más que los guantes. Los callos son normales; límalos para que no se abran."],
  ["ent", "¿Correr hace perder músculo?|correr pierdo musculo|running y pesas", "No, si comes suficiente proteína y calorías y sigues entrenando fuerza. Grandes volúmenes de carrera sí pueden frenar algo las ganancias de pierna."],
  ["ent", "¿Cómo combino correr y pesas?|correr y gimnasio|entreno hibrido", "Separa las sesiones al menos 6 h, o haz la carrera después de pesas. Pierna pesada y series de carrera intensas, mejor en días distintos."],
  ["ent", "¿Qué es el NEAT?|neat|gasto calorico diario|actividad diaria", "Es lo que gastas moviéndote fuera del entreno: caminar, subir escaleras, estar de pie. Puede variar 300-800 kcal al día entre personas, por eso los pasos importan tanto."],
  // ───── Lesiones y molestias (orientación general) ─────
  ["sal", "Me duele la rodilla|dolor de rodilla|rodilla al hacer sentadilla|molestia rodilla", "Prueba a reducir peso y recorrido unos días, cuida que la rodilla siga la línea del pie y fortalece glúteo medio y cuádriceps. Si hay hinchazón, chasquidos con dolor o no mejora en 1-2 semanas, consulta con un fisioterapeuta o un médico."],
  ["sal", "Me duele la espalda|dolor lumbar|espalda baja|lumbares al entrenar|dolor de espalda", "Baja la carga, evita los ejercicios que duelen y mantén la actividad suave (caminar ayuda). Revisa la técnica: espalda neutra y abdomen apretado. Si el dolor baja por la pierna, hay hormigueo o no mejora, ve al médico."],
  ["sal", "Me duele el hombro|dolor de hombro|dolor hombro press banca|hombro en press|molestia hombro", "Reduce el press por encima de la cabeza y el press de banca pesado unos días, baja los codos a unos 45° y añade trabajo de rotadores (face pull, rotación externa). Si duele en reposo o por la noche, consulta a un profesional."],
  ["sal", "Me duele la muñeca|dolor muñeca|muñeca en flexiones", "Haz flexiones sobre los puños o con mancuernas, calienta las muñecas con círculos y usa muñequeras en press pesados. Si persiste, consulta a un fisioterapeuta."],
  ["sal", "Me duele el codo|dolor de codo|epicondilitis|codo de tenista", "Suele ser sobrecarga: baja los curls y los agarres pesados, usa agarres neutros y haz excéntricos ligeros de muñeca. Si dura más de 2 semanas, consulta."],
  ["sal", "¿Puedo entrenar lesionado?|entrenar con lesion|tengo una lesion", "Puedes entrenar las zonas que no duelen. Para la zona lesionada, sigue las pautas de un fisioterapeuta o un médico. Apunta la molestia en tu perfil para tenerla presente."],
  ["sal", "Me mareo al entrenar|mareo entrenando|me bajo la tension", "Para, siéntate y bebe agua con algo de azúcar. Suele ser por no haber comido, deshidratación o bloquear la respiración. Si se repite, consulta a un médico."],
  ["sal", "¿Cuánto debo dormir?|horas de sueño|dormir para ganar musculo|descanso nocturno", "7-9 horas. Dormir poco reduce la fuerza, aumenta el hambre y frena la pérdida de grasa. Es tan importante como el entreno."],
  ["sal", "¿Cómo duermo mejor?|insomnio|no puedo dormir|dormir mejor", "Horario fijo, habitación oscura y fresca, nada de pantallas 30-60 min antes, cafeína solo por la mañana y cenas no muy copiosas."],
  ["sal", "¿Puedo entrenar con diabetes o hipertensión?|diabetes|hipertension|tension alta|enfermedad", "El ejercicio suele ser muy beneficioso, pero con una enfermedad crónica pide primero el visto bueno de tu médico y sigue sus pautas. Yo no puedo darte consejo médico."],
  ["sal", "¿Puedo entrenar embarazada?|embarazo|embarazada|entrenar embarazada", "En general sí y es recomendable, adaptando la intensidad, pero consúltalo siempre con tu ginecóloga o matrona. Yo no puedo darte consejo médico."],
  // ───── Nutrición ─────
  ["nut", "¿Cómo pierdo grasa?|adelgazar|perder peso|bajar de peso|quemar grasa|definir", "1) Déficit de 300-500 kcal al día. 2) Proteína alta ({prot} g). 3) Pesas 3-4 días para no perder músculo. 4) 7.000-10.000 pasos. 5) Dormir 7-9 h. Baja 0,5-1 % de tu peso por semana."],
  ["nut", "¿Cómo gano músculo?|ganar masa muscular|hacer volumen|ganar peso|engordar sano", "Superávit pequeño (+200-300 kcal), proteína alta, entrenamiento con progresión y buen descanso. Sube 0,25-0,5 % de tu peso por semana para no acumular demasiada grasa."],
  ["nut", "¿Puedo ganar músculo y perder grasa a la vez?|recomposicion corporal|recomposicion", "Sí, sobre todo si eres principiante, vuelves tras un parón o tienes bastante grasa. Come cerca de tus calorías de mantenimiento con proteína alta y entrena duro."],
  ["nut", "¿Qué es un déficit calórico?|deficit calorico|que es el deficit", "Comer menos calorías de las que gastas. Tu cuerpo usa sus reservas (grasa) para compensar. Es la única forma de perder grasa, haga la dieta que hagas."],
  ["nut", "¿Cuántas comidas hago al día?|numero de comidas|comer 5 veces al dia|cuantas veces comer", "Da igual para perder o ganar peso: lo importante es el total del día. Para el músculo, 3-5 comidas con proteína son lo ideal. Elige lo que mejor encaje en tu horario."],
  ["nut", "¿Es malo cenar hidratos?|hidratos por la noche|carbohidratos de noche|cenar arroz", "No. Los hidratos por la noche no engordan más; incluso pueden ayudarte a dormir. Lo que cuenta es el total del día."],
  ["nut", "¿Funciona el ayuno intermitente?|ayuno intermitente|16 8|ayunar", "Funciona igual que cualquier dieta con el mismo déficit: no tiene efecto mágico. Si te ayuda a comer menos y te sientes bien, es una herramienta válida."],
  ["nut", "¿Qué como antes de entrenar?|pre entreno comida|comer antes del gym|que comer antes de entrenar", "1-3 h antes: hidratos + algo de proteína (p. ej. tostadas con pavo, avena con yogur, arroz con pollo). Si entrenas nada más levantarte, un plátano o un café pueden bastar."],
  ["nut", "¿Qué como después de entrenar?|post entreno|comer despues del gym|que comer despues de entrenar", "Una comida normal con 25-40 g de proteína e hidratos en las 2-3 horas siguientes. No hace falta correr a tomar el batido nada más terminar."],
  ["nut", "¿Engorda la fruta?|fruta engorda|azucar de la fruta|fruta por la noche", "No. La fruta tiene fibra, agua y vitaminas y sacia mucho. 2-4 piezas al día son perfectas incluso para perder grasa."],
  ["nut", "¿Es malo el azúcar?|azucar|dulces|comer chuches", "En pequeñas cantidades no pasa nada. El problema es el exceso: muchas calorías que no sacian. Intenta que no pase del 10 % de tus calorías."],
  ["nut", "¿Puedo beber alcohol?|alcohol|cerveza|vino|salir de fiesta", "El alcohol tiene 7 kcal/g, empeora el sueño y la recuperación muscular. Si bebes, que sea poco y no a diario; tenlo en cuenta en tus calorías."],
  ["nut", "¿Puedo tener un día libre?|cheat meal|comida trampa|dia libre|refeed", "Una comida libre a la semana encaja bien si el resto lo cumples. Un día entero de atracón puede deshacer el déficit de toda la semana."],
  ["nut", "¿Los huevos suben el colesterol?|colesterol huevos|cuantos huevos al dia", "En la mayoría de personas no de forma relevante. 1-3 huevos al día encajan en una dieta sana. Si tienes el colesterol alto, consulta con tu médico."],
  ["nut", "¿Cómo tomo proteína siendo vegetariano?|proteina vegetariana|vegano proteina|soy vegano", "Legumbres, tofu, tempeh, seitán, soja texturizada, huevos y lácteos (si los tomas) y proteína vegetal en polvo. Combina varias fuentes a lo largo del día. FORJA tiene plan vegetariano y vegano."],
  ["nut", "¿Es bueno el pan?|pan engorda|comer pan", "El pan integral o de centeno es una buena fuente de hidratos y fibra. Engorda lo mismo que otros alimentos con las mismas calorías."],
  ["nut", "¿Cuánta fibra necesito?|fibra al dia|fibra", "Unos 14 g por cada 1.000 kcal (25-35 g al día). Verduras, fruta, legumbres, avena e integrales."],
  ["nut", "¿Por qué fluctúa mi peso?|el peso sube y baja|peso varia cada dia|retencion de liquidos", "El peso varía 1-2 kg de un día a otro por agua, sal, hidratos y digestión. Pésate en ayunas y mira la media semanal, no el dato de un día."],
  ["nut", "¿Cada cuánto me peso?|pesarme|cuando pesarme", "Lo ideal: 3-7 veces por semana, en ayunas y tras ir al baño, y comparar medias semanales. Regístralo en la pestaña Progreso."],
  ["nut", "¿Es mala la sal?|sal|sodio", "Lo recomendado es menos de 5 g al día. Si sudas mucho entrenando, necesitas algo más. Con la sal, el peso puede subir temporalmente por retención de agua."],
  ["nut", "¿Puedo comer fuera de casa?|comer en restaurante|comer fuera|menu del dia", "Sí: elige plancha o horno, verduras y una ración de hidratos, salsas aparte y agua. Una comida fuera no arruina nada."],
  ["nut", "¿Qué hago si tengo hambre en déficit?|tengo hambre|ansiedad por comer|hambre a dieta", "Sube la proteína y las verduras, bebe agua, duerme bien y no recortes de golpe. Alimentos saciantes: patata cocida, huevos, legumbres, yogur, fruta."],
  ["nut", "¿Es bueno el café?|cafe|cafeina|cuantos cafes", "Sí, con moderación (hasta 3-4 cafés al día en adultos sanos). Mejora el rendimiento si lo tomas 30-60 min antes de entrenar. Evítalo por la tarde para dormir bien."],
  ["nut", "¿Son buenos los refrescos zero?|coca cola zero|edulcorantes|refrescos light", "Con moderación son una buena alternativa al azúcar: no tienen calorías. El agua sigue siendo la mejor bebida."],
  ["nut", "¿Qué es el meal prep?|meal prep|preparar tuppers|cocinar para la semana", "Cocinar en 1-2 sesiones las bases de la semana (arroz, pollo, legumbres, verduras al horno) y guardarlas en táperes. Ahorra tiempo y te ayuda a cumplir."],
  ["nut", "¿Cuánto duran los táperes en la nevera?|tupper nevera|cuanto dura la comida cocinada|conservar comida", "La comida cocinada aguanta 3-4 días en la nevera (pescado y arroz, mejor 1-2). Para más tiempo, congélala. Enfríala rápido antes de guardarla."],
  ["nut", "¿Cómo cambio una comida que no me gusta?|no me gusta una comida|cambiar comida|cambiar plato", "En la pestaña Dieta pulsa «Cambiar» en esa comida: FORJA te propone otra con los mismos macros. También puedes añadir alimentos que no te gustan en tu perfil."],
  ["nut", "¿Qué es la dieta keto?|keto|cetogenica|low carb", "Una dieta muy baja en hidratos. Puede funcionar para perder grasa si te ayuda a comer menos, pero no es superior y puede restar rendimiento en el gimnasio."],
  ["nut", "¿Qué macros debo seguir?|macros|macronutrientes|reparto de macros", "Tus macros: {prot} g de proteína, {carb} g de hidratos y {grasa} g de grasa, para {kcal} kcal. La proteína es lo más importante; el resto, según te sientas mejor."],
  ["nut", "¿El arroz integral es mejor que el blanco?|arroz blanco o integral", "El integral tiene más fibra y sacia más; el blanco se digiere mejor antes de entrenar. Los dos tienen calorías parecidas."],
  ["nut", "¿Qué desayuno es bueno?|desayuno|que desayunar|desayuno saludable", "Proteína + hidratos + algo de fruta: avena con yogur y fruta, tostadas con huevos o pavo, o un batido de leche, plátano y avena."],
  ["nut", "¿Qué ceno para perder grasa?|cena ligera|que cenar", "Proteína magra + verdura abundante + una ración moderada de hidratos: merluza con patata y ensalada, tortilla con verduras, pollo con arroz y brócoli."],
  ["nut", "¿Picoteo entre horas?|snacks saludables|picar entre horas|merienda", "Yogur griego, fruta, un puñado de frutos secos, queso fresco, tortitas de arroz con pavo o un batido de proteína."],
  ["nut", "¿Cómo calculo las calorías de lo que como?|contar calorias|pesar comida", "Pesa los alimentos en crudo y usa las raciones de FORJA: ya están calculadas al gramo con tablas oficiales. Al principio pesa todo; luego lo harás a ojo."],
  ["nut", "¿Se pesa la comida cruda o cocida?|peso en crudo o cocido|pesar arroz crudo", "En crudo, siempre que puedas: es más exacto. Como referencia, el arroz y la pasta multiplican su peso por 2,2-2,5 al cocerse; la carne pierde un 25 %."],
  // ───── Suplementos ─────
  ["sup", "¿Sirve la creatina?|creatina|que es la creatina|creatina funciona", "Sí, es el suplemento con más evidencia: más fuerza, más repeticiones y algo más de músculo. Monohidrato, **3-5 g al día**, todos los días, a cualquier hora."],
  ["sup", "¿Hago fase de carga de creatina?|carga de creatina|20 gramos creatina", "No hace falta. Con 3-5 g diarios se saturan los músculos en 3-4 semanas. La carga (20 g/día, 5-7 días) solo lo acelera."],
  ["sup", "¿La creatina retiene líquidos o hace caer el pelo?|creatina pelo|creatina retencion|creatina riñon", "Mete agua dentro del músculo (puedes subir 1 kg), no debajo de la piel. No hay pruebas de que dañe el riñón en personas sanas, y la relación con la caída del pelo no está demostrada."],
  ["sup", "¿Necesito proteína en polvo?|proteina en polvo|whey|batido de proteina|necesito batidos", "No es obligatoria: es comida en polvo. Es útil si te cuesta llegar a tus {prot} g diarios. Whey si toleras la lactosa; aislado o vegetal si no."],
  ["sup", "¿Cuándo tomo el batido de proteína?|cuando tomar proteina|batido antes o despues", "Cuando te venga bien para llegar a tu proteína diaria: desayuno, merienda o después de entrenar. El momento importa poco."],
  ["sup", "¿Sirven los BCAA?|bcaa|aminoacidos ramificados|aminoacidos", "Si ya tomas suficiente proteína, no aportan nada. Es mejor gastar el dinero en comida o en creatina."],
  ["sup", "¿Sirve la cafeína para entrenar?|cafeina entrenar|pre entreno|preworkout", "Sí: 3 mg por kilo 30-60 min antes mejora fuerza y resistencia. Un café o dos sirven igual que muchos «pre-entrenos». No la tomes por la tarde."],
  ["sup", "¿Funcionan los quemagrasas?|quemagrasas|fat burner|pastillas para adelgazar", "No de forma relevante: la mayoría son cafeína cara. El déficit calórico es lo que quema grasa."],
  ["sup", "¿Debo tomar vitamina D?|vitamina d|vitamina d3", "Si tomas poco el sol o vives en el norte, es frecuente tenerla baja. Lo ideal es hacerte una analítica y seguir lo que te diga el médico."],
  ["sup", "¿Es bueno el omega 3?|omega 3|aceite de pescado", "Si comes pescado azul 2 veces por semana no hace falta. Si no, un suplemento puede ser útil para la salud cardiovascular."],
  ["sup", "¿Sirve el magnesio?|magnesio suplemento|calambres", "Solo si te falta (dietas pobres en verduras, frutos secos y legumbres). Puede ayudar con los calambres y el descanso en algunas personas."],
  ["sup", "¿Sirve el colágeno?|colageno|articulaciones suplemento", "La evidencia es modesta: puede ayudar algo a tendones y articulaciones tomado con vitamina C antes de entrenar. No sustituye a la proteína."],
  ["sup", "¿Qué es la beta-alanina?|beta alanina|hormigueo pre entreno", "Mejora el rendimiento en esfuerzos de 1-4 minutos. Provoca hormigueo (inofensivo). Dosis: 3-6 g al día."],
  ["sup", "¿Tomo multivitamínico?|multivitaminico|vitaminas", "Con una dieta variada no suele hacer falta. Puede ser un seguro en dietas muy bajas en calorías o veganas (en ese caso la B12 sí es obligatoria)."],
  ["sup", "¿Qué suplementos me recomiendas?|que suplementos tomar|suplementacion basica", "Por orden: 1) creatina, 2) proteína en polvo si no llegas con comida, 3) cafeína para entrenar. Lo demás, solo en casos concretos. Mira la pestaña Tienda."],
  // ───── Cocina ─────
  ["coc", "¿Cuánto tiempo cuezo la pasta?|tiempo pasta|pasta al dente|cocer pasta", "En agua hirviendo con sal (1 L y 10 g de sal por cada 100 g): al dente 9-10 min, en su punto 11 y blanda 13. En el modo cocina puedes elegir el punto y tienes temporizador."],
  ["coc", "¿Cómo cuezo arroz?|cocer arroz|tiempo arroz|arroz suelto", "Lávalo, échalo en agua hirviendo con sal y cuece 15 min (suelto) o 18 (tierno). Escurre y deja reposar 2 min. El integral necesita 30-35 min."],
  ["coc", "¿Cuánto tiempo cuezo las patatas?|cocer patatas|tiempo patatas|patata cocida", "En dados de 2-3 cm, empezando en agua fría con sal: 12 min firmes (ensalada), 15 tiernas, 20 para puré. Están listas cuando el cuchillo entra sin resistencia."],
  ["coc", "¿Cuánto tiempo cuezo un huevo?|huevo cocido|huevo duro|tiempo huevo|huevo mollet", "Desde que entra en agua hirviendo: 3 min pasado por agua, 6 min mollet (yema cremosa) y 10 min duro. Después, 2 min en agua con hielo."],
  ["coc", "¿Cómo hago la carne al punto?|punto de la carne|filete al punto|poco hecha|temperatura carne", "Filete de 2 cm en sartén muy caliente: poco hecha 2 min por lado (52 °C), al punto 3 (57 °C), hecha 4 (63 °C) y muy hecha 5-6 (71 °C). Deja reposar 3 min antes de cortar."],
  ["coc", "¿Cómo hago el pollo jugoso?|pollo seco|pollo a la plancha jugoso|pechuga jugosa", "Aplana la pechuga a 1,5 cm, sartén a fuego medio-alto, 5 min de un lado y 4 del otro sin moverla, y reposa 2-3 min. Tiene que llegar a 74 °C en el centro: ni un minuto más."],
  ["coc", "¿Cómo hago el salmón a la plancha?|salmon plancha|cocinar salmon", "Sécalo, sartén a fuego medio-alto, empieza por la piel 4 min y dale la vuelta 2 min (jugoso) o 3-4 (hecho)."],
  ["coc", "¿Cómo cocino el brócoli?|brocoli|verduras al vapor|cocer brocoli", "Al vapor: 4 min crujiente o 6 tierno. Conserva más vitaminas que hervido. También queda muy bien al horno a 200 °C 15 min con un poco de aceite."],
  ["coc", "¿Qué hago si no tengo vaporera?|sin vaporera|cocer al vapor sin vaporera", "Usa un colador metálico encima de una olla con 3 dedos de agua y tápalo con un plato o tapa. O cuécelo en microondas tapado con 2 cucharadas de agua, 3-4 min."],
  ["coc", "¿Cómo hago una tortilla francesa?|tortilla francesa|tortilla de claras", "Bate los huevos con sal, sartén antiadherente a fuego medio con unas gotas de aceite, cuaja 1-2 min, dobla y sirve. Para que quede jugosa, sácala aún algo brillante."],
  ["coc", "¿Cómo hago la avena?|porridge|gachas de avena|avena cocida", "40-60 g de avena con el doble de leche o agua, fuego medio, removiendo 4-5 min hasta que espese. Añade fruta y canela al final."],
  ["coc", "¿Puedo usar el microondas?|microondas|cocinar en microondas", "Sí: verduras tapadas con un poco de agua (3-5 min), huevos revueltos (1-2 min removiendo cada 30 s), patata pinchada (6-8 min). Es rápido y conserva nutrientes."],
  ["coc", "¿Puedo usar freidora de aire?|freidora de aire|air fryer", "Sí, y es muy práctica: pollo 180 °C 12-15 min, patata en dados 200 °C 18-20 min, salmón 180 °C 8-10 min. Con una cucharadita de aceite basta."],
  ["coc", "¿Cómo descongelo la carne?|descongelar|carne congelada", "En la nevera de un día para otro, o en agua fría dentro de una bolsa cerrada. Nunca a temperatura ambiente durante horas."],
  ["coc", "¿Cómo uso el modo cocina?|cocinalo tu|modo cocina|paso a paso cocina", "En la pestaña Dieta pulsa «Cocínalo tú» en cualquier comida: verás al cocinero en 3D haciendo cada paso, los gramos exactos, el punto de cocción para elegir y temporizadores que suenan al terminar."],
  ["coc", "¿Con qué sustituyo el pollo?|sustituir pollo|alternativa al pollo", "Pavo, merluza, atún, huevos, tofu o tempeh. En la dieta puedes pulsar «Cambiar» y FORJA recalcula los gramos."],
  ["coc", "¿Con qué aliño la ensalada sin muchas calorías?|aliño ligero|salsa ligera|vinagreta", "Vinagre o limón, mostaza, especias y una cucharadita de aceite. El yogur con hierbas también es una salsa muy ligera."],
  ["coc", "¿Cómo le doy sabor sin calorías?|especias|dar sabor a la comida|comida sosa", "Especias (pimentón, comino, curry, ajo en polvo), hierbas, limón, vinagre, mostaza y salsa de soja. Marca la carne a fuego fuerte: el dorado da mucho sabor."],
  // ───── La app ─────
  ["app", "¿Cómo registro un entrenamiento?|guardar ejercicio|apuntar pesos|registrar series", "En la pestaña Rutina, en cada ejercicio elige el peso, desliza las repeticiones, indica las series y pulsa «Guardar ✓». Tus rangos y récords se actualizan solos."],
  ["app", "¿Cómo funcionan los rangos?|rangos|que son los rangos|subir de rango", "Cada músculo tiene un rango (de Bronce a Leyenda) según tu mejor marca relativa a tu peso corporal. Tu rango global es la media. Mira el mapa muscular en Progreso o pulsa 🏅 en el visor 3D."],
  ["app", "¿Cómo cambio mi plan?|rehacer plan|cambiar rutina|cambiar objetivo", "En la pestaña Rutina, abajo del todo, pulsa «Rehacer mi plan» y responde de nuevo al cuestionario. También puedes seguir un programa desde «Ver programas»."],
  ["app", "¿Cómo registro mi peso corporal?|apuntar peso corporal|registrar peso|mi peso", "En la pestaña Progreso tienes el registro de peso con la gráfica. Pésate en ayunas para que sea comparable."],
  ["app", "¿Cómo cambio el idioma?|cambiar idioma|idioma|language", "Pulsa el botón del idioma arriba a la derecha (ES, EN, CA, FR o PT)."],
  ["app", "¿Cómo veo los ejercicios en 3D?|ver ejercicio en 3d|animacion 3d|como se hace el ejercicio", "Pulsa en el nombre del ejercicio o en «🧍 3D y técnica». Puedes cambiar la velocidad, la vista, ver la trayectoria (〰) y tus rangos (🏅)."],
  ["app", "¿Cómo añado un ejercicio?|añadir ejercicio|agregar ejercicio|meter otro ejercicio", "En la pestaña Rutina, abajo, elige grupo y ejercicio del catálogo y pulsa «Añadir», o escribe uno propio."],
  ["app", "¿Cómo quito un ejercicio?|quitar ejercicio|borrar ejercicio|eliminar ejercicio", "Pulsa la ✕ al lado del ejercicio en la pestaña Rutina."],
  ["app", "¿Dónde compro los ingredientes?|comprar comida|lista de la compra|supermercado|mercadona", "En la pestaña Dieta elige tu supermercado (Mercadona, Lidl, Carrefour, Condis...) y cada ingrediente tiene su enlace de compra. También tienes la lista de la compra semanal."],
  ["app", "¿Funciona sin internet?|sin conexion|offline", "Sí: tus datos se guardan en el móvil y la app funciona sin conexión una vez cargada. Al iniciar sesión se sincronizan."],
  ["app", "¿Cómo inicio sesión?|iniciar sesion|registrarme|crear cuenta|login", "Desde el Perfil puedes crear tu cuenta con email y contraseña o entrar como invitado. Con cuenta, tus datos se guardan en la nube."],
  ["app", "¿Cómo borro mis datos?|borrar datos|eliminar cuenta|reiniciar app", "En el Perfil tienes la opción para borrar tus datos. Ojo: no se puede deshacer."],
  ["app", "¿Cómo pongo modo oscuro?|modo oscuro|modo claro|tema", "En el Perfil puedes elegir tema claro, oscuro o automático (según tu móvil)."],
  ["app", "¿Qué es el calentamiento guiado?|calentamiento guiado|calentamiento de la app", "Arriba de cada día de la Rutina tienes un calentamiento hecho a medida de los músculos que entrenas, tu lugar y tu edad, con temporizador, animación 3D y series de aproximación calculadas con tu último peso."],
  ["app", "¿Qué son los programas?|programas|programa de entrenamiento|seguir un programa", "Son planes de varias semanas con progresión, descargas y tests de fuerza. Los tienes en «Ver programas» en la Rutina."],
  ["app", "¿Cómo registro el agua?|registrar agua|vasos de agua|contador de agua", "En la pestaña Dieta, en el bloque de hidratación, pulsa para sumar vasos. Tu objetivo sube los días que entrenas."],
  // ───── Motivación ─────
  ["mot", "No tengo motivación|estoy desmotivado|no tengo ganas de entrenar|pereza", "Normal: la motivación va y viene. Lo que funciona es la disciplina mínima: ve aunque sea a hacer 20 min. Casi siempre, una vez allí, haces el entreno entero. Mira tu progreso en la pestaña Progreso 💪"],
  ["mot", "No tengo tiempo|poco tiempo para entrenar|entrenar 30 minutos", "Con 3 sesiones de 30-40 min puedes progresar: básicos, superseries y descansos ajustados. Mejor poco y constante que mucho y a ratos."],
  ["mot", "¿Cómo sigo constante?|constancia|no abandonar|habito", "Horario fijo, objetivo pequeño (3 días a la semana), apuntar cada entreno y fijarte en tu progreso, no en el de otros. La racha de FORJA ayuda."],
  ["mot", "Me da vergüenza ir al gimnasio|verguenza gym|miedo al gimnasio", "Todo el mundo empezó desde cero y la mayoría va a lo suyo. Lleva tu plan preparado en FORJA, empieza en horas tranquilas y céntrate en ti."],
  // ───── Más entrenamiento ─────
  ["ent", "¿Cuántas series hago de pecho?|series de pecho|volumen pecho", "Entre 10 y 20 series semanales de pecho, repartidas en 2 días: por ejemplo 3-4 de press plano, 3 de press inclinado y 2-3 de aperturas o fondos."],
  ["ent", "¿Cuántas series hago de espalda?|series de espalda|volumen espalda", "12-20 series semanales: mezcla tirones verticales (dominadas, jalón) y horizontales (remos) a partes iguales."],
  ["ent", "¿Cuántas series hago de pierna?|series de pierna|volumen piernas", "Cuádriceps 10-16 series semanales e isquios 8-12. Ten en cuenta que la sentadilla y la prensa también cargan glúteo."],
  ["ent", "¿Cuántas series hago de hombro?|series de hombro|volumen hombros|deltoides", "El deltoides frontal ya trabaja en los press. Añade 8-16 series semanales de elevaciones laterales y 6-10 de deltoides posterior (face pull, pájaros)."],
  ["ent", "¿Cuántas series hago de abdominales?|series abdominales|cuantos abdominales hacer", "6-12 series semanales con carga progresiva (rueda, elevaciones de piernas colgado, crunch en polea) bastan. Los básicos pesados ya trabajan el core."],
  ["ent", "¿Es bueno correr?|correr es bueno|salir a correr|running", "Sí: mejora el corazón, la resistencia y ayuda a gastar calorías. Combínalo con pesas 2-4 días y aumenta el kilometraje poco a poco (máx. +10 % por semana)."],
  ["ent", "¿Es buena la bici o la elíptica?|bicicleta estatica|eliptica|spinning", "Son cardio de bajo impacto, ideales si te molestan las rodillas o pesas bastante. 20-40 min a ritmo en el que puedas hablar con frases cortas."],
  ["ent", "¿Es bueno nadar?|natacion|nadar|piscina", "Mucho: cardio completo sin impacto, buena para la espalda y la movilidad de hombros. Compatible con las pesas en días distintos o después."],
  ["ent", "¿Cómo entreno para un maratón y gimnasio?|maraton|media maraton|carrera popular", "Prioriza el plan de carrera y mantén 2 días de fuerza de 40 min (piernas a menos volumen, tronco y core). Baja la carga de pierna en las semanas de más kilómetros."],
  ["ent", "¿Qué es el press inclinado y por qué hacerlo?|press inclinado|pecho superior", "Banco a 30-45°: carga más la parte superior del pecho y el hombro frontal. Es uno de los mejores ejercicios para un pecho completo."],
  ["ent", "¿Cómo hago el peso muerto rumano?|peso muerto rumano|rumano|rdl", "Rodillas casi fijas, lleva la cadera hacia atrás con la espalda recta y baja la barra pegada a las piernas hasta notar el estiramiento en los isquios (a mitad de tibia). Sube apretando glúteos."],
  ["ent", "¿Cómo hago la sentadilla búlgara?|sentadilla bulgara|bulgaras", "Pie de atrás en un banco, el de delante a un paso largo. Baja recto hasta que la rodilla trasera casi toque el suelo. Inclinarte un poco carga más glúteo."],
  ["ent", "¿Cómo hago fondos en paralelas?|fondos|dips|fondos en paralelas", "Brazos estirados, baja controlado hasta que los hombros queden algo por debajo de los codos, sin dolor. Inclinado hacia delante = más pecho; recto = más tríceps."],
  ["ent", "¿Cómo hago el curl de bíceps?|curl biceps|tecnica curl", "Codos pegados al cuerpo, sube sin balancear el tronco, aprieta arriba y baja en 2-3 s hasta estirar del todo. El recorrido completo vale más que el peso."],
  ["ent", "¿Cómo hago elevaciones laterales?|elevaciones laterales|laterales hombro", "Ligera inclinación hacia delante, codos un poco flexionados y sube hasta la altura de los hombros llevando el codo, no la mano. Peso ligero y muchas repeticiones (12-20)."],
  ["ent", "¿Cómo hago el jalón al pecho?|jalon al pecho|lat pulldown|jalon", "Agarre algo más ancho que los hombros, pecho alto, tira de los codos hacia abajo y atrás hasta la clavícula. Sube controlado hasta estirar el dorsal."],
  ["ent", "¿Cómo hago la plancha abdominal?|plancha|plank|isometrico abdominal", "Antebrazos bajo los hombros, cuerpo recto de cabeza a talones, aprieta glúteos y abdomen. Mejor 3 × 20-40 s con tensión máxima que 3 minutos flojos."],
  ["ent", "¿Cómo hago la prensa de piernas?|prensa|leg press", "Pies a la anchura de los hombros en mitad de la plataforma, baja hasta 90° o algo más sin que la zona lumbar se despegue del respaldo. No bloquees las rodillas arriba."],
  ["ent", "¿Cómo hago zancadas?|zancadas|lunges|tijeras", "Paso largo, baja vertical hasta que la rodilla trasera casi roce el suelo y empuja con el talón de la pierna delantera. Tronco erguido."],
  ["ent", "¿Qué hago con un músculo que no crece?|musculo rezagado|no me crece|punto debil", "Entrénalo primero en la sesión, sube su volumen 3-5 series semanales, cambia el ángulo del ejercicio y busca más rango de movimiento. Dale 8-12 semanas."],
  ["ent", "¿Cómo entreno si viajo?|entrenar de viaje|hotel|vacaciones entrenar", "Con 20-30 min de circuito con tu peso (flexiones, sentadillas, zancadas, fondos en silla, plancha) mantienes la forma. FORJA tiene plan en casa sin material."],
  ["ent", "¿Pierdo músculo si dejo de entrenar unas semanas?|perder musculo vacaciones|parar de entrenar", "En 2-3 semanas casi no pierdes músculo: lo que baja es algo de fuerza y volumen de agua. Al volver, lo recuperas muy rápido (memoria muscular)."],
  ["ent", "¿Qué es la memoria muscular?|memoria muscular|volver al gym despues de parar", "Los músculos que ya fueron grandes recuperan su tamaño mucho más rápido que la primera vez. Si vuelves tras un parón, en pocas semanas estarás casi donde lo dejaste."],
  ["ent", "¿Cómo vuelvo tras un parón?|volver a entrenar|retomar gym|despues de mucho tiempo", "Las 2 primeras semanas usa un 60-70 % de tus pesos anteriores y menos series. Así evitas agujetas brutales y lesiones. Luego sube progresivamente."],
  ["ent", "¿Entreno en ayunas?|entrenar en ayunas|cardio en ayunas", "Puedes, pero no quema más grasa al final del día. Si rindes peor sin comer, toma algo ligero antes."],
  ["ent", "¿A qué hora es mejor entrenar?|mejor hora para entrenar|entrenar por la mañana o tarde|entrenar de noche", "La hora a la que puedas ser constante. Por la tarde se suele rendir algo más, pero el cuerpo se adapta a tu horario."],
  ["ent", "¿Qué es el tiempo bajo tensión?|tiempo bajo tension|tut", "El tiempo que el músculo trabaja en cada serie. No hace falta contarlo: controla la bajada y llega cerca del fallo, eso es lo que importa."],
  ["ent", "¿Cómo trabajo el antebrazo y el agarre?|antebrazo|agarre fuerte|grip", "Paseos del granjero, colgarte de la barra, curl de muñeca y curl martillo. El peso muerto y los remos sin straps también ayudan mucho."],
  ["ent", "¿Cómo mejoro la postura?|postura|joroba|hombros adelantados|cifosis", "Fortalece la espalda alta (remos, face pull, pájaros), estira pecho y flexores de cadera y levántate cada hora si estás sentado. 2 series de remo por cada serie de press es una buena regla."],
  // ───── Más nutrición ─────
  ["nut", "Tengo hambre todo el rato|siempre tengo hambre|hambre todo el dia|no me lleno", "Más proteína, más volumen (verduras, fruta, patata cocida, legumbres), más agua y dormir bien. Comer despacio y sin pantallas también ayuda a notar la saciedad."],
  ["nut", "¿Puedo comer pizza o hamburguesa?|comida rapida|comida basura|pizza|hamburguesa|mcdonalds", "Sí, de vez en cuando, si la cuentas en tus calorías del día. Compensa con comidas más ligeras y ricas en proteína el resto del día. El problema es que sea lo habitual."],
  ["nut", "¿Puedo comer chocolate?|chocolate|dulce despues de comer", "Sí: 1-2 onzas de chocolate negro (70 % o más) al día encajan perfectamente. Cuenta sus calorías."],
  ["nut", "¿Qué frutos secos son mejores?|frutos secos|almendras|nueces|cacahuetes", "Todos son buenos: nueces (omega-3), almendras (calcio, vitamina E), pistachos (más saciantes). Un puñado (25-30 g) al día; son muy calóricos."],
  ["nut", "¿El aguacate engorda?|aguacate|grasas saludables", "Tiene muchas calorías (≈ 160 kcal por 100 g), pero son grasas buenas y sacia. Medio aguacate es una ración razonable."],
  ["nut", "¿Es buena la leche?|leche|lacteos|soy intolerante a la lactosa", "Es una buena fuente de proteína y calcio. Si no toleras la lactosa, usa leche sin lactosa, yogur, quesos curados o bebida de soja enriquecida."],
  ["nut", "¿Es bueno el yogur griego?|yogur griego|yogur proteico|skyr", "Sí: el natural sin azúcar y el skyr tienen mucha proteína. Ideal en desayunos y meriendas con fruta y avena."],
  ["nut", "¿Es buena la avena?|avena|copos de avena", "Muy buena: hidratos de absorción lenta, fibra que sacia y algo de proteína. 40-80 g en el desayuno o antes de entrenar."],
  ["nut", "¿El atún en lata es bueno?|atun en lata|latas|conservas", "Sí: proteína barata y rápida. Mejor al natural. Por el mercurio, no abuses del atún grande; 2-3 latas pequeñas por semana es buena referencia."],
  ["nut", "¿Las legumbres engordan?|legumbres|lentejas|garbanzos|alubias", "No, son de los alimentos más completos: proteína, hidratos lentos y mucha fibra. 3-4 veces por semana es ideal."],
  ["nut", "¿Qué hago si me hincho al comer legumbres?|gases legumbres|hinchazon", "Remójalas 12 h, cuécelas bien, empieza con raciones pequeñas y sube poco a poco. Las de bote, enjuágalas. El comino y el laurel ayudan."],
  ["nut", "¿Qué como si entreno por la noche?|entreno de noche cena|cenar despues de entrenar", "Una cena normal con proteína e hidratos tras el entreno es perfecta y no te impedirá dormir. Si entrenas tarde, haz la merienda algo más grande."],
  ["nut", "¿Cómo como más si me cuesta ganar peso?|no consigo engordar|ectomorfo|soy muy delgado", "Calorías líquidas (batidos de leche, avena, plátano y crema de cacahuete), más aceite de oliva en los platos, frutos secos y una comida extra. Sube 200-300 kcal cada 2 semanas si no subes de peso."],
  ["nut", "¿Puedo tomar zumo?|zumo de naranja|zumos", "Mejor la fruta entera, que sacia más. Un vaso de zumo natural de vez en cuando está bien; los envasados llevan mucho azúcar."],
  ["nut", "¿Cuánta verdura debo comer?|verduras al dia|raciones de verdura", "Al menos 2-3 raciones al día (medio plato en comida y cena). Variedad de colores = variedad de vitaminas."],
  ["nut", "¿Qué hago en Navidad o vacaciones?|navidad|vacaciones dieta|fiestas", "Disfruta las comidas importantes, mantén la proteína alta, camina mucho y no te obsesiones: 1-2 semanas no arruinan meses de trabajo. Vuelve a la rutina después."],
  ["nut", "¿Es mejor el azúcar moreno o la miel?|miel|azucar moreno|panela", "Las tres son casi iguales para el cuerpo: azúcar. Úsalas con moderación."],
  ["nut", "¿Cómo leo una etiqueta nutricional?|etiqueta nutricional|leer etiquetas|ingredientes", "Mira la ración y las calorías por 100 g, la proteína, el azúcar y la sal. En los ingredientes, el primero es el que más hay: si es azúcar o harina refinada, mal comienzo."],
  ["nut", "¿Qué es el índice glucémico?|indice glucemico|ig|picos de insulina", "Mide lo rápido que sube el azúcar en sangre un alimento. Importa poco si comes platos completos con proteína, fibra y grasa, que ralentizan la absorción."],
  ["nut", "¿Es mala la insulina?|insulina engorda|insulina", "No: es una hormona necesaria que lleva nutrientes al músculo. Lo que engorda es el exceso de calorías, no la insulina en sí."],
  ["nut", "¿Puedo hacer dieta vegana y ganar músculo?|vegano musculo|dieta vegana gimnasio", "Sí. Asegura la proteína (legumbres, tofu, tempeh, seitán, proteína de guisante o soja), suplementa B12 y vigila hierro, omega-3 y vitamina D."],
  // ───── Más suplementos ─────
  ["sup", "¿Cuánto cuesta la creatina?|precio creatina|comprar creatina|donde comprar creatina", "Un bote de 500 g de monohidrato cuesta unos 15-25 € y dura más de 3 meses. En la pestaña Tienda tienes enlaces. No necesitas marcas caras ni versiones «especiales»."],
  ["sup", "¿Qué proteína en polvo compro?|mejor proteina en polvo|marca de proteina", "Una whey concentrada de una marca con análisis de laboratorio es suficiente. Si te sienta mal la lactosa, aislado (isolate) o vegetal. Mira la Tienda de FORJA."],
  ["sup", "¿Pueden tomar suplementos los menores?|suplementos adolescentes|creatina menores", "Los menores deberían centrarse en la comida. Cualquier suplemento, consultarlo antes con el pediatra o médico."],
  ["sup", "¿Los suplementos son doping?|doping|esteroides|anabolizantes", "Creatina, proteína y cafeína son legales y seguras. Los esteroides anabolizantes son otra cosa: tienen riesgos graves para la salud y no los recomiendo en ningún caso."],
  ["sup", "¿Sirve la glutamina?|glutamina", "Para ganar músculo o recuperarte, no aporta nada si comes suficiente proteína."],
  ["sup", "¿Sirve la ashwagandha?|ashwagandha|adaptogenos|estres suplemento", "Hay algo de evidencia de que reduce el estrés y mejora el sueño. No es imprescindible; consulta si tomas medicación."],
  ["sup", "¿Sirve el ZMA?|zma|zinc", "Solo si tienes déficit de zinc o magnesio. En personas con buena dieta no mejora la testosterona ni el músculo."],
  ["sup", "¿Sirven los electrolitos?|electrolitos|bebida isotonica|sales minerales", "En entrenos de más de 60-90 min con mucho sudor o con calor, sí. Para una sesión de pesas normal, agua es suficiente."],
  // ───── Más cocina ─────
  ["coc", "¿Cómo hago lentejas rápidas?|lentejas|cocer lentejas|cocinar lentejas", "Las de bote ya están cocidas: enjuágalas y saltéalas 3-4 min con verdura. Secas: sin remojo, 25-30 min a fuego medio con 3 veces su volumen de agua."],
  ["coc", "¿Cómo cuezo garbanzos?|garbanzos|cocer garbanzos", "Secos: remojo 12 h, empezar en agua caliente y cocer 1,5-2 h (20-25 min en olla rápida). De bote: enjuagar y listo."],
  ["coc", "¿Cómo hago merluza o pescado blanco?|merluza|pescado blanco|bacalao", "Plancha: 3 min por lado con la piel primero. Horno: 180 °C 10-12 min. Al vapor: 6-8 min. Está listo cuando se separa en láminas."],
  ["coc", "¿Cómo hago la pechuga al horno?|pollo al horno|pechuga horno", "200 °C, 18-22 min según grosor, con un poco de aceite y especias. Deja reposar 5 min antes de cortar para que quede jugosa."],
  ["coc", "¿Cómo hago boniato al horno?|boniato|batata", "En dados de 2 cm, 200 °C 20-25 min con una cucharadita de aceite y pimentón. Entero, pinchado, 45-50 min o 8-10 min en el microondas."],
  ["coc", "¿Cómo hago quinoa?|quinoa|cocer quinoa", "Lávala bien (quita el amargor), 1 parte de quinoa por 2 de agua, 12-15 min tapada a fuego bajo y 5 min de reposo."],
  ["coc", "¿Cómo hago huevos revueltos cremosos?|huevos revueltos|revuelto", "Fuego bajo, remueve sin parar con una espátula y sácalos cuando aún estén algo líquidos: terminan de hacerse con el calor del plato."],
  ["coc", "¿Cómo hago tortitas de avena?|tortitas|pancakes|tortitas de avena", "Tritura 50 g de avena, 1 huevo, 1 plátano y un chorrito de leche. Sartén antiadherente a fuego medio, 2 min por lado cuando salgan burbujas."],
  ["coc", "¿Cómo sé si la carne está hecha sin termómetro?|saber punto carne|prueba del dedo", "Presiona con el dedo: blanda como la base del pulgar relajado = poco hecha; algo firme = al punto; firme = hecha. El pollo, siempre sin rosa y con jugos transparentes."],
  ["coc", "¿Cuánto aceite uso?|cuanto aceite|cucharada de aceite|aceite de oliva", "1 cucharada = 10 g = 90 kcal. Para la plancha basta con 1 cucharadita (5 g) extendida con papel. Mídelo: es donde más calorías se cuelan."],
  ["coc", "¿Cómo conservo el arroz cocido?|arroz recalentado|guardar arroz", "Enfríalo rápido (extendido en un plato) y a la nevera en menos de 1 h. Consúmelo en 1-2 días y recaliéntalo bien caliente."],
  ["coc", "¿Qué utensilios necesito para cocinar sano?|utensilios cocina|que necesito en la cocina", "Báscula de cocina, sartén antiadherente, olla, bandeja de horno, táperes y, si puedes, una freidora de aire o vaporera. Con eso haces todo el plan."],
  // ───── Ampliación 2026-12: app, rutinas nuevas y dudas frecuentes ─────
  ["app", "¿Cómo cambio un ejercicio por otro?|cambiar un ejercicio|sustituir ejercicio|no me gusta este ejercicio|reemplazar ejercicio|quitar un ejercicio", "En la pestaña Rutina, cada ejercicio tiene el botón **⇄ Cambiar ejercicio**. Se abre un buscador: arriba salen los **parecidos** (mismo movimiento) y puedes filtrar por músculo o escribir el nombre. Toca el que quieras y se cambia manteniendo series y repeticiones. También puedes decirme «cambia el press banca» y te doy opciones."],
  ["app", "¿Cómo funciona el temporizador de descanso?|temporizador|cronometro|timer|descanso entre series app|cuenta atras", "Al pulsar «Guardar ✓» en una serie arranca solo el **descanso** recomendado para ese ejercicio (aro naranja arriba). Puedes sumar o restar 15 s, o saltarlo con ✕. Suena un pitido en los últimos 3 segundos. También hay un botón «⏱ Descanso» en cada ejercicio, y en los isométricos (plancha, hollow…) un «▶ Cronómetro de la serie». Si me escribes «pon un temporizador de 90 segundos», lo arranco yo."],
  ["app", "¿Qué rutinas hay?|tipos de rutina|estilos de rutina|que estilos hay|lista de rutinas", "Tienes 27 estilos: full body, torso/pierna, push/pull/legs, un músculo por día, Arnold, PHUL, powerbuilding, fuerza en básicos, superseries antagonistas, torso/pierna/full body, glúteo y pierna, tren superior, tren inferior, brazos y hombros, espalda sana, abdomen y core, calistenia, cardio y HIIT, definición, recomposición, tonificación, atlético, fuerza para corredores, exprés corto, salud y forma y mayores de 50. Cámbialo en Rutina › «Rehacer mi plan» › «Elegir estilo manualmente»."],
  ["ent", "¿Qué es el powerbuilding?|powerbuilding|fuerza e hipertrofia|mezclar fuerza y musculo", "El **powerbuilding** mezcla fuerza y estética: los días pesados haces los básicos (sentadilla, press banca, peso muerto) a 3-6 repeticiones con descansos largos, y luego accesorios a 8-15 repeticiones para ganar músculo. Es ideal si ya tienes base y quieres subir marcas sin dejar de ganar tamaño."],
  ["ent", "¿Qué son las superseries antagonistas?|antagonistas|superserie pecho espalda|biserie|ejercicios emparejados", "Son parejas de ejercicios de músculos opuestos hechas seguidas: pecho + espalda, bíceps + tríceps, cuádriceps + isquios. Mientras uno trabaja, el otro descansa, así ahorras hasta un 40 % del tiempo sin perder rendimiento. Descansa 60-90 s después de cada pareja."],
  ["ent", "Rutina para corredores|soy corredor|corro y quiero hacer pesas|fuerza para correr|running y gimnasio", "Para correr mejor y lesionarte menos: 2-3 días de fuerza con sentadilla o zancadas, peso muerto rumano, hip thrust, gemelos y core (plancha, pallof). Pocas series pesadas (3-6 reps) y alejadas de tus series de calidad. Elige el estilo «Fuerza para corredores» en tu plan."],
  ["ent", "¿Cómo calculo mi 1RM?|1rm|repeticion maxima|maximo en press banca|cuanto levanto como maximo", "Tu 1RM es el peso máximo que levantas una vez. No hace falta probarlo: con una serie de 3-8 repeticiones se estima con la fórmula de Epley: **peso × (1 + reps / 30)**. Ejemplo: 80 kg × 6 reps ≈ 96 kg. FORJA lo usa para calcular tus rangos."],
  ["ent", "¿Cómo tener hombros más anchos?|hombros anchos|espalda en v|cuerpo en v|ensanchar", "La «V» sale de deltoides laterales y dorsales: elevaciones laterales (3-4 series de 12-20, 2-3 veces por semana), dominadas o jalón, y press militar. Bajar grasa también ayuda mucho: la cintura se estrecha y la V se marca más."],
  ["ent", "Mis gemelos no crecen|gemelos pequeños|gemelos no crecen|aumentar gemelos|pantorrillas", "Los gemelos tienen mucha genética, pero responden a: recorrido completo (estira abajo 2 s), 3-4 días por semana, 10-20 reps y combinar de pie (gemelo) y sentado (sóleo). Muchos solo hacen medio recorrido rápido: ahí está el fallo."],
  ["ent", "Tengo las piernas delgadas|piernas de pollo|no tengo piernas|aumentar piernas|muslos delgados", "Sentadilla (o prensa), peso muerto rumano, zancadas y curl femoral, 2 días por semana, 10-16 series semanales y progresión de peso. Y nunca te saltes el día de pierna 😉."],
  ["ent", "¿Calistenia o pesas?|calistenia vs gimnasio|peso corporal o pesas|se puede ganar musculo sin pesas", "Con calistenia se gana mucho músculo si progresas en dificultad (más reps, versiones más duras, lastre). Las pesas facilitan subir la carga poco a poco, sobre todo en piernas. Si entrenas en parque, FORJA te da progresiones de dominadas, fondos y pierna."],
  ["ent", "¿En qué orden hago los ejercicios?|orden de los ejercicios|primero que ejercicio|que ejercicio va primero", "Primero los multiarticulares pesados (sentadilla, press, peso muerto, dominadas) cuando estás fresco, después los accesorios y al final el aislamiento y el core. Si quieres priorizar un músculo, ponlo al principio."],
  ["ent", "¿Qué son las series de aproximación?|series de aproximacion|calentar con peso|series de calentamiento|rampa", "Son 2-3 series ligeras antes de las efectivas para preparar articulaciones y técnica: por ejemplo 50 % × 10, 70 % × 5 y 85 % × 2. No cuentan como series de trabajo y no deben cansarte."],
  ["ent", "¿Qué es la progresión doble?|progresion doble|cuando subo de peso|cuando aumentar peso|subir kilos", "Eliges un rango, por ejemplo 8-12 reps. Cuando llegas a 12 en todas las series, subes el peso (2,5 kg en barra, el siguiente par de mancuernas) y vuelves a 8. Así progresas siempre sin estancarte."],
  ["ent", "¿Es malo entrenar por la noche?|entrenar de noche|entrenar tarde|ejercicio antes de dormir|mejor hora para entrenar", "La mejor hora es la que puedes mantener. Entrenar de noche no es malo; solo evita cafeína por la tarde y deja 1-2 horas entre el entreno y la cama si te cuesta dormirte."],
  ["ent", "¿Puedo entrenar dos veces al día?|doble sesion|entrenar mañana y tarde|dos entrenos al dia", "Puedes, por ejemplo fuerza por la mañana y cardio suave por la tarde, pero no hace falta para progresar. Si lo haces, separa 6 horas, come bien entre medias y no dupliques el mismo músculo."],
  ["ent", "¿Uso straps o correas?|straps|correas de agarre|me falla el agarre|se me resbala la barra", "Los straps ayudan en peso muerto o remos pesados cuando el agarre falla antes que la espalda. Úsalos solo en las series más pesadas y entrena el agarre aparte (paseo del granjero, colgarte de la barra)."],
  ["ent", "¿Qué zapatillas uso para entrenar?|zapatillas gimnasio|calzado sentadilla|entrenar descalzo", "Para pesas, una suela plana y firme (o descalzo/calcetín en peso muerto). Las de correr, muy amortiguadas, son inestables en sentadilla. Para correr, al revés: las de running."],
  ["ent", "¿Sirve el foam roller?|foam roller|rodillo de espuma|automasaje|liberacion miofascial", "Sí, para sentirte más suelto antes de entrenar o aliviar molestias: 30-60 s por zona, sin buscar dolor fuerte. No «rompe» fascias ni quita agujetas por arte de magia, pero mejora la sensación y la movilidad a corto plazo."],
  ["ent", "¿Sauna o baño de hielo?|sauna|baño de hielo|agua fria despues de entrenar|crioterapia", "La sauna relaja y no perjudica. El baño de hielo justo después de pesas puede **reducir** un poco la ganancia de músculo; resérvalo para competiciones o cuando necesites recuperar rápido entre partidos."],
  ["ent", "Me crujen las rodillas|crujido rodilla|rodilla suena|chasquido articulacion", "Los crujidos sin dolor ni hinchazón son normales y no indican lesión. Si cruje **y** duele, se hincha o se bloquea, consulta a un fisioterapeuta o médico."],
  ["ent", "¿Cuánto descanso entre rutinas o días?|dias de descanso|cuantos dias descanso|descansar entre dias|necesito descansar", "Cada músculo necesita unas 48-72 h para recuperarse de un entreno duro. Con full body, deja un día entre sesiones; con rutinas divididas puedes entrenar días seguidos porque cambias de músculo. 1-2 días completos de descanso a la semana es lo habitual."],
  ["sal", "¿Qué es la celulitis y se puede quitar?|celulitis|piel de naranja|quitar celulitis", "La celulitis es la forma en que la grasa empuja la piel; la tiene el 80-90 % de las mujeres, también deportistas. No hay crema milagro. Lo que más la mejora: ganar músculo en piernas y glúteo, bajar algo de grasa y moverte a diario."],
  ["sal", "¿Cómo evito la flacidez al adelgazar?|flacidez|piel flacida|piel colgando|perder grasa sin flacidez", "Pierde peso despacio (0,5-1 % por semana), entrena fuerza para mantener el músculo y come proteína suficiente ({prot} g al día para ti). La piel se adapta mejor así que con dietas muy agresivas."],
  ["sal", "Tengo la espalda encorvada|postura encorvada|chepa|hombros hacia delante|corregir postura", "Fortalece la espalda alta (remos, face pull, pájaros: el doble de series de tirón que de empuje), estira pecho y mueve la columna torácica. Y levántate cada hora si trabajas sentado. Tienes el estilo «Espalda sana y core»."],
  ["nut", "¿Qué como si tengo hambre a todas horas?|siempre tengo hambre|hambre constante|saciar el hambre|ansiedad por comer", "Sube la proteína y la fibra (verdura en cada comida, legumbres, fruta entera), bebe agua, duerme bien y no hagas déficits enormes. Platos voluminosos y poco calóricos (ensaladas grandes, cremas, yogur con fruta) sacian mucho."],
  // ───── Fuera de tema y varios ─────
  ["fuera", "fútbol|mundial|partido|liga|real madrid|barça|baloncesto|resultado", "Lo siento, de deportes y resultados no sé nada 🙈. Lo mío es ayudarte a entrenar y comer mejor. ¿Te ayudo con tu rutina o tu dieta?"],
  ["fuera", "política|noticias|elecciones|gobierno|economía|bolsa|bitcoin", "Lo siento, de eso no te puedo decir nada: solo sé de entrenamiento, nutrición, cocina y de la app FORJA."],
  ["fuera", "¿Qué tiempo hace?|tiempo que hace|lluvia|el clima|temperatura hoy", "No tengo acceso a la previsión del tiempo 🙈. Si llueve, tienes el plan en casa sin material: ¡sin excusas! 😉"],
  ["fuera", "Cuéntame un chiste|chiste|algo gracioso|hazme reir", "¿Por qué el culturista no usa el ascensor? Porque prefiere hacer **series** de escaleras. 😅 Vale, lo mío es entrenar, no la comedia."],
  ["fuera", "Me duele la cabeza|dolor de cabeza|migraña|cefalea", "Lo siento, no puedo darte consejo médico. Si entrenando te duele la cabeza, para, hidrátate y no bloquees la respiración. Si es fuerte, repentino o frecuente, consulta a un médico."],
  ["fuera", "Estoy triste|ansiedad|depresion|estres|agobiado|me siento mal", "Siento que estés así. El ejercicio y el descanso ayudan al ánimo, pero si lo pasas mal de verdad, habla con alguien de confianza o con un profesional de la salud mental. No estás solo/a 💙"],
  ["fuera", "¿Cuánto cuesta la app?|precio app|es gratis|pagar", "FORJA es gratuita: rutinas, dieta, cocina 3D y este coach funcionan sin pagar."],
  ["fuera", "Te quiero|eres el mejor|me caes bien|buen trabajo", "¡Gracias! 😊 Lo mejor que puedes hacer por mí es entrenar hoy. 💪"],
];

// ───────── Motor de búsqueda ─────────
const STOP = new Set("quien eres de la el los las un una unos unas y o u a al del en por para con sin que como cual cuales cuanto cuanta cuantos cuantas es son soy eres me mi mis tu tus te se lo le les su sus mas muy ya hay ser estar esta este esto eso esa pero si no ni hago hacer debo deberia puedo podria quiero tengo necesito tiene tener sobre entre cuando donde algo mucho poco bien mal yo vez veces dia dias the a an is are am of to in on for with do does how what can i my me should it and or be".split(" "));
const SYN = { pechuga: "pollo", pechugas: "pollo", kcal: "caloria", calorias: "caloria", prote: "proteina", protein: "proteina", proteinas: "proteina", gym: "gimnasio", gimnasio: "gimnasio", abs: "abdominal", abdominales: "abdominal", doms: "agujeta", creatine: "creatina", weight: "peso", lose: "perder", fat: "grasa", muscle: "musculo", gain: "ganar", squat: "sentadilla", bench: "banca", deadlift: "muerto", pullup: "dominada", pullups: "dominada", pushup: "flexion", pushups: "flexion", water: "agua", sleep: "dormir", sueño: "dormir", sueno: "dormir", rest: "descanso", run: "correr", running: "correr", reps: "repeticion", rep: "repeticion", series: "serie", sets: "serie", carbos: "hidrato", carbs: "hidrato", carbohidratos: "hidrato", adelgazar: "perder", bajar: "perder", engordar: "ganar", huevos: "huevo", egg: "huevo", eggs: "huevo", chicken: "pollo", rice: "arroz", potato: "patata", patatas: "patata", papas: "patata", papa: "patata", steak: "carne", filete: "carne", ternera: "carne", dolor: "duele", duelen: "duele", molestia: "duele", hurt: "duele", pain: "duele", tripa: "barriga", abdomen: "barriga", panza: "barriga", hambre: "hambre", supplement: "suplemento", suplementos: "suplemento", whey: "proteina", batido: "batido", shake: "batido" };
const nrm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
// fonética simple para perdonar faltas típicas: ll/y, v/b, h muda, z/c/s, qu/k
const fon = (w) => w.replace(/ll/g, "y").replace(/v/g, "b").replace(/^h|([^c])h/g, "$1").replace(/z/g, "s").replace(/c([ei])/g, "s$1").replace(/qu([ei])/g, "k$1").replace(/c/g, "k").replace(/x/g, "ks");
const stem = (w) => { w = SYN[w] || w; if (w.length > 4) w = w.replace(/(es|s)$/, ""); if (w.length > 5) w = w.replace(/[aoe]$/, ""); return fon(w); };
const STOPF = new Set([...STOP].map(fon));
const toks = (s) => { const W = nrm(s).split(" ").filter(Boolean), F = W.filter((w) => !STOP.has(w) && !STOPF.has(fon(w))); return [...new Set((F.length ? F : W).map(stem))]; };
let KBI = null;
function kbIndex() {
  const df = {}, ents = KB.map(([c, pats, a], i) => {
    const P = pats.split("|").map((p) => toks(p)), all = new Set(P.flat());
    all.forEach((w) => (df[w] = (df[w] || 0) + 1));
    return { i, c, q: pats.split("|")[0], P, a };
  });
  const N = ents.length, idf = (w) => Math.log(1 + N / (df[w] || .5));
  KBI = { ents, idf, vocab: Object.keys(df) };
}
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// ¿se parecen dos palabras? exacta, una contiene a la otra (raíces largas) o una falta de ortografía
const casa = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && (a.startsWith(b) || b.startsWith(a))) || (a[0] === b[0] && a.length >= 6 && b.length >= 6 && lev(a, b) <= (a.length >= 8 ? 2 : 1));
function kbBuscar(txt) {
  if (!KBI) kbIndex();
  const Q = toks(txt); if (!Q.length) return [];
  const { ents, idf } = KBI, sq = Q.reduce((s, w) => s + idf(w), 0);
  return ents.map((e) => {
    let best = 0;
    for (const P of e.P) {
      if (!P.length) continue;
      let m = 0, mp = 0;
      for (const w of Q) if (P.some((p) => casa(w, p))) m += idf(w);
      for (const p of P) if (Q.some((w) => casa(w, p))) mp += idf(p);
      const sp = P.reduce((s, w) => s + idf(w), 0);
      // parecido global × cuánto de TU pregunta se ha entendido (palabras sin relación restan)
      best = Math.max(best, ((m + mp) / (sq + sp)) * (.4 + .6 * Math.min(1, m / sq)));
    }
    return { e, s: best };
  }).sort((a, b) => b.s - a.s);
}
// Datos del usuario para las respuestas personalizadas
function kbCtx() {
  const o = { nombre2: U.name ? ", " + U.name.split(" ")[0] : "" };
  try {
    const t = tgt(), w = bw();
    Object.assign(o, { kcal: t.k.toLocaleString("es"), prot: t.pr, carb: t.ca, grasa: t.fa, bmr: t.bmr.toLocaleString("es"), protkg: String(Math.round((t.pr / w) * 10) / 10).replace(".", ","), peso: w, obj: (GN[U.p.goal] || "").toLowerCase() });
    o.agua = String(Math.round((w * 35) / 100) / 10).replace(".", ",");
    o.imc = U.p.h ? String(Math.round((w / (U.p.h / 100) ** 2) * 10) / 10).replace(".", ",") : "—";
    const zg = rankGlobal(zm()); o.rango = zg >= 0 ? R[zg] : "sin rango todavía (registra tus primeros pesos)";
    const d = U.routine[D] || U.routine[0]; o.hoy = d ? d.t + ": " + d.ex.slice(0, 5).map((e) => e.n).join(", ") + (d.ex.length > 5 ? "…" : "") : "descanso";
  } catch (e) {}
  return o;
}
const kbFill = (a) => { const c = kbCtx(); return a.replace(/\{(\w+)\}/g, (_, k) => c[k] ?? "—"); };
// Respuesta del coach: { t: texto, sug: [preguntas sugeridas] }
var coachResponde = function (txt) {
  const r = kbBuscar(txt), top = r[0];
  const BASE = ["¿Cuánta proteína necesito?", "¿Qué me toca hoy?", "¿Cómo pierdo grasa?"];
  // sugerencias: primero las siguientes más parecidas, luego otras del mismo tema
  const rel = (c, skip) => {
    if (c === "hola" || c === "fuera") return BASE;
    // del mismo tema primero; de otro tema solo si se parecen mucho (evita «plancha abdominal» tras una receta)
    const out = r.slice(1, 8).filter((x) => x.e.c !== "hola" && (x.e.c === c ? x.s >= .2 : x.s >= .38)).sort((a, b) => (b.e.c === c) - (a.e.c === c)).map((x) => x.e.q);
    for (const e of KBI.ents.filter((e) => e.c === c && e !== skip).sort(() => Math.random() - .5)) if (out.length < 3 && !out.includes(e.q)) out.push(e.q);
    return out.slice(0, 3);
  };
  if (top && top.s >= .42) return { t: kbFill(top.e.a), sug: rel(top.e.c, top.e) };
  if (top && top.s >= .34) {
    const otras = r.slice(1, 4).filter((x) => x.s >= .18).map((x) => x.e.q);
    return { t: "Creo que me preguntas esto: **" + top.e.q + "**\n\n" + kbFill(top.e.a), sug: otras.length ? otras : rel(top.e.c, top.e) };
  }
  const cerca = r.filter((x) => x.s >= .12).slice(0, 3).map((x) => x.e.q);
  return {
    t: cerca.length ? "Lo siento, eso no lo tengo en mi base de respuestas 🙈. ¿Querías preguntar alguna de estas?" : "Lo siento, eso no lo sé o no puedo responderlo 🙈. Sé de entrenamiento, dieta, suplementos, cocina y de cómo usar la app. Para temas médicos, consulta siempre con un profesional.",
    sug: cerca.length ? cerca : BASE,
  };
}

// ───────── Respuestas generadas: cualquier ejercicio, receta o alimento de la app ─────────
let ENTS = null, ENTDF = {};
function entIndex() {
  ENTS = [];
  const add = (tipo, n) => { const T = toks(n); if (T.length) ENTS.push({ tipo, n, T }); };
  try { Object.keys(GI).forEach((n) => add("ej", n)); } catch (e) {}
  try { Object.values(MEALS).flat().forEach((m) => add("plato", m.n)); } catch (e) {}
  try { Object.keys(NUT).forEach((n) => add("ali", n)); } catch (e) {}
  ENTDF = {}; ENTS.filter((e) => e.tipo === "plato").forEach((e) => e.T.forEach((t) => (ENTDF[t] = (ENTDF[t] || 0) + 1)));
}
// la entidad más concreta nombrada en la pregunta (todas sus palabras clave aparecen)
// primera palabra de un ejercicio («fondos», «remo», «zancada») → el primero de la lista, que es el más completo
const CABEZA_NO = new Set(["peso", "elevacion", "extension", "maquina", "polea", "barra", "mancuerna", "ejercicio", "rutina"].map((w) => toks(w)[0]));
function entCabeza(Q) {
  if (!ENTS) entIndex();
  return ENTS.find((e) => e.tipo === "ej" && e.T[0] && !CABEZA_NO.has(e.T[0]) && Q.includes(e.T[0])) || null;
}
function entBuscar(Q) {
  if (!ENTS) entIndex();
  let best = null;
  for (const e of ENTS) {
    const hit = e.T.filter((t) => Q.some((w) => casa(w, t))), m = hit.length, exact = e.T.filter((t) => Q.includes(t)).length;
    // un plato vale con la mitad de sus palabras («chili de pavo») o con una palabra que solo tiene él («paella»);
    // ejercicios y alimentos, con todas
    const unica = e.tipo === "plato" && hit.some((t) => ENTDF[t] === 1);
    const need = e.tipo === "plato" ? (unica ? 1 : Math.min(e.T.length, Math.max(2, Math.ceil(e.T.length * .5)))) : e.T.length;
    if (m < need) continue;
    const extra = Q.filter((w) => !e.T.some((t) => casa(w, t))).length;
    const sc = m * 2 + exact * .4 - (e.T.length - m) * .5 - extra * .3 + (e.tipo === "ali" ? -.5 : 0);
    if (!best || sc > best.sc) best = { ...e, sc };
  }
  return best;
}
const cf1 = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
function respEj(n) {
  const e = { n, g: GI[n] }, [, ty, ds, fe, tp] = pat(e), m = musc(e), r = rcm(e), en = typeof enName == "function" ? enName(n) : n;
  return {
    t: `**${n}** · ${ty}\n\n${ds}\n\n**Músculos:** ${m[0].replace(/, (\S)/g, (x, c) => ", " + c.toLowerCase())} (secundarios: ${m[1].toLowerCase()})\n**Qué notar:** ${fe}\n**Consejo:** ${tp}\n**Para ti:** ${r.s} series × ${r.r}${r.d != "—" ? ", descanso " + r.d : ""}.`,
    links: [["▶ Vídeo de técnica", "https://www.youtube.com/results?search_query=" + encodeURIComponent(n + " técnica correcta")], ["💪 MuscleWiki", "https://www.google.com/search?q=" + encodeURIComponent("site:musclewiki.com " + en)]],
  };
}
function macrosDe(I) {
  let k = 0, p = 0, c = 0, g = 0;
  for (const [a, gr] of I) { const N = NUT[a]; if (!N) continue; p += (N[0] * gr) / 100; c += (N[1] * gr) / 100; g += (N[2] * gr) / 100; k += ((ING[a] || 0) * gr) / 100; }
  return { k: Math.round(k), p: Math.round(p), c: Math.round(c), g: Math.round(g) };
}
function respPlato(n) {
  const m = Object.values(MEALS).flat().find((x) => x.n === n), M = macrosDe(m.it);
  return { t: `**${n}** (ración base)\n\n${m.it.map(([a, g]) => "• " + g + " g de " + a).join("\n")}\n\n≈ **${M.k} kcal** · ${M.p} g proteína · ${M.c} g hidratos · ${M.g} g grasa.\n\nEn tu dieta FORJA ajusta los gramos a tus calorías. Si te toca este plato, pulsa «👩‍🍳 Cocínalo tú» y te guía paso a paso con temporizador.${m.al.length ? "\n\nContiene: " + m.al.join(", ") + "." : ""}` };
}
function respAli(n) {
  const N = NUT[n];
  return { t: `**${n[0].toUpperCase() + n.slice(1)}** · por 100 g (en crudo o escurrido)\n\n🔥 ${Math.round(ING[n])} kcal\n🥩 ${cf1(N[0])} g proteína\n🍞 ${cf1(N[1])} g hidratos\n🥑 ${cf1(N[2])} g grasa\n🌾 ${cf1(N[3])} g fibra${N[0] >= 15 ? "\n\nEs una buena fuente de proteína." : N[3] >= 6 ? "\n\nTiene mucha fibra: sacia bastante." : ""}` };
}
const QUIERE_ALI = /\b(proteina|prote|caloria|kcal|hidrato|carbo|grasa|macro|tiene|engorda|nutrient|valor)/;
const QUIERE_PLATO = /\b(receta|cocin|prepar|ingrediente|hace|hago|caloria|kcal|macro|lleva)/;
const COCINA_RX = /\ba la plancha\b|\bsarten\b|\bcocin|\breceta\b|\bpechuga\b|\bfilete\b/;
// «pechuga a la plancha» es comida, no el ejercicio de plancha: si hay pista de cocina, se busca sin esas palabras
function entComida(txt, ent) {
  if (!ent || ent.tipo !== "ej" || !COCINA_RX.test(nrm(txt))) return ent;
  const e2 = entBuscar(toks(txt.replace(/\b(a la )?plancha\b|\bsart[eé]n\b/gi, " ")));
  return e2 && e2.tipo !== "ej" ? e2 : null;
}
const _coachKB = coachResponde;
coachResponde = function (txt) {
  const r = _coachKB(txt), Q = toks(txt), q = nrm(txt), e0 = entBuscar(Q), ent = entComida(txt, e0);
  const kbTop = KBI && kbBuscar(txt)[0];
  const cocina = e0 && !ent;
  if (ent && !cocina && !(kbTop && kbTop.s >= .85 && !(ent.tipo === "ali" && QUIERE_ALI.test(q)))) {
    try {
      if (ent.tipo === "ej") return { ...respEj(ent.n), sug: ["¿Cuántas series hago por músculo?", "¿Cuánto descanso entre series?", "¿Cómo progreso?"] };
      if (ent.tipo === "plato" && (QUIERE_PLATO.test(q) || ent.T.length >= 3)) return { ...respPlato(ent.n), sug: ["¿Cuántas calorías debo comer?", "¿Qué es el meal prep?", "¿Cómo cambio una comida que no me gusta?"] };
      if (ent.tipo === "ali" && (QUIERE_ALI.test(q) || Q.length === 1)) return { ...respAli(ent.n), sug: ["¿Cuánta proteína necesito?", "¿Qué macros debo seguir?", "¿Cómo pierdo grasa?"] };
    } catch (e) {}
  }
  return r;
};

// ───────── Capa conversacional: temporizador, cambios de ejercicio, comparaciones, gramos, listas por músculo,
// preguntas de seguimiento («¿y en casa?», «¿y cuánta grasa tiene?») y varias preguntas en un mismo mensaje ─────────
const GRP = [["pecho", /\b(pecho|pectoral)/], ["espalda", /\b(espalda|dorsal)/], ["hombro", /\b(hombro|deltoide)/], ["brazo", /\b(brazo|bicep|tricep)/], ["glúteo", /\b(gluteo|culo|trasero|pompi)/], ["core", /\b(abdomen|abdominal|abs|core|tableta|barriga|oblicuo|six ?pack)/], ["pierna", /\b(pierna|cuadricep|isquio|muslo|gemelo)/], ["cardio", /\b(cardio|aerobic)/]];
const PLC = [["home", /\b(casa|sin material|sin pesas|habitacion|salon)/], ["park", /\b(parque|calistenia|aire libre)/], ["gym", /\b(gimnasio|gym|maquina|polea)/]];
const PLN = { gym: "en el gimnasio", home: "en casa", park: "en el parque" };
const CCTX = { ent: null, g: null, gr: 0, n: 0, en: -9 };
const grupoDe = (q) => (GRP.find(([, r]) => r.test(q)) || [])[0];
const lugarDe = (q) => (PLC.find(([, r]) => r.test(q)) || [])[0];
const capi = (s) => s[0].toUpperCase() + s.slice(1);
const cerrarChat = () => { const c = $("#cp"); c && c.classList.remove("open"); };
// ejercicio de TU rutina que nombras («cambia el press banca» → Press banca con barra)
// con una sola palabra («cambia las sentadillas») vale si solo hay uno; si hay varios, devuelve { multi } para preguntar cuál
function enRutina(Q) {
  let best = null; const debil = [];
  (U.routine || []).forEach((d, di) => d.ex.forEach((e, j) => {
    const T = toks(e.n), H = T.filter((t) => Q.some((w) => casa(w, t))), m = H.length;
    if (m && (m >= Math.min(2, T.length)) && (!best || m > best.m || (m === best.m && di === D))) best = { di, j, n: e.n, m };
    else if (m && T.some((t) => t.length >= 4 && Q.includes(t))) debil.push({ di, j, n: e.n, m }); // sin aproximaciones: «sentado» ≠ «sentadilla»
  }));
  if (best || !debil.length) return best;
  const hoy = debil.filter((x) => x.di === D), P = (hoy.length ? hoy : debil).filter((x, i, a) => a.findIndex((y) => y.n === x.n) === i);
  return P.length === 1 ? P[0] : { multi: P.slice(0, 6) };
}
function hacerCambio(di, j, a) {
  const x = U.routine[di] && U.routine[di].ex[j]; if (!x) return;
  const o = x.n; x.n = a; x.g = GI[a] || x.g; sv(); app(); toast(`⇄ ${o} → ${a}`);
}
function altDe(n, g, k = 5) {
  const w = (U.p && U.p.where) || "gym", pool = (G[g] && G[g][w]) || [], my = animOf({ n, g }), en = new Set(U.routine.flatMap((d) => d.ex.map((x) => x.n)));
  return pool.filter((x) => x !== n && !en.has(x)).sort((a, b) => (animOf({ n: b, g }) == my) - (animOf({ n: a, g }) == my)).slice(0, k);
}
function respCambio(r, ent) {
  if (r && r.multi) {
    const dia = (x) => (x.di !== D ? " · " + String(U.routine[x.di].t).split(" · ")[0] : "");
    return { t: "Tienes varios parecidos en tu rutina. ¿Cuál quieres cambiar?", acts: r.multi.map((x) => ["⇄ " + x.n + dia(x), () => { CCTX.ent = { tipo: "ej", n: x.n }; CCTX.en = CCTX.n; return respCambio(x); }]), sug: ["¿Qué me toca hoy?"] };
  }
  if (!r) {
    const g = GI[ent.n], alt = altDe(ent.n, g);
    return { t: `**${ent.n}** no está en tu rutina ahora mismo. Si buscas algo parecido:\n\n${alt.map((a) => "• " + a).join("\n")}`, sug: ["¿Cómo cambio un ejercicio por otro?", "¿Qué me toca hoy?"] };
  }
  const e = U.routine[r.di].ex[r.j], g = e.g in G ? e.g : GI[e.n] || "pierna", alt = altDe(e.n, g);
  return {
    t: `Vale, cambiamos **${e.n}** (${U.routine[r.di].t}). Estos hacen un movimiento parecido; toca uno y lo cambio al momento, manteniendo tus series y repeticiones:`,
    acts: [...alt.map((a) => ["⇄ " + a, () => hacerCambio(r.di, r.j, a)]), ["🔎 Ver todos y buscar", () => { D = r.di; cerrarChat(); app(); swapPick(r.j); }]],
    sug: ["¿Cuántas series hago por músculo?"],
  };
}
function respLista(g, w) {
  w = w || (U.p && U.p.where) || "gym";
  const L = (G[g] && G[g][w]) || [], d = U.routine[D] || U.routine[0], hoy = new Set(d ? d.ex.map((e) => e.n) : []), top = L.slice(0, 8);
  return {
    t: `**${capi(g)} ${PLN[w]}**: tengo ${L.length} ejercicios. Los más completos:\n\n${top.map((n) => "• " + n + " · " + String(pat({ n, g })[1]).toLowerCase()).join("\n")}\n\nPregúntame por cualquiera y te explico la técnica. ¿Añado alguno a tu día de hoy?`,
    acts: d ? top.filter((n) => !hoy.has(n)).slice(0, 3).map((n) => ["➕ " + n, () => { d.ex.push(g == "cardio" ? { n, g, s: 1, r: "15-20 min" } : { n, g, s: 3, r: "8-12" }); sv(); app(); toast("➕ " + n); }]) : [],
    sug: Object.keys(PLN).filter((x) => x != w).map((x) => "¿Y " + PLN[x] + "?").concat(["¿Cuántas series hago por músculo?"]),
  };
}
function respAliG(n, gr) {
  const N = NUT[n], f = gr / 100, k = Math.round((ING[n] || 0) * f);
  return { t: `**${gr} g de ${n}** (en crudo o escurrido)\n\n🔥 ${k} kcal\n🥩 ${cf1(N[0] * f)} g proteína\n🍞 ${cf1(N[1] * f)} g hidratos\n🥑 ${cf1(N[2] * f)} g grasa\n🌾 ${cf1(N[3] * f)} g fibra`, sug: ["¿Cuánta proteína necesito?", "¿Cuántas calorías debo comer?"] };
}
// todos los alimentos nombrados, quitando los que están contenidos en otro más concreto («aceite» dentro de «aceite de oliva»)
function alisEn(Q) {
  if (!ENTS) entIndex();
  const f = ENTS.filter((e) => e.tipo === "ali" && e.T.every((t) => Q.some((w) => casa(w, t))));
  return f.filter((a) => !f.some((b) => b !== a && b.T.length > a.T.length && a.T.every((t) => b.T.includes(t)))).map((e) => e.n);
}
function respCompara(A, q) {
  const NN = [["proteína", 0, /prote/], ["hidratos", 1, /hidrato|carbo/], ["grasa", 2, /grasa/], ["fibra", 3, /fibra/], ["calorías", "k", /caloria|kcal|engorda|ligero/]];
  const val = (n, i) => (i === "k" ? ING[n] || 0 : NUT[n][i]);
  const pide = NN.find((x) => x[2].test(q)) || NN[0];
  const fila = (n) => `• **${capi(n)}**: ${Math.round(ING[n] || 0)} kcal · ${cf1(NUT[n][0])} g prot · ${cf1(NUT[n][1])} g hidr · ${cf1(NUT[n][2])} g grasa`;
  const ord = [...A].sort((a, b) => val(b, pide[1]) - val(a, pide[1])), mn = /menos|ligero|engorda/.test(q);
  const g = mn ? ord[ord.length - 1] : ord[0];
  return { t: `Por cada 100 g:\n\n${A.map(fila).join("\n")}\n\n👉 ${mn ? "Menos" : "Más"} ${pide[0]}: **${g}** (${pide[1] === "k" ? Math.round(val(g, "k")) + " kcal" : cf1(val(g, pide[1])) + " g"}).`, sug: ["¿Cuánta proteína necesito?", "¿Qué macros debo seguir?"] };
}
function respTimer(txt) {
  const m = txt.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(segundos?|seg|s|minutos?|min|m)\b/);
  if (m) {
    const s = Math.round(parseFloat(m[1].replace(",", ".")) * (/^m/.test(m[2]) ? 60 : 1));
    if (s > 0 && s <= 3600) { rest(s); return { t: `⏱ Temporizador en marcha: **${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}**. Lo ves arriba; suena al terminar y puedes sumar o restar 15 s.`, sug: ["¿Cuánto descanso entre series?"] }; }
  }
  return { t: "¿Cuánto tiempo pongo?", acts: [60, 90, 120, 180].map((s) => ["⏱ " + (s < 120 ? s + " s" : s / 60 + " min"), () => rest(s)]), sug: ["¿Cuánto descanso entre series?"] };
}
const NOSE = /^Lo siento, eso no/;
function coachUno(txt, solo) {
  const q = nrm(txt), Q = toks(txt), ent0 = entBuscar(Q), seguir = CCTX.n - CCTX.en <= 4;
  const ent = entComida(txt, ent0);
  // 1 · varias preguntas en un mensaje
  if (!solo) {
    const parts = txt.split(/(?<=\?)\s+/).map((x) => x.trim()).filter((x) => toks(x).length && x.length > 3);
    if (parts.length >= 2) {
      const R = parts.slice(0, 3).map((p) => [p, coachUno(p, true)]).filter(([, r]) => !NOSE.test(r.t));
      if (R.length >= 2) return { t: R.map(([p, r]) => `**${p.replace(/^¿|\?$/g, "").replace(/^\w/, (c) => c.toUpperCase())}**\n${r.t}`).join("\n\n"), sug: R[R.length - 1][1].sug, acts: R.flatMap(([, r]) => r.acts || []), links: R.flatMap(([, r]) => r.links || []) };
    }
  }
  // 2 · temporizador
  if (/\b(temporizador|cronometro|timer|cuenta atras)\b/.test(q) && !/\bcomo\b|\bfunciona|\bdonde\b|\bque es\b/.test(q)) return respTimer(txt);
  // «pon 2 minutos de descanso», «avísame en 90 segundos»
  if (/\d\s*(s|seg|segundos?|min|minutos?)\b/.test(q) && /^(pon|ponme|activa|empieza|inicia|arranca|cuenta|avisame|descanso de)\b/.test(q.replace(/^[¿¡\s]+/, ""))) return respTimer(txt);
  // 3 · cambiar un ejercicio («cambia el press banca», «cambia las sentadillas por zancadas»)
  if (/\b(cambi|sustitu|reemplaz|quit|en vez de|alternativ|no puedo hacer|no me gusta|me molesta|otro ejercicio)/.test(q)) {
    const pm = txt.match(/\s(?:por|con)\s+(?:(?:un|una|unos|unas|el|la|los|las|otro|otra)\s+)?([^?!.]{3,})$/i);
    const r = enRutina(pm ? toks(txt.slice(0, pm.index)) : Q);
    if (r && !r.multi && pm) {
      const e2 = entBuscar(toks(pm[1]));
      if (e2 && e2.tipo === "ej" && e2.n !== r.n) { const o = r.n; hacerCambio(r.di, r.j, e2.n); CCTX.ent = { tipo: "ej", n: e2.n }; CCTX.en = CCTX.n; return { t: `Hecho: ⇄ **${o}** → **${e2.n}** (${U.routine[r.di].t}). Mantengo tus series y repeticiones.`, sug: ["¿Cómo hago " + e2.n.toLowerCase() + "?", "¿Qué me toca hoy?"] }; }
    }
    if (r) { if (!r.multi) { CCTX.ent = { tipo: "ej", n: r.n }; CCTX.en = CCTX.n; } return respCambio(r); }
    if (ent && ent.tipo === "ej") return respCambio(null, ent);
    if (!ent && seguir && CCTX.ent && CCTX.ent.tipo === "ej" && Q.length <= 4) return respCambio(enRutina(toks(CCTX.ent.n)), CCTX.ent);
  }
  // 4 · comparar alimentos
  const A = alisEn(Q);
  if (A.length >= 2 && /\b(o|vs|versus|mas|menos|mejor|compar|diferencia|entre)\b/.test(q)) { CCTX.ent = null; CCTX.gr = 0; CCTX.en = CCTX.n; return respCompara(A.slice(0, 4), q); }
  // 5 · cantidades: «200 g de pollo»
  const gm = txt.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(kg|kilos?|g|gr|grs|gramos?)\b/), gr = gm ? Math.round(parseFloat(gm[1].replace(",", ".")) * (/^k/.test(gm[2]) ? 1000 : 1)) : 0;
  const aliG = A[0] || (seguir && CCTX.ent && CCTX.ent.tipo === "ali" ? CCTX.ent.n : null);
  if (gr > 0 && gr <= 5000 && aliG) { CCTX.ent = ENTS.find((e) => e.n === aliG); CCTX.en = CCTX.n; CCTX.gr = gr; return respAliG(aliG, gr); }
  // 6 · ejercicios por músculo y lugar
  const g = grupoDe(q), w = lugarDe(q);
  if (g && (!ent || ent.tipo !== "ej") && /\b(ejercicio|rutina|entren|trabaj|ejercit|fortalec|muscul|dame|recomiend|que hago|como (saco|marco|fortalezco)|para)/.test(q)) {
    const kb = kbBuscar(txt)[0], lista = /\b(ejercicios? (de|para)|rutina (de|para)|dame|recomiend|que ejercicios|lista)/.test(q);
    if (lista || !kb || kb.s < .6) { CCTX.g = g; CCTX.en = CCTX.n; CCTX.ent = null; CCTX.gr = 0; return respLista(g, w); }
  }
  // 6b · «¿cómo se hacen los fondos?»: familia de ejercicios sin nombre completo → el más básico de esa familia
  if (!ent && /\b(como (se )?(hace|hacen|hago|realiza)|tecnica (de|del|para)|que (es|son) (el|la|los|las))\b/.test(q)) {
    const h = entCabeza(Q);
    if (h) { CCTX.ent = h; CCTX.en = CCTX.n; CCTX.g = null; CCTX.gr = 0; return { ...respEj(h.n), sug: ["¿Cuántas series hago por músculo?", "¿Cuánto descanso entre series?", "¿Cómo progreso?"] }; }
  }
  // 7 · seguimiento sin nombrar de nuevo la cosa
  const corta = Q.length <= 4 || /^(y|e|pues|vale y|y si|y el|y la|y en)\b/.test(q);
  if (!ent && seguir && corta) {
    const kb = kbBuscar(txt)[0], E0 = CCTX.ent, NUTQ = /prote|caloria|kcal|hidrato|carbo|grasa|fibra|macro/;
    // «¿y en casa?» tras hablar de un músculo, «¿y de grasa?» tras un alimento: el contexto manda
    const yy = /^(y|e|pues|vale y)\b/.test(q), reciente = CCTX.n - CCTX.en <= 2;
    if (w && CCTX.g && (yy || Q.length <= 1)) return respLista(CCTX.g, w);
    if (E0 && E0.tipo === "ali" && reciente && NUTQ.test(q) && (yy || (Q.length <= 2 && Q.every((t) => NUTQ.test(t))))) {
      const NI = [[/prote/, 0, "proteína"], [/hidrato|carbo/, 1, "hidratos"], [/grasa/, 2, "grasa"], [/fibra/, 3, "fibra"]].find(([r]) => r.test(q)), f = (CCTX.gr || 100) / 100;
      const r = CCTX.gr ? respAliG(E0.n, CCTX.gr) : { ...respAli(E0.n), sug: ["¿Cuánta proteína necesito?", "¿Qué macros debo seguir?"] };
      return NI ? { ...r, t: `👉 ${capi(E0.n)}: **${cf1(NUT[E0.n][NI[1]] * f)} g de ${NI[2]}** en ${CCTX.gr || 100} g.\n\n` + r.t } : r;
    }
    if (!kb || kb.s < .55) {
      if (w && CCTX.g) return respLista(CCTX.g, w);
      const E = CCTX.ent;
      if (E && E.tipo === "ali" && (QUIERE_ALI.test(q) || /fibra/.test(q))) return { ...respAli(E.n), sug: ["¿Cuánta proteína necesito?", "¿Qué macros debo seguir?"] };
      if (E && E.tipo === "plato" && /receta|como se hace|paso|ingrediente|caloria|kcal|macro|lleva|prepar/.test(q)) return { ...respPlato(E.n), sug: ["¿Qué es el meal prep?"] };
      if (E && E.tipo === "ej" && (w || /alternativ|parecid|otro|casa|parque|sustitu/.test(q))) return respCambio(enRutina(toks(E.n)), E);
      if (E && E.tipo === "ej" && (yy || Q.length <= 2) && /serie|repeticion|reps|peso|tecnica|como se hace|musculo|video/.test(q)) return { ...respEj(E.n), sug: ["¿Cuánto descanso entre series?", "¿Cómo progreso?"] };
    }
  }
  // 8 · motor normal (base de preguntas + fichas de ejercicios, platos y alimentos)
  const r = _coach2(txt);
  if (ent) { CCTX.ent = ent; CCTX.en = CCTX.n; CCTX.g = null; CCTX.gr = 0; }
  else if (g) { CCTX.g = g; CCTX.en = CCTX.n; }
  return r;
}
const _coach2 = coachResponde;
coachResponde = function (txt) {
  let r;
  try { r = coachUno(txt); } catch (e) { console.warn("coach", e); r = _coach2(txt); }
  CCTX.n++;
  return r;
};
// botones de acción dentro del chat (cambiar ejercicio, añadir, temporizador)
function chAct(i, k) {
  const m = CH[i], a = m && m.acts && m.acts[k];
  if (!a || typeof a[1] != "function") return;
  m.acts = null; m.hecho = a[0];
  try { const r = a[1](); if (r && r.t) CH.push({ r: "a", ...r }); } catch (e) { console.warn(e); }
  rc();
}
