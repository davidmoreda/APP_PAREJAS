#!/bin/bash

# =====================================================
# AMOR APP - Script de Bootstrap para WSL (Ubuntu)
# =====================================================

set -e

echo "🩷 Amor App - Configurando entorno WSL..."
echo ""

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para imprimir mensajes
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}!${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Verificar que estamos en WSL o Linux
if [[ ! -f /etc/os-release ]]; then
    print_error "Este script está diseñado para Linux/WSL"
    exit 1
fi

echo "1️⃣ Actualizando paquetes del sistema..."
sudo apt-get update -qq

# Instalar curl si no existe
if ! command -v curl &> /dev/null; then
    echo "   Instalando curl..."
    sudo apt-get install -y curl
fi

# Instalar Node.js LTS usando nvm
echo ""
echo "2️⃣ Verificando Node.js..."

if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    print_status "Node.js ya instalado: $NODE_VERSION"

    # Verificar versión mínima (18)
    MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | cut -d'v' -f2)
    if [ "$MAJOR_VERSION" -lt 18 ]; then
        print_warning "Se recomienda Node.js 18 o superior"
    fi
else
    echo "   Instalando Node.js LTS..."

    # Instalar nvm si no existe
    if [ ! -d "$HOME/.nvm" ]; then
        curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
        export NVM_DIR="$HOME/.nvm"
        [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
    fi

    # Cargar nvm
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

    # Instalar Node LTS
    nvm install --lts
    nvm use --lts

    print_status "Node.js instalado: $(node --version)"
fi

# Verificar npm
echo ""
echo "3️⃣ Verificando npm..."
if command -v npm &> /dev/null; then
    print_status "npm instalado: $(npm --version)"
else
    print_error "npm no encontrado. Por favor, reinstala Node.js"
    exit 1
fi

# Ir al directorio del proyecto
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

echo ""
echo "4️⃣ Instalando dependencias del proyecto..."
npm install

# Verificar .env.local
echo ""
echo "5️⃣ Verificando configuración..."
if [ ! -f .env.local ]; then
    print_warning "Archivo .env.local no encontrado"
    echo ""
    echo "   Crea el archivo .env.local con:"
    echo "   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co"
    echo "   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key"
    echo ""
    cp .env.example .env.local
    print_status "Creado .env.local desde .env.example (edítalo con tus valores)"
else
    print_status "Archivo .env.local encontrado"
fi

echo ""
echo "=====================================================
print_status "¡Bootstrap completado!"
echo ""
echo "Próximos pasos:"
echo "  1. Configura Supabase (ver README.md)"
echo "  2. Edita .env.local con tus credenciales"
echo "  3. Ejecuta: npm run dev"
echo ""
echo "🩷 ¡Disfruta de Amor App!"
echo "====================================================="
