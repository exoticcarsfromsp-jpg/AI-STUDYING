# FORJA — Entrena, come y progresa

Web app de gimnasio y nutrición: HTML, CSS y JavaScript sin compilación, lista para publicar en Netlify.
Está construida sobre la versión original de FORJA y conserva sus cuentas (Supabase), el modo invitado, el coach IA, el análisis de fotos de comida, el calendario, los suplementos y el formato de los datos guardados.

## Novedades

- **Alta en 5 pasos** (sobre ti, objetivo, entreno, comida y tu plan). FORJA elige el estilo de rutina más adecuado y explica por qué. Calcula kcal, macros y agua con tu peso, altura, edad, actividad diaria y días de entreno.
- **628 ejercicios**, cada uno con enlaces a vídeo de técnica, errores comunes, vídeo corto, ficha de MuscleWiki, guía paso a paso e imágenes. **27 estilos de rutina** (nuevos: torso/pierna/full body, superseries antagonistas, powerbuilding, recomposición, abdomen y core, fuerza para corredores, exprés y mayores de 50).
- **⇄ Cambiar ejercicio**: en cada ejercicio de la rutina, el botón «⇄ Cambiar ejercicio» abre un buscador con todos los ejercicios (primero los que hacen el mismo movimiento y los de tu lugar de entreno, filtros por grupo muscular) y tú eliges por cuál cambiarlo; se mantienen tus series y repeticiones.
- **Temporizadores en la rutina**: descanso entre series con anillo de progreso, ±15 s, pitido en los últimos 3 s y vibración; en los isométricos (plancha, hollow…) primero cuenta el tiempo de la serie y luego el descanso.
- **Músculos que se hinchan** al contraerse en el visor 3D, además de encenderse.
- **Mapa muscular nuevo** con 15 zonas, manos y pies, y **9 rangos**: Bronce, Hierro, Plata, Oro, Platino, Diamante, Esmeralda, Campeón y Simétrico.
- **Sin levitar**: el cuerpo se apoya de verdad en el banco, el asiento o el suelo. Antes de cada ejercicio se mide la malla real (espalda, glúteos, pies) y se ajusta la altura para que toque el apoyo sin atravesarlo; los pies quedan planos en el suelo en el press de banca, el asiento de las máquinas se coloca bajo los glúteos y el respaldo de la prensa y el banco del hip thrust van donde está la espalda.
- **Ejercicios en 3D profesional**: un atleta musculado esculpido músculo a músculo (mismas zonas que la figura de rangos) hace cada ejercicio sobre el esqueleto del Xbot, con los músculos trabajados encendiéndose en cada repetición, surcos entre músculos, botón 🏅 para ver tus rangos pintados en el cuerpo, controles de velocidad y vista, y accesorios recomendados.
- **Calentamiento a medida**: cada día genera su calentamiento según los grupos que entrenas, el lugar (gimnasio, casa o parque) y tu edad: activación general, movilidad específica que rota entre días y series de aproximación calculadas con tu último peso. Modo guiado con temporizador, vibración y animación 3D de cada ejercicio.
- **Motor de animación realista**: un esqueleto de 51 articulaciones (tres vértebras, cuello, clavículas, 30 falanges…) con IK de brazos y piernas para que las manos no suelten la barra y los pies no patinen, tempo real de gimnasio (bajada lenta, subida rápida), series con fatiga y descanso, respiración, dedos que cierran el puño, carrera con captura de movimiento real y trayectoria de la barra.
- **Dieta al gramo**: valores BEDCA/USDA por 100 g y kcal según el etiquetado europeo. Las raciones del día se ajustan gramo a gramo para cuadrar kcal, proteína, hidratos y grasa (normalmente a menos de un 2 %). Si con raciones razonables no se llega, se añade un "extra" marcado.
- **Foto real de cada plato** (Flickr, licencias Creative Commons con uso comercial; autor y enlace en cada foto).
- **"Cocínalo tú" paso a paso**: un cocinero 3D hace cada acción de verdad (mete las patatas en la olla con agua, las saca con la espumadera, da la vuelta a la carne con pinzas, corta con el cuchillo, bate, hornea, emplata). Cada paso trae los gramos exactos (y litros de agua, sal y cucharadas), el fuego, cuándo está listo, consejos para que salga mejor y un temporizador que suena y vibra al terminar; puedes llevar varios a la vez. Eliges el **punto de cocción** (carne poco hecha / al punto / hecha / muy hecha, pescado, huevo pasado por agua / mollet / duro, pasta al dente, arroz, patata, verdura) y los tiempos se recalculan. Cada escena muestra exactamente lo que dice el texto (el alimento y la cantidad que nombra, el utensilio, el fuego y el orden de la receta): la carne primero reposa entera con un reloj de arena y luego se corta para ver el punto, con la costra del color de cada carne. Alimentos con forma real y cocinero con gorro, chaqueta cruzada y delantal.
- **Coach FORJA sin IA**: chat gratuito con 275 respuestas preparadas sobre entrenamiento, técnica, lesiones, nutrición, suplementos, cocina, motivación y uso de la app, y además fichas de los 628 ejercicios (técnica, músculos según el movimiento real, series para ti y vídeo), de las 178 recetas (ingredientes y macros) y de los 91 alimentos (kcal y macros por 100 g). Entiende la pregunta aunque esté mal escrita o dicha de otra forma; si no está seguro te propone las más parecidas, y si es algo que no sabe (o médico) te lo dice. Algunas respuestas usan tus datos: calorías, proteína, agua, IMC, rango y el entreno de hoy. Además entiende conversación: «cambia las sentadillas» (si hay varias te pregunta cuál y te da botones con alternativas), «cambia el press banca por fondos» (lo cambia directamente), «pon 2 minutos de descanso» (arranca el temporizador), «ejercicios de pecho» → «¿y en casa?», «200 g de arroz», «aguacate o nueces, ¿cuál engorda menos?», varias preguntas en un mismo mensaje y «pechuga a la plancha» (comida) frente a «plancha» (ejercicio).
- **Compra**: cada ingrediente y la lista semanal enlazan a Mercadona, Lidl, Carrefour, Dia, Alcampo, Condis, Eroski, El Corte Inglés, Consum, bonÀrea y Amazon. La lista se puede copiar o enviar por WhatsApp.
- **Agua exacta**: 35 ml por kg + 600 ml los días de entreno, con botones de vaso, lata y botella.
- **5 idiomas**: español, inglés, catalán, francés y portugués (botón 🌍 arriba o en Perfil → Ajustes). Toda la interfaz, los platos, los ingredientes y los pasos de cocina están traducidos.
- **Cuentas que siempre funcionan**: si el servidor de Supabase no responde, las cuentas se crean en el propio dispositivo (contraseña cifrada con PBKDF2) en vez de fallar con "Load failed". Los datos se pueden exportar e importar desde Perfil.
- **10 programas por semanas** (iniciación, hipertrofia, fuerza, PHUL, definición, glúteo, calistenia, exprés, vuelta tras un parón y estilo Arnold) con fases, series y repeticiones que cambian cada semana.
- **Más dietas**: omnívora, mediterránea, alta en proteína, vegetariana, vegana, baja en hidratos, ayuno 16:8, económica y sin gluten, con 178 recetas.
- **Gimnasio 3D**: suelo de caucho, espejo, rack de mancuernas, cámara automática y contador de repeticiones.
- **Diseño de escritorio** con barra lateral, y tema claro, oscuro o automático.
- **Nueva paleta** (tinta + brasa naranja + azul eléctrico), con modo claro automático.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html`, `config.js` | Página y configuración pública de Supabase |
| `css/forja.css` | Estilos y paleta |
| `js/datos.js` | Catálogo de ejercicios, estilos de rutina y menús |
| `js/nutricion.js` | Tabla nutricional, ajuste de raciones, agua, supermercados |
| `js/cuerpo.js`, `js/cuerpo-datos.js` | Rangos y mapa muscular |
| `js/cocina.js` | Generador de pasos del modo cocina |
| `js/fotos.js`, `assets/img/comidas/` | Fotos de los platos y sus créditos |
| `js/programas.js` | Programas por semanas |
| `js/i18n.js`, `js/i18n-datos.js` | Idiomas y diccionario de traducciones |
| `js/forja.js` | La aplicación |
| `supabase/schema.sql`, `supabase/functions/ai/` | Base de datos y función del coach IA |
| `js/three/humano.js`, `assets/3d/Xbot.glb` | Visor 3D de ejercicios |
| `js/three/atleta.js`, `assets/3d/atleta.bin` | Cuerpo de atleta (malla esculpida por zonas musculares, enganchada al esqueleto) |
| `js/calentamiento.js` | Calentamiento personalizado y modo guiado |
| `js/three/cocina.js`, `js/three/cocinero.js` | Cocina 3D y cocinero animado |
| `js/three/escenas.js`, `js/three/comida.js` | Escenas de cada paso de cocina y formas de los alimentos |
| `js/coach.js` | Coach sin IA: base de preguntas, buscador y capa de conversación (cambios, temporizador, comparaciones, seguimiento) |

## Probar en local

```bash
python3 -m http.server 8000
```

Después abre http://localhost:8000.

## Activar las cuentas en la nube y el coach IA

El proyecto de Supabase de `config.js` ya no responde, así que las cuentas se guardan en cada dispositivo. Para tener sincronización entre dispositivos:

1. Crea un proyecto en supabase.com.
2. En el editor SQL, ejecuta `supabase/schema.sql`.
3. Despliega la función `supabase/functions/ai` y añade el secreto `ANTHROPIC_API_KEY`.
4. Pon la URL y la clave pública (anon) del proyecto en `config.js`.

## Créditos

- Modelo 3D Xbot: ejemplos de three.js (Mixamo).
- Geometría del mapa muscular: react-body-highlighter (licencia MIT).
- Fotos: autores de Flickr indicados en cada imagen.
