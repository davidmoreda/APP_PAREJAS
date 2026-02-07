# 🩷 Amor App - PWA para Parejas

Una aplicación web progresiva (PWA) diseñada para parejas. Guarda recuerdos, completa misiones juntos y registra vuestro mood diario.

## Funcionalidades

- **Recuerdos y Fotos**: Crea cápsulas del tiempo con fotos, vota y crea rankings
- **Misiones**: Completa desafíos románticos, de viaje, friki o del hogar
- **Mood Diario**: Registra tu estado de ánimo y ve el de tu pareja
- **Modo Regalo**: Sorprende a tu pareja con un passcode secreto

## Stack Tecnológico

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **UI**: shadcn/ui + Radix UI
- **Backend**: Supabase (Auth + PostgreSQL + Storage)
- **Estado**: Zustand

## Requisitos Previos

- Node.js 18+ (LTS recomendado)
- Cuenta gratuita en [Supabase](https://supabase.com)
- WSL/Ubuntu o Linux

---

## Configuración Paso a Paso

### 1. Configurar Supabase

#### 1.1 Crear Proyecto
1. Ve a [supabase.com](https://supabase.com) y crea una cuenta gratuita
2. Crea un nuevo proyecto (elige una región cercana)
3. Guarda la **URL** y la **anon key** del proyecto

#### 1.2 Ejecutar Migrations
1. Ve a **SQL Editor** en el panel de Supabase
2. Crea un nuevo query
3. Copia y pega el contenido de `supabase/migrations/001_initial_schema.sql`
4. Ejecuta el query

#### 1.3 Crear Bucket de Storage
1. Ve a **Storage** en el panel
2. Crea un nuevo bucket llamado `couple-photos`
3. **Importante**: Marca la opción "Private bucket" (sin acceso público)

#### 1.4 Políticas de Storage
1. Ve a **SQL Editor** nuevamente
2. Copia y pega el contenido de `supabase/migrations/002_storage_policies.sql`
3. Ejecuta el query

#### 1.5 Habilitar Auth por Email
1. Ve a **Authentication** > **Providers**
2. Asegúrate de que "Email" está habilitado
3. Opcional: Deshabilita "Confirm email" para desarrollo rápido

---

### 2. Configurar el Proyecto Local (WSL/Ubuntu)

#### Opción A: Script Automático
```bash
# Clonar o descargar el repositorio
cd /ruta/a/amor-app

# Ejecutar bootstrap (instala Node.js si es necesario)
./scripts/wsl_bootstrap.sh
```

#### Opción B: Manual
```bash
# 1. Instalar Node.js LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. Clonar repositorio
cd /ruta/a/amor-app

# 3. Instalar dependencias
npm install
```

---

### 3. Configurar Variables de Entorno

Crea el archivo `.env.local` en la raíz del proyecto:

```bash
# Copiar ejemplo
cp .env.example .env.local

# Editar con tus valores
nano .env.local
```

Contenido del archivo:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Dónde encontrar las credenciales**: En Supabase, ve a Settings > API

---

### 4. Ejecutar la Aplicación

#### Modo Desarrollo
```bash
# Con script
./scripts/dev.sh

# O directamente
npm run dev
```

La app estará disponible en: http://localhost:3000

#### Modo Producción
```bash
# Con script
./scripts/build_start.sh

# O directamente
npm run build
npm run start
```

---

## Deployment (Vercel - Gratis)

### 1. Preparar Repositorio
```bash
# Inicializar git
git init
git add .
git commit -m "Initial commit"

# Crear repo en GitHub y subir
git remote add origin https://github.com/tu-usuario/amor-app.git
git push -u origin main
```

### 2. Desplegar en Vercel
1. Ve a [vercel.com](https://vercel.com) y conecta tu cuenta de GitHub
2. Importa el repositorio
3. Añade las variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Despliega

### 3. Configurar Dominio Personalizado (Opcional)
En Vercel puedes añadir un dominio personalizado gratuito.

---

## Uso de la Aplicación

### Emparejamiento
1. Regístrate con tu email
2. Comparte tu código de 6 caracteres con tu pareja
3. Tu pareja introduce el código para conectarse

### Recuerdos
- Crea recuerdos con título, nota, fecha y ubicación
- Sube hasta 10 fotos por recuerdo
- Vota fotos (1-5 estrellas) y marca favoritas
- Crea cápsulas del tiempo con fecha de apertura

### Misiones
- Completa misiones predefinidas o crea las tuyas
- Modos: Solo yo, Solo pareja, Cooperativa
- Las misiones coop requieren confirmación de ambos

### Mood Diario
- Registra tu mood (0-5) y nivel de energía
- Indica qué necesitas hoy
- Ve el mood de tu pareja lado a lado
- Consulta estadísticas de 7 y 30 días

### Modo Regalo
- El creador de la pareja puede activar el modo regalo
- Define un passcode secreto (4-6 dígitos)
- Tu pareja verá una pantalla de desbloqueo

---

## Estructura del Proyecto

```
amor-app/
├── src/
│   ├── app/                    # Rutas de Next.js
│   │   ├── (auth)/             # Login y registro
│   │   ├── (protected)/        # App principal
│   │   └── regalo/             # Modo regalo
│   ├── components/             # Componentes React
│   │   └── ui/                 # shadcn/ui
│   ├── hooks/                  # Custom hooks
│   └── lib/                    # Utilidades
│       ├── supabase/           # Cliente Supabase
│       ├── store.ts            # Estado global
│       └── types.ts            # Tipos TypeScript
├── supabase/
│   └── migrations/             # SQL para Supabase
├── scripts/                    # Scripts de automatización
└── public/                     # Assets estáticos
```

---

## Solución de Problemas

### Error: "Invalid login credentials"
- Verifica que el email y contraseña son correctos
- Revisa que "Confirm email" esté deshabilitado en desarrollo

### Error: "Permission denied" en Storage
- Verifica que ejecutaste `002_storage_policies.sql`
- Asegúrate de que el bucket se llama exactamente `couple-photos`

### La app no carga datos
- Verifica las variables de entorno
- Revisa la consola del navegador para errores
- Comprueba que ejecutaste todas las migrations

### Problemas con RLS
- Asegúrate de que el usuario tiene `couple_id` asignado
- Verifica los policies en Supabase > Authentication > Policies

---

## Licencia

MIT - Hecho con 🩷 para parejas

---

## Contribuir

¡Las contribuciones son bienvenidas! Por favor, abre un issue primero para discutir los cambios.
