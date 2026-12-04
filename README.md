# FORJA — Entrena, come y progresa

Web app de gimnasio y nutrición: HTML, CSS y JavaScript sin compilación, lista para publicar en Netlify.
Está construida sobre la versión original de FORJA y conserva sus cuentas (Supabase), el modo invitado, el coach IA, el análisis de fotos de comida, el calendario, los suplementos y el formato de los datos guardados.

## Novedades

- **Alta en 5 pasos** (sobre ti, objetivo, entreno, comida y tu plan). FORJA elige el estilo de rutina más adecuado y explica por qué. Calcula kcal, macros y agua con tu peso, altura, edad, actividad diaria y días de entreno.
- **564 ejercicios**, cada uno con enlaces a vídeo de técnica, errores comunes, vídeo corto, ficha de MuscleWiki, guía paso a paso e imágenes, y **alternativas** para cambiarlo con un toque si no tienes la máquina. **19 estilos de rutina** (nuevos: fuerza en básicos, PHUL, brazos y hombros, espalda sana, atlético y tonificación).
- **Músculos que se hinchan** al contraerse en el visor 3D, además de encenderse.
- **Mapa muscular nuevo** con 15 zonas, manos y pies, y **9 rangos**: Bronce, Hierro, Plata, Oro, Platino, Diamante, Esmeralda, Campeón y Simétrico.
- **Ejercicios en 3D profesional**: un atleta musculado esculpido músculo a músculo (mismas zonas que la figura de rangos) hace cada ejercicio sobre el esqueleto del Xbot, con los músculos trabajados encendiéndose en cada repetición, surcos entre músculos, botón 🏅 para ver tus rangos pintados en el cuerpo, controles de velocidad y vista, y accesorios recomendados.
- **Calentamiento a medida**: cada día genera su calentamiento según los grupos que entrenas, el lugar (gimnasio, casa o parque) y tu edad: activación general, movilidad específica que rota entre días y series de aproximación calculadas con tu último peso. Modo guiado con temporizador, vibración y animación 3D de cada ejercicio.
- **Motor de animación realista**: un esqueleto de 51 articulaciones (tres vértebras, cuello, clavículas, 30 falanges…) con IK de brazos y piernas para que las manos no suelten la barra y los pies no patinen, tempo real de gimnasio (bajada lenta, subida rápida), series con fatiga y descanso, respiración, dedos que cierran el puño, carrera con captura de movimiento real y trayectoria de la barra.
- **Dieta al gramo**: valores BEDCA/USDA por 100 g y kcal según el etiquetado europeo. Las raciones del día se ajustan gramo a gramo para cuadrar kcal, proteína, hidratos y grasa (normalmente a menos de un 2 %). Si con raciones razonables no se llega, se añade un "extra" marcado.
- **Foto real de cada plato** (Flickr, licencias Creative Commons con uso comercial; autor y enlace en cada foto).
- **"Cocínalo tú" paso a paso**: un cocinero 3D hace cada acción de verdad (mete las patatas en la olla con agua, las saca con la espumadera, da la vuelta a la carne con pinzas, corta con el cuchillo, bate, hornea, emplata). Cada paso trae los gramos exactos (y litros de agua, sal y cucharadas), el fuego, cuándo está listo, consejos para que salga mejor y un temporizador que suena y vibra al terminar; puedes llevar varios a la vez. Eliges el **punto de cocción** (carne poco hecha / al punto / hecha / muy hecha, pescado, huevo pasado por agua / mollet / duro, pasta al dente, arroz, patata, verdura) y los tiempos se recalculan.
- **Coach FORJA sin IA**: chat gratuito con unas 250 respuestas preparadas sobre entrenamiento, técnica, lesiones, nutrición, suplementos, cocina, motivación y uso de la app, y además fichas de los 564 ejercicios (técnica, músculos, series para ti y vídeo), de las 178 recetas (ingredientes y macros) y de los 91 alimentos (kcal y macros por 100 g). Entiende la pregunta aunque esté mal escrita o dicha de otra forma; si no está seguro te propone las más parecidas, y si es algo que no sabe (o médico) te lo dice. Algunas respuestas usan tus datos: calorías, proteína, agua, IMC, rango y el entreno de hoy.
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
| `js/coach.js` | Coach sin IA: base de preguntas y buscador |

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
