import { chromium } from 'playwright';

const b = await chromium.launch({ headless: true });
const p = await b.newPage();
await p.setViewportSize({ width: 390, height: 844 });

// Intercept login API to log request/response
p.on('request', req => {
  if (req.url().includes('/api/login')) console.log('API REQ:', req.method(), req.postData());
});
p.on('response', async res => {
  if (res.url().includes('/api/login')) {
    const body = await res.text().catch(() => '?');
    console.log('API RES:', res.status(), body.slice(0, 200));
  }
});
p.on('console', msg => console.log('BROWSER:', msg.text().slice(0, 120)));

// Pre-set localStorage before page loads
await p.addInitScript(() => {
  localStorage.setItem('bolao_saved_code', '6551');
});

await p.goto('http://localhost:3000/bolao/');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(500);

// Check what localStorage and input have
const initState = await p.evaluate(() => ({
  savedCode: localStorage.getItem('bolao_saved_code'),
  inputValue: document.querySelector('input[inputmode="numeric"]')?.value || 'NOT FOUND'
}));
console.log('Init state:', JSON.stringify(initState));

// Click submit
await p.locator('button[type="submit"]').click();

// Wait for either navigation or API response
await p.waitForTimeout(3000);

// Check state after submit
const afterState = await p.evaluate(() => ({
  user: localStorage.getItem('bolao_2026_user'),
  savedCode: localStorage.getItem('bolao_saved_code'),
  bodySnippet: document.body.innerText.slice(0, 100)
}));
console.log('After state:', JSON.stringify(afterState));

await p.screenshot({ path: 'C:/Temp/after_login.png', fullPage: false });

// If logged in, take dashboard screenshot
if (afterState.user) {
  console.log('LOGIN SUCCESS');
  await p.screenshot({ path: 'C:/Temp/dashboard.png', fullPage: true });

  // Navigate to Palpites
  await p.locator('text=Palpites').click();
  await p.waitForTimeout(1000);
  await p.screenshot({ path: 'C:/Temp/palpites_todos.png', fullPage: false });

  // Click Grupo C
  await p.locator('button').filter({ hasText: 'Grupo C' }).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'C:/Temp/palpites_grupoC.png', fullPage: false });
  console.log('Grupo C screenshot saved');

  // Click Grupo D
  await p.locator('button').filter({ hasText: 'Grupo D' }).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'C:/Temp/palpites_grupoD.png', fullPage: false });
  console.log('Grupo D screenshot saved');
} else {
  console.log('LOGIN FAILED - still on login page');
  // Try direct API call + page.evaluate to set state
  const loginResult = await p.evaluate(async () => {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessCode: '6551' })
    });
    return { status: res.status, data: await res.json() };
  });
  console.log('Direct fetch result:', JSON.stringify(loginResult).slice(0, 300));
}

await b.close();
