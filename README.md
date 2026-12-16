# Mi Armario · outfit-planner

Portal personal para decidir **qué ponerse cada día según el clima de tu ciudad**, usando la ropa y el calzado que
realmente tienes. Minimalista, con letra grande y botones amplios. Se instala en el móvil como una app (PWA).

## Qué hace

- **Hoy**: el clima de tu ciudad y un outfit propuesto con tus prendas. Si no te convence, pulsa «Otra opción». Con
  «Me lo pongo» queda guardado y no se repetirá en los próximos días.
- **Armario**: haz una foto a cada prenda; el fondo se quita automáticamente **en el propio teléfono**. Si la AI está
  configurada, rellena sola el tipo, color, abrigo, ocasiones y nombre (puedes revisarlos y cambiarlos); para eso se
  envía una copia pequeña de la foto a Azure OpenAI, y se puede desactivar con el interruptor «Rellenar los datos con
  AI».
- **Viajes**: elige ciudad y fechas, y obtén un outfit por día y la lista de la maleta. Si el viaje es en más de
  16 días, se usa el clima del año pasado como referencia (marcado como «aproximado»).
- Varias personas pueden usarla, cada una con su propia cuenta y armario (correo + contraseña, o Google / Microsoft).

El motor de outfits funciona con reglas (sin IA): sensación térmica → nivel de abrigo, lluvia → prendas
impermeables, viento, diferencia mañana/tarde → capas, ocasión (casual, trabajo, formal, deporte), combinación de
colores y evita repetir lo que te pusiste hace poco. Ver `src/lib/outfit-engine.ts`.

## Tecnología

Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Auth, Postgres, Storage) · Open-Meteo (clima, gratis y sin API
key) · `@imgly/background-removal` (quitar fondo en el navegador) · Azure OpenAI (opcional) · Vercel.

## Puesta en marcha

### 1. Supabase (una sola vez)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. Abre **SQL Editor** y ejecuta, en orden, cada archivo de [`supabase/migrations/`](supabase/migrations/)
   (`0001_init.sql`, `0002_oauth_display_name.sql`, …): pega su contenido y pulsa **Run**. Crean las tablas, la
   seguridad por usuario (RLS) y el bucket privado `wardrobe` para las fotos.
3. En **Authentication → URL Configuration**:
   - **Site URL**: la dirección de la app (p. ej. `https://mi-armario.vercel.app`, o `http://localhost:3000` en local).
   - **Redirect URLs**: añade `http://localhost:3000/auth/callback` y `https://TU-DOMINIO/auth/callback`.
4. (Opcional) En **Authentication → Sign In / Providers → Email** puedes desactivar *Confirm email* si no quieres que
   haya que confirmar el correo al registrarse.
5. En **Project Settings → API Keys** copia la *Project URL* y la *publishable key*.

### Entrar con Google o Microsoft (opcional)

Los botones «Continuar con Google» y «Continuar con Microsoft» aparecen solos en cuanto el proveedor está activado en
Supabase (**Authentication → Sign In / Providers**). En ambos casos la *callback URL* que piden es
`https://TU-PROYECTO.supabase.co/auth/v1/callback`.

- **Google**: en [Google Cloud Console](https://console.cloud.google.com/apis/credentials) configura la pantalla de
  consentimiento y crea un *OAuth client ID* de tipo *Web application*, con esa callback URL en *Authorized redirect
  URIs*. Pega el *Client ID* y el *Client secret* en el proveedor **Google** de Supabase.
- **Microsoft** (Outlook, Hotmail y cuentas de trabajo): en Azure Portal → **App registrations → New registration**,
  elige *Accounts in any organizational directory and personal Microsoft accounts* y añade esa callback URL como
  *Redirect URI* de tipo *Web*. Crea un *client secret* (**Certificates & secrets**) y pega el *Application (client)
  ID* y el *valor* del secreto en el proveedor **Azure** de Supabase.

### AI para reconocer prendas (opcional)

Con un recurso de [Azure OpenAI](https://portal.azure.com) y un *deployment* de un modelo con visión (p. ej.
`gpt-4o` o `gpt-4o-mini`), añade a `.env.local` (y a Vercel):

```bash
AZURE_OPENAI_ENDPOINT=https://TU-RECURSO.openai.azure.com
AZURE_OPENAI_KEY=...            # solo en el servidor, nunca con prefijo NEXT_PUBLIC_
AZURE_DEPLOYMENT=gpt-4o
AZURE_API_VERSION=2024-10-21
```

Sin estas variables la app funciona igual y los datos se rellenan a mano. Cada foto se analiza con `detail: low`
(una fracción de centavo) y hay un límite de 60 análisis por hora y persona.

### 2. En local

```bash
cp .env.example .env.local   # y pega la URL y la clave
npm install
npm run dev                  # http://localhost:3000
```

Si faltan las variables de entorno, la app muestra la página `/configuracion` con estos pasos.

### 3. Publicar en Vercel

1. Importa el repositorio en [vercel.com/new](https://vercel.com/new).
2. Añade las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (y las de Azure si usas
   la AI).
3. Despliega y añade el dominio de Vercel en *Site URL* / *Redirect URLs* de Supabase (paso 1.3).

### Instalar en el móvil

- **iPhone (Safari)**: botón Compartir → «Añadir a pantalla de inicio».
- **Android (Chrome)**: menú ⋮ → «Instalar aplicación».

## Notas

- La primera vez que se quita el fondo de una foto se descarga un modelo (~40 MB) que luego queda en caché. Se puede
  desactivar con el interruptor «Quitar el fondo automáticamente».
- Las fotos se guardan en un bucket privado; solo su dueña puede verlas (URLs firmadas temporales).

## Scripts

| Comando             | Qué hace                         |
| ------------------- | -------------------------------- |
| `npm run dev`       | Servidor de desarrollo           |
| `npm run build`     | Compilación de producción        |
| `npm test`          | Tests del motor de outfits y AI  |
| `npm run lint`      | ESLint                           |
| `npm run typecheck` | Comprobación de tipos TypeScript |

## Ideas para más adelante

- Estilista con AI: chat «¿qué me pongo?» y explicación de cada outfit.
- Historial de outfits y favoritos.
