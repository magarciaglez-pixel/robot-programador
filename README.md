# Pasos de Código 👣

Juego gratuito de **pensamiento computacional** para Infantil y primeros cursos de Primaria, creado para el programa Código Escuela 4.0.
Nico tiene que llegar a su destino, y el alumnado lo programa con tres bloques: **avanzar**, **girar a la izquierda** y **girar a la derecha**.

Funciona sin Internet, no tiene anuncios, no pide permisos y no recoge datos del alumnado.

## 📲 Descargar el APK
Entra en **Releases** (columna derecha de esta página), abre la última versión y descarga **PasosDeCodigo.apk**.
Cada vez que se cambia el código, GitHub compila un APK nuevo automáticamente (pestaña *Actions*).

**Instalar:** copia el APK a la tableta y ábrelo. La primera vez, Android pedirá permitir «instalar apps de origen desconocido».
Funciona en Android 5.0 o superior.

## 🎮 Modos y niveles
| Modo | Qué se trabaja | Niveles |
|---|---|---|
| **Bloques · Aprendiz** | Secuencias cortas, de 2 a 7 bloques, con 0 a 3 giros | 8 por escenario |
| **Bloques · Intermedio** | Secuencias largas, de 6 a 13 bloques, en tableros de 6×6 | 8 por escenario |
| **Encuentra el error · Aprendiz** | Depurar un programa con 1 bloque equivocado | 8 por escenario |
| **Encuentra el error · Avanzado** | Depurar un programa con 2 bloques equivocados | 8 por escenario |

Hay 3 escenarios (🐄 Granja, 🏙️ Ciudad, 🥕 Huerto), así que el juego tiene **96 niveles**. Cada nivel es siempre el mismo en todas las tabletas: se puede decir «haced el nivel 4 de la Granja».

**Cómo se juega**
- Arrastra los bloques a la zona naranja, o tócalos para añadirlos. Para quitar un bloque, arrástralo fuera.
- Al pulsar ▶, cada bloque se pone amarillo mientras se ejecuta y verde cuando ha terminado. Si Nico se choca, el bloque se pone rojo.
- Para cambiar un bloque, tócalo y después toca el bloque correcto de la izquierda. La 🗑 borra el bloque seleccionado.
- 💡 **Pista:** muestra las huellas del camino o señala el bloque erróneo. Si se usa, el nivel da como máximo 2 estrellas.
- Estrellas: 3 si sale a la primera sin pista, 2 si sale en 3 intentos o menos, y 1 en los demás casos. Al superar un nivel se abre el siguiente.

**Opciones de la portada**
- 🔊 Voz: lee las misiones y los mensajes en voz alta, así que sirve también para quien aún no lee.
- 👩‍🏫 Modo docente: abre todos los niveles.
- ↺ Borrar progreso: deja la tableta lista para otro grupo.

## 🧑‍🏫 Guía didáctica rápida
1. **Objetivo pedagógico:** secuenciación, lateralidad (girar a la izquierda o a la derecha desde el punto de vista de Nico), diseño de algoritmos y depuración de errores.
2. **Materiales:** una tableta por pareja y, para empezar, una cuadrícula en el suelo hecha con cinta de carrocero.
3. **Propuesta:**
   - *Desenchufada:* un alumno hace de Nico en la cuadrícula del suelo y otro le da órdenes con tarjetas de flechas. Es muy importante practicar que «girar» no mueve de casilla.
   - *En la tableta:* por parejas, una persona programa y la otra verbaliza («avanza, avanza, gira a la derecha…»). Cambian de rol en cada nivel.
   - *Asamblea:* «¿Dónde se chocó Nico? ¿Qué bloque cambiaste?»
4. **Evaluación:** las estrellas sirven como evidencia rápida. Una rúbrica sencilla puede valorar si el alumno *planifica antes de ejecutar*, *localiza el bloque erróneo* y *explica su solución*.
5. **Inclusión:** voz en todas las misiones, botones grandes, sin límite de tiempo, pistas visuales y errores que no penalizan. En el suelo, el alumnado puede girar su propio cuerpo para decidir cada giro.

## 🛠️ Para quien quiera modificarlo
- El juego está en `app/src/main/assets/www/`: `index.html`, `style.css` y `game.js`. Se puede abrir `index.html` en cualquier navegador para probarlo.
- La app Android es `app/src/main/java/es/codigoescuela/pasos/MainActivity.java`: muestra el juego y le da voz y guardado.
- En `game.js`: `MODES` define la dificultad (longitud, giros, obstáculos y huecos), `HOSTS` define las misiones de cada escenario y `SCENES` los colores.
