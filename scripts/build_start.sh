#!/bin/bash

# =====================================================
# AMOR APP - Script de Build y Start (Producción)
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

print_error() {
    echo -e "${RED}✗${NC} $1"
}

echo "🩷 Amor App - Build de Producción"
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    print_error "Node.js no está instalado"
    exit 1
fi

# Verificar .env.local
if [ ! -f .env.local ]; then
    print_error "Archivo .env.local no encontrado"
    exit 1
fi

# Verificar dependencias
if [ ! -d node_modules ]; then
    echo "Instalando dependencias..."
    npm install
fi

# Build
echo "📦 Construyendo aplicación..."
npm run build

if [ $? -eq 0 ]; then
    print_status "Build completado exitosamente"
else
    print_error "Error en el build"
    exit 1
fi

echo ""
echo "🚀 Iniciando servidor de producción..."
echo "   URL: http://localhost:3000"
echo ""
echo "Presiona Ctrl+C para detener"
echo ""

npm run start
