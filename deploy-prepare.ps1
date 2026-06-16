# Script de Preparação de Deploy para Hostinger
# Este script automatiza o build e a criação do pacote ZIP para upload.

Write-Host "--- Iniciando Preparação do Deploy (Bolão Copa 2026) ---" -ForegroundColor Cyan

# 1. Limpar pastas anteriores
if (Test-Path "dist") {
    Write-Host "Limpando pasta dist..."
    Remove-Item -Recurse -Force "dist"
}
if (Test-Path "bolao-deploy.zip") {
    Write-Host "Removendo pacote anterior..."
    Remove-Item "bolao-deploy.zip"
}

# 2. Executar Build
Write-Host "Executando build do Frontend e Backend..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "Erro no build! Abortando." -ForegroundColor Red
    exit $LASTEXITCODE
}

# 3. Criar pacote ZIP
Write-Host "Criando pacote bolao-deploy.zip..." -ForegroundColor Yellow
# Arquivos necessários: dist/, public/, package.json
# Nota: node_modules não deve ser incluído (será instalado via hPanel)

$filesToInclude = @("dist", "public", "package.json")
Compress-Archive -Path $filesToInclude -DestinationPath "bolao-deploy.zip" -Force

Write-Host "--- Pronto! ---" -ForegroundColor Green
Write-Host "Agora basta subir o arquivo 'bolao-deploy.zip' para a pasta public_html/bolao na Hostinger."
Write-Host "Lembre-se de configurar as Variáveis de Ambiente no hPanel conforme INSTRUCOES_DE_PRODUCAO.md."
