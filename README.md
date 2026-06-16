# Bolão Copa 2026

Sistema de bolão para a Copa do Mundo de 2026 com palpites em tempo real, ranking automático e suporte a PWA (instalação no celular). Sincroniza resultados oficiais via ESPN API.

**Produção:** https://bolao.esolucoesia.com

---

## Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **Backend:** Express.js (Node.js) servido via `dist/server.cjs`
- **Banco de dados:** JSON local (`server_db.json`) com fallback para MySQL
- **Sincronização:** ESPN API — partidas e placares atualizados a cada 5 minutos
- **PWA:** Service Worker com cache-first para assets e network-only para APIs
- **Notificações:** WhatsApp via Evolution API + e-mail via SMTP

---

## Desenvolvimento local

### Pré-requisitos

- Node.js 18+
- Chave SSH configurada para `Hostinger-VPS` (apenas para deploy)

### Instalação

```bash
npm install
```

### Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```bash
cp .env.example .env
```

| Variável | Descrição |
|---|---|
| `EVOLUTION_API_URL` | URL da instância Evolution API (WhatsApp) |
| `EVOLUTION_API_KEY` | Chave de autenticação da Evolution API |
| `EVOLUTION_INSTANCE` | Nome da instância WhatsApp |
| `SMTP_HOST` | Servidor SMTP para e-mails |
| `SMTP_PORT` | Porta SMTP (587 ou 465) |
| `SMTP_USER` | E-mail de envio |
| `SMTP_PASS` | Senha do e-mail |
| `SMTP_FROM` | Remetente dos e-mails |
| `PORT` | Porta do servidor (padrão: `3000`) |

Para MySQL (opcional — se ausente usa JSON local):

| Variável | Descrição |
|---|---|
| `MYSQL_HOST` | Host do banco |
| `MYSQL_USER` | Usuário |
| `MYSQL_PASSWORD` | Senha |
| `MYSQL_DATABASE` | Nome do banco |
| `MYSQL_PORT` | Porta (padrão: `3306`) |

### Rodando em desenvolvimento

```bash
npm run dev
```

Acesse: http://localhost:3000/bolao/

O servidor em dev usa Vite em modo middleware (HMR ativo). O banco de dados é carregado de `server_db.json` e sincronizado com a ESPN API ao iniciar.

---

## Build

```bash
npm run build
```

Gera:
- `dist/` — frontend React (assets, index.html, service worker)
- `dist/server.cjs` — servidor Express compilado para Node.js

### Testar o build localmente

```bash
NODE_ENV=production node dist/server.cjs
```

Acesse: http://localhost:3000/bolao/

---

## Deploy

### VPS via SSH + PM2 (recomendado)

```bash
npm run deploy
```

O script executa automaticamente:
1. `git push origin main` — atualiza o GitHub
2. `npm run build` — gera os arquivos de produção
3. `scp` — envia `dist/`, `public/` e `package.json` para a VPS
4. `pm2 restart bolao-api` — reinicia o servidor na VPS

Requer a entrada `Hostinger-VPS` configurada em `~/.ssh/config`:

```
Host Hostinger-VPS
  HostName <IP_DA_VPS>
  User root
  IdentityFile ~/.ssh/id_rsa
```

### FTP Hostinger (alternativo)

```bash
npm run deploy-ftp
```

Faz build e envia os arquivos via FTP usando as credenciais do arquivo `.env.deploy` (não versionado).

---

## Estrutura do projeto

```
bolao/
├── src/
│   ├── App.tsx                  # Roteamento principal e login
│   ├── components/
│   │   ├── Leaderboard.tsx      # Dashboard e estatísticas da copa
│   │   ├── BettingSheet.tsx     # Tela de palpites com filtro por grupo
│   │   ├── Ranking.tsx          # Ranking de participantes
│   │   ├── ScoreboardOperator.tsx # Painel admin
│   │   ├── ChampionPick.tsx     # Seleção do campeão (1ª vez)
│   │   ├── PixPayment.tsx       # Confirmação de pagamento
│   │   ├── LayoutFrame.tsx      # Layout base
│   │   ├── TeamFlag.tsx         # Componente de bandeira
│   │   └── ReloadPrompt.tsx     # Prompt de atualização PWA
│   ├── store/useStore.ts        # Estado global (Zustand)
│   ├── mysql_db.ts              # Integração MySQL (opcional)
│   └── types.ts                 # Tipos TypeScript
├── server.ts                    # Servidor Express + APIs + sync ESPN
├── public/                      # Ícones PWA
├── deploy-vps.mjs               # Script de deploy VPS (com git push)
├── deploy-ftp.mjs               # Script de deploy FTP
├── vite.config.ts               # Configuração Vite + PWA
├── server_db.json               # Banco local — NÃO versionado (.gitignore)
└── .env                         # Credenciais — NÃO versionado (.gitignore)
```

---

## Arquivos não versionados

| Arquivo | Motivo |
|---|---|
| `server_db.json` | Contém dados de usuários e códigos de acesso |
| `.env` | Credenciais SMTP e WhatsApp |
| `.env.deploy` | Credenciais FTP |
| `dist/` | Gerado pelo build |
| `*.zip` | Artifacts de deploy |

---

## Funcionalidades

- **Login** por código de 4 dígitos enviado via WhatsApp
- **Palpites** com seleção de vencedor + placar exato para todos os 104 jogos
- **Pontuação:** 3 pts por vencedor correto + 2 pts bônus pelo placar exato
- **Ranking** em tempo real com histórico de acertos
- **Palpite do campeão** obrigatório na primeira entrada
- **Filtro por grupo** (A–L) na tela de palpites
- **Painel admin** para atualizar placares manualmente
- **PWA** — instalável no celular como app nativo
- **Sync ESPN** — atualiza placares ao vivo a cada 60s durante os jogos
