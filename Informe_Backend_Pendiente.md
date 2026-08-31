# Informe: qué falta del lado del backend (TRI-ESC)

Recopilación de todo lo identificado a lo largo de este proyecto —
no solo lo de Desarrollo/Calidad/Ampliación. Verificado contra el
código real que se ha compartido (API hasta la v23, SPs entregados).
Ordenado por prioridad.

---

## 1. SEGURIDAD — prioridad alta

### 1.1 Varios controladores quedaron sin `[Authorize]`

Revisando la versión más reciente (v23), el estado real es:

| Controlador | ¿Protegido? |
|---|---|
| AsignacionController | ✅ Sí |
| TicketController | ✅ Sí |
| ActividadController | ✅ Sí |
| EtapaController | ✅ Sí |
| **AmpliacionController** | ❌ **No** |
| **BitacoraController** | ❌ **No** |
| **RolController** | ❌ **No** |
| **UsuarioController** (`ObtenerUsuarios`, `ActualizarUsuario`) | ❌ **No** |
| EstadoController | No (correcto: es un catálogo que se necesita antes de loguearse) |

**Por qué importa, en orden de gravedad:**
- `PUT /Usuario/ActualizarUsuario` sin protección significa que
  **cualquiera que conozca la URL puede modificar los datos de
  cualquier usuario sin haber iniciado sesión** — nombre, correo,
  rol, estado. Es el hallazgo más serio de este informe.
- `GET /Usuario/ObtenerUsuarios` sin protección expone nombres,
  correos y roles de todo el personal sin necesidad de sesión.
- `Ampliacion` y `Bitacora` sin protección permiten registrar horas/
  ampliaciones sin sesión.
- `Rol` sin protección es menor (es un catálogo), pero llama la
  atención que en versiones anteriores sí la tenía y se perdió.

**Recomendación:** agregar `[Authorize]` a nivel de clase en los 4
controladores marcados, dejando `[AllowAnonymous]` únicamente en
`AutenticarLocal` (como ya está) y en `Ping`/`EstadoController` si
corresponde que sigan siendo públicos.

### 1.2 El login no valida contraseña

`AutenticarLocal` solo recibe un nombre de usuario — no hay ningún
campo de contraseña en el request. Puede ser una decisión de diseño
intencional (login solo con verificación contra Active Directory +
pertenencia a la OU "Tecnologia"), pero vale la pena confirmarlo como
tal con el equipo de seguridad de la empresa, ya que cualquiera que
conozca un nombre de usuario válido de un compañero podría iniciar
sesión como esa persona.

### 1.3 "Solo Administradores" y "Inactivo no puede entrar" solo existen en el front

Dos validaciones que el front ya hace (desde las versiones 1.7.0 y
1.7.5) — pero **ninguna de las dos está reforzada en el backend**:
- `AutenticarLocal` no revisa el Rol del usuario antes de dejarlo
  entrar (el front lo revisa después, ya con la sesión creada).
- `AutenticarLocal` no revisa el Estado (Activo/Inactivo) del usuario
  en la base de datos de TRI-ESC.

Como se explicó en su momento: esto significa que alguien que le
pegue directo a la API (sin pasar por la pantalla de login del front)
se saltaría ambas validaciones sin problema. Para que sean
restricciones de seguridad reales, tienen que quedar dentro de
`AutenticarLocal`, antes de crear la sesión (cookie).

---

## 2. GESTIÓN DE USUARIOS — prioridad media

### 2.1 No existe forma de eliminar o desactivar un usuario

No hay ningún endpoint de tipo `DELETE` para usuarios. El front ya
quitó la opción de "Eliminar" (versión 1.7.5) porque nunca tuvo un
endpoint real detrás — si se necesita esta función, hace falta
construirla desde cero en el backend.

---

## 3. GESTIÓN DE TICKETS — prioridad media

### 3.1 No existe forma de eliminar un ticket

Mismo caso que los usuarios — no hay ningún endpoint para esto.

### 3.2 Cargar un CSV cierra automáticamente los tickets que no vengan en el archivo

No es un bug, pero es un comportamiento importante para tener
presente: `CargarCsv` llama a `CerrarTicketsAusentes`, que marca
como cerrado cualquier ticket que no esté en el archivo subido. Un
CSV parcial (por ejemplo, de prueba) puede cerrar tickets reales sin
querer. Vale la pena que quede documentado para quien vaya a subir
archivos ahí, y quizás valga la pena un aviso de confirmación antes
de subir si el archivo parece mucho más chico que la cantidad de
tickets activos actuales.

---

## 4. ASIGNACIÓN (modelo Senior / Desarrollo / Calidad) — prioridad alta, en curso

