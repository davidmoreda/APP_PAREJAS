#!/bin/bash

# =====================================================
# AMOR APP - Script de Desarrollo
# =====================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}!${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

echo "🩷 Amor App - Iniciando modo desarrollo..."
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    print_error "Node.js no está instalado"
    echo "Ejecuta primero: ./scripts/wsl_bootstrap.sh"
    exit 1
fi

print_status "Node.js: $(node --version)"

# Verificar .env.local
if [ ! -f .env.local ]; then
    print_error "Archivo .env.local no encontrado"
    echo ""
    echo "Crea .env.local con tus credenciales de Supabase:"
    echo "  NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co"
    echo "  NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key"
    exit 1
fi

# Verificar que las variables están configuradas
if grep -q "tu-proyecto" .env.local; then
    print_warning "¡Configura tus credenciales en .env.local!"
    echo "Las credenciales actuales son de ejemplo."
    echo ""
fi

# Verificar dependencias
if [ ! -d node_modules ]; then
    echo "Instalando dependencias..."
    npm install
fi

print_status "Dependencias OK"

# Iniciar servidor de desarrollo
echo ""
echo "🚀 Iniciando servidor de desarrollo..."
echo "   URL: http://localhost:3000"
echo ""
echo "Presiona Ctrl+C para detener"
echo ""

npm run dev
