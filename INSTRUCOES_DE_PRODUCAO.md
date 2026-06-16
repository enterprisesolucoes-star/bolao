# Guia de Implantação e Produção - Bolão Copa do Mundo 2026

Este documento orienta a hospedagem do sistema de Bolão em sua conta compartilhada da **Hostinger** sob o caminho `esolucoesia.com/bolao` utilizando o suporte integrado de **PWA (Progressive Web App)** e **MySQL**.

---

## 1. Do que você precisa (Pré-requisitos)
1. Plano de Hospedagem Hostinger com suporte a **Node.js** (Hostinger possui suporte oficial a aplicações Node.js no hPanel).
2. Banco de dados MySQL criado (você informou que já o criou).
3. Usuário, senha e nome do banco de dados MySQL anotados.

---

## 2. Configurações de Variáveis de Ambiente no Hostinger hPanel

No painel de controle da Hostinger (hPanel), dentro da seção de gerenciamento da sua aplicação Node.js, configure as seguintes **Variáveis de Ambiente (Environment Variables)**:

*   `MYSQL_HOST`: Geralmente `localhost` ou o IP/Hostname do servidor MySQL fornecido pelo painel.
*   `MYSQL_USER`: O usuário do banco MySQL que você criou.
*   `MYSQL_PASSWORD`: A senha desse usuário MySQL.
*   `MYSQL_DATABASE`: O nome do banco de dados MySQL criado.
*   `MYSQL_PORT`: `3306` (padrão).
*   `NODE_ENV`: `production`
*   `SMTP_HOST`: Host do servidor SMTP de e-mails (Ex: `smtp.hostinger.com`).
*   `SMTP_PORT`: Porta segura do SMTP (Ex: `465` ou `587`).
*   `SMTP_USER`: Seu e-mail de envio.
*   `SMTP_PASS`: A senha do seu e-mail de envio.
*   `SMTP_FROM`: De qual e-mail sairá as notificações.

---

## 3. Passo a Passo do Build e Apontamento

### Passo 1: Preparar os Arquivos localmente
Execute em seu terminal no computador:
```bash
npm run build
```
Esse comando compilará o front-end na pasta `/dist` aplicando a subpasta base `/bolao/` e gerará o servidor Node.js otimizado em `dist/server.cjs`.

### Passo 2: Copiar arquivos para a Hostinger
Você deve mover os seguintes arquivos para o diretório configurado da sua aplicação Node.js na Hostinger utilizando o **Gerenciador de Arquivos** ou **FTP**:
- Toda a pasta `/dist`
- `/package.json`
- `/public`

### Passo 3: Configurar o arquivo Startup File da Hostinger
No assistente de aplicações Node.js da Hostinger, defina:
-   **Nome do arquivo de inicialização (Startup File):** `dist/server.cjs`
-   **Caminho do aplicativo:** `public_html/bolao`

### Passo 4: Instalar as dependências na Hostinger
Clique no botão **Instalar dependências** (ou "npm install" no botão correspondente do painel da Hostinger para carregar o express, mysql2, nodemailer etc).

Pronto! Ao iniciar o servidor pelo assistente da Hostinger, o próprio back-end irá:
1. Detectar as tabelas MySQL em branco.
2. Criar de forma totalmente automática as tabelas (`teams`, `matches`, `users`, `bets`, `email_logs`).
3. Popular a lista oficial de 48 Seleções e todos os jogos da Copa de 2026 automagicamente.

---

## 4. Funcionamento do PWA (Instalação no Celular)

Configuramos o suporte a PWA para que seus participantes possam instalar o bolão como se fosse um aplicativo nativo diretamente pela barra de endereços:

1.  **Manifesto (`manifest.json`):** Configurado para responder de forma nativa a `/bolao/`, definindo cores de tema, ícones responsivos (`icon-192.png`, `icon-512.png`) e orientação de tela em pé (`portrait`).
2.  **Service Worker (`sw.js`):** Implementado com estratégia híbrida inteligente:
    *   **Cache-First** para casca estática, garantindo inicialização veloz do aplicativo.
    *   **Network-First** para APIs, garantindo que o placar e palpites em tempo real venham sempre atualizados quando conectados ao 4G/Wi-Fi, e caiam para o cache de forma transparente caso fiquem sem conexão temporariamente.
