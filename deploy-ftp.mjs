import * as ftp from "basic-ftp";
import * as dotenv from "dotenv";
import { execSync } from "child_process";
import * as path from "path";
import * as fs from "fs";

dotenv.config({ path: ".env.deploy" });

async function deploy() {
    const client = new ftp.Client();
    client.ftp.verbose = true;

    const config = {
        host: process.env.FTP_HOST,
        user: process.env.FTP_USER,
        password: process.env.FTP_PASS,
        secure: false // Hostinger geralmente usa FTP padrão ou explícito. Ajuste se necessário.
    };

    if (!config.host || !config.user || !config.password) {
        console.error("❌ Erro: Credenciais FTP ausentes no arquivo .env.deploy");
        process.exit(1);
    }

    try {
        console.log("🚀 Iniciando Build...");
        execSync("npm run build", { stdio: "inherit" });

        console.log("📡 Conectando ao servidor FTP...");
        await client.access(config);

        console.log("📍 Raiz do FTP: " + (await client.pwd()));

        // NAVEGAÇÃO CIRÚRGICA usando FTP_REMOTE_PATH do .env.deploy
        const remotePath = process.env.FTP_REMOTE_PATH || "/public_html/bolao";
        console.log(`📂 Navegando para: ${remotePath}`);
        await client.ensureDir(remotePath);
        console.log("📍 Diretório atual: " + (await client.pwd()));

        console.log("📍 Diretório Final de Destino: " + (await client.pwd()));


        // LIMPEZA DE SEGURANÇA (Apagar pastas com nomes errados das tentativas anteriores)
        console.log("🧹 Limpando diretório /bolao para novo deploy...");
        const items = await client.list();
        for (const item of items) {
            if (item.isDirectory) {
                console.log(`🗑️ Removendo pasta antiga: ${item.name}`);
                await client.removeDir(item.name).catch(() => {});
            } else {
                await client.remove(item.name).catch(() => {});
            }
        }

        console.log("📤 Enviando arquivos novos...");
        await client.uploadFromDir("dist", "dist");
        await client.uploadFromDir("public", "public");
        await client.uploadFrom("package.json", "package.json");

        console.log("🔍 Verificação Final (Conteúdo de /public_html/bolao):");
        const list = await client.list(".");
        console.table(list.map(f => ({ name: f.name, type: f.type === 1 ? 'File' : 'Dir', size: f.size })));

        console.log("✅ Deploy cirúrgico concluído com sucesso!");
    } catch (err) {
        console.error("❌ Erro durante o deploy:", err);
    } finally {
        client.close();
    }
}

deploy();
