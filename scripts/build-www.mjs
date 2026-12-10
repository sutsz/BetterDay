// 把網頁需要的檔案複製到 www/，Capacitor 會把 www/ 打包進 App。
// 網頁版（GitHub Pages）仍然直接用專案根目錄的 index.html。
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const out = 'www';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['index.html', 'privacy.html', 'stamps', 'fonts', 'apple-touch-icon.png', 'icon-512.png']) cpSync(f, `${out}/${f}`, { recursive: true });
console.log('www/ ready');
