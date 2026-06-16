import { execSync } from "child_process";

const VPS = "Hostinger-VPS";
const REMOTE = "/var/www/bolao";
const PM2_NAME = "bolao-api";

function run(cmd, opts = {}) {
  console.log(`\n→ ${cmd}`);
  execSync(cmd, { stdio: "inherit", ...opts });
}

console.log("🔨 Build (base path = /)...");
run("npm run build", { env: { ...process.env, VITE_BASE_PATH: "/" } });

console.log("\n📤 Enviando arquivos para a VPS...");
run(`scp -r dist ${VPS}:${REMOTE}/`);
run(`scp -r public ${VPS}:${REMOTE}/`);
run(`scp package.json ${VPS}:${REMOTE}/`);

console.log("\n🔄 Reiniciando PM2...");
run(`ssh ${VPS} "cd ${REMOTE} && npm install --omit=dev --silent && pm2 restart ${PM2_NAME} && pm2 save"`);

console.log("\n✅ Deploy concluído! https://bolao.esolucoesia.com");
