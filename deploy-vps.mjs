import { execSync } from "child_process";

const VPS = "Hostinger-VPS";
const REMOTE = "/var/www/bolao";
const PM2_NAME = "bolao-api";
const GITHUB_REMOTE = "origin";
const GITHUB_BRANCH = "main";

function run(cmd, opts = {}) {
  console.log(`\n→ ${cmd}`);
  execSync(cmd, { stdio: "inherit", ...opts });
}

function tryRun(cmd, label, opts = {}) {
  try {
    run(cmd, opts);
  } catch (e) {
    console.warn(`⚠️  ${label} falhou (não crítico): ${e.message}`);
  }
}

// 1. Push para o GitHub
console.log("📦 Enviando código para o GitHub...");
tryRun(`git add -A`, "git add");
tryRun(`git diff --cached --quiet || git commit -m "chore: deploy automático $(date '+%Y-%m-%d %H:%M')"`, "git commit");
tryRun(`git push ${GITHUB_REMOTE} ${GITHUB_BRANCH}`, "git push");

// 2. Build da aplicação
console.log("\n🔨 Build (base path = /)...");
run("npm run build", { env: { ...process.env, VITE_BASE_PATH: "/" } });

// 3. Envio para a VPS
console.log("\n📤 Enviando arquivos para a VPS...");
run(`scp -r dist ${VPS}:${REMOTE}/`);
run(`scp -r public ${VPS}:${REMOTE}/`);
run(`scp package.json ${VPS}:${REMOTE}/`);

// 4. Reinício do PM2
console.log("\n🔄 Reiniciando PM2...");
run(`ssh ${VPS} "cd ${REMOTE} && npm install --omit=dev --silent && pm2 restart ${PM2_NAME} && pm2 save"`);

console.log("\n✅ Deploy concluído! https://bolao.esolucoesia.com");
