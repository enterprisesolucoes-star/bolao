# Regras do Projeto - Bolão Copa 2026

## Fluxo de Desenvolvimento e Deploy
1. **Sempre** execute o deploy após qualquer alteração significativa no código ou build.
2. O comando padrão para deploy é `npm run deploy`.
3. Este comando executa automaticamente o `build` e a sincronização via FTP com a Hostinger.

## Configurações de Ambiente
- Credenciais de produção: Devem ser configuradas no hPanel da Hostinger (Variáveis de Ambiente).
- Credenciais de Deploy: Localizadas no arquivo `.env.deploy` (não versionado).

## PWA e Frontend
- A tipografia padrão é **Plus Jakarta Sans**.
- O PWA é gerenciado pelo `vite-plugin-pwa`.
- Nunca remova o componente `<ReloadPrompt />` do `App.tsx`, pois ele é essencial para atualizações de versão.