Esto ya se viene trabajando activamente; resumen de lo que falta
(detalle completo en `Especificacion_Asignacion_Desarrollo_Calidad.md`,
secciones 6 a 9):

### 4.1 `SPR_GET_TICKETS_ASIGNACION` excluye a Senior del cálculo de estado
El CTE `UltimaAsignacion` tiene `WHERE H.ROL_NID IN (3, 4)`, dejando
fuera a Senior (2). Un ticket con solo Senior asignado sigue
mostrando "Por Asignar". **SQL corregido ya entregado**
(`SPR_GET_TICKETS_ASIGNACION_corregido.sql`), listo para aplicar.

### 4.2 `InsertarAsignacionAsync` reporta éxito aunque no haga nada
Si todos los usuarios de una llamada ya estaban asignados a ese
ticket, la función no inserta ni actualiza nada — pero igual devuelve
`true`. El front ya se defiende de esto (desde la versión 1.8.4,
bloqueando la reescritura de horas ya puestas), pero sería más
robusto que el backend distinga explícitamente "no había nadie nuevo
que agregar" de "se guardó correctamente", en vez de que ambos casos
luzcan igual desde afuera.

### 4.3 `ObtenerDetalleTicket` no distingue Rol ni `idAsignacion` por colaborador
Hoy devuelve un solo `HorasAsignadas` y un solo `IdAsignacion` para
todo el ticket, y la lista de `Colaboradores` no dice a cuál rol
pertenece cada quien. Esto bloquea:
- Que el modal de "Editar" (Asignación de Tickets) pueda separar a
  los colaboradores existentes en Desarrollo/Calidad.
- Que "Ampliar horas" sepa con certeza a cuál `idAsignacion` apuntar
  según la categoría elegida.
- Que "Editar hora" (`EstablecerHorasPrimeraVez`) apunte con
  precisión total a la categoría correcta cuando un ticket ya tiene
  más de una.

Es, con diferencia, el cambio de backend más importante pendiente
para poder cerrar todo este bloque de funcionalidad.

---

## 5. AMPLIACIÓN DE HORAS — prioridad alta, en curso

### 5.1 `RequestGestionarAmpliacion` no tiene campo de categoría
Hoy es `{ horasAmpliadas, observacion, idAsignacion }` — no hay forma
de decirle al backend a cuál categoría (Senior/Desarrollo/Calidad)
corresponde la ampliación. El front ya tiene el selector construido
(versión 1.7.9) pero bloquea el guardado real hasta que este campo
exista. Depende también de resolver el punto 4.3 de arriba, para
poder conseguir el `idAsignacion` correcto de cada categoría.

---

## 6. OBSERVACIONES MENORES

### 6.1 Un origen mal formado en la configuración de CORS
En `Program.cs`, la lista de orígenes permitidos incluye
`"127.0.0.1:5500"` sin el `http://` al principio — un origen mal
formado que probablemente no hace nada (hay otra entrada correcta
con el esquema completo), pero vale la pena limpiarlo.

### 6.2 `SET NOCOUNT ON` — ya resuelto, solo para registro
Se encontró y corrigió en `SPR_UPD_USUARIO` (causaba un falso error
al guardar, aunque el dato sí se guardara). Se revisó explícitamente
que no aparece en ningún otro procedimiento almacenado de los
entregados — no hace falta ninguna acción adicional aquí.

---

## Resumen ejecutivo (para priorizar)

| # | Qué | Prioridad | Bloquea |
|---|---|---|---|
| 1.1 | Agregar `[Authorize]` a Ampliacion/Bitacora/Rol/Usuario | 🔴 Alta (seguridad) | — |
| 1.3 | Validar Rol y Estado dentro de `AutenticarLocal` | 🔴 Alta (seguridad) | — |
| 4.3 | `ObtenerDetalleTicket` con Rol + idAsignacion por colaborador | 🟠 Alta (funcional) | Editar, Ampliación, precisión de Editar Hora |
| 5.1 | Campo de categoría en `RequestGestionarAmpliacion` | 🟠 Alta (funcional) | Guardado real de Ampliación |
| 4.1 | SQL corregido de `SPR_GET_TICKETS_ASIGNACION` | 🟡 Media | Etiqueta correcta del botón Asignar/Editar |
| 2.1 / 3.1 | Endpoints de eliminar usuario/ticket | 🟡 Media | Solo si de verdad se necesita esa función |
| 1.2 | Confirmar si el login sin contraseña es intencional | 🟡 Media | — |
| 3.2 | Documentar/avisar sobre CerrarTicketsAusentes | 🟢 Baja | — |
| 6.1 | Limpiar el origen CORS mal formado | 🟢 Baja | — |
