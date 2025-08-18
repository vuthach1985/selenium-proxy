const express = require('express');
const cors = require('cors');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const path = require('path');
const fs = require('fs');

puppeteer.use(StealthPlugin());

const app = express();
app.use(cors({ origin: '*', methods: ['GET','POST'], allowedHeaders: ['Content-Type'] }));
app.use(express.json());

const browsers = new Map();

// Lấy danh sách proxy từ file proxies.txt
function getProxies() {
  const filePath = path.join(__dirname, 'proxies.txt');
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .map(p => p.trim())
    .filter(p => p);
}

// Giao diện quản lý proxy
app.get('/', async (req, res) => {
  const proxies = getProxies();
  let html = `
    <!DOCTYPE html>
    <html>
    <head><title>Proxy Manager</title></head>
    <body>
    <h1>Danh sách Proxy</h1>
    <table border="1" cellpadding="5" cellspacing="0">
    <tr><th>Proxy</th><th>Trạng thái</th><th>Hành động</th></tr>`;
  proxies.forEach(proxy => {
    const status = browsers.has(proxy) ? "Đang mở" : "Đang tắt";
    html += `<tr>
      <td>${proxy}</td>
      <td>${status}</td>
      <td>
        <button onclick="openProxy('${proxy}')">Mở</button>
        <button onclick="closeProxy('${proxy}')">Tắt</button>
      </td>
    </tr>`;
  });
  html += `</table>
    <script>
      function openProxy(proxy) {
        fetch('/open', {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({proxy})
        }).then(r=>r.text()).then(alert);
      }
      function closeProxy(proxy) {
        fetch('/close', {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({proxy})
        }).then(r=>r.text()).then(alert);
      }
    </script>
    </body></html>`;
  res.send(html);
});

// API mở proxy
app.post('/open', async (req, res) => {
  try {
    const proxy = req.body.proxy;
    if (!proxy) return res.status(400).send('Thiếu proxy');
    if (browsers.has(proxy)) return res.status(400).send('Proxy đã mở rồi');

    const [host, port, user, pass] = proxy.split(':');

    // Tạo folder profile riêng cho proxy
    const profileFolder = encodeURIComponent(host);
    const userDataDirPath = path.join(__dirname, 'userdata', profileFolder);
    if (!fs.existsSync(userDataDirPath)) fs.mkdirSync(userDataDirPath, { recursive: true });

    // Xóa lock file (tránh Chrome báo lỗi profile in use)
    const lockFile = path.join(userDataDirPath, 'SingletonLock');
    if (fs.existsSync(lockFile)) fs.unlinkSync(lockFile);

    const browser = await puppeteer.launch({
      headless: false,
      userDataDir: userDataDirPath,
      args: [
        `--proxy-server=http://${host}:${port}`,
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--start-maximized',
        '--window-size=1920,1080'
      ]
    });

    const page = (await browser.pages())[0];

    // Proxy auth
    if (user && pass) {
      await page.authenticate({ username: user, password: pass });
    }

    // Fake UA + language
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36');
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7' });

    // Ẩn navigator.webdriver
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
    });

    await page.goto('https://google.com', { waitUntil: 'domcontentloaded' });

    browsers.set(proxy, browser);
    res.send(`Đã mở proxy ${proxy}. Login Gmail lần đầu, lần sau auto giữ phiên.`);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// API đóng proxy
app.post('/close', async (req, res) => {
  try {
    const proxy = req.body.proxy;
    if (!proxy) return res.status(400).send('Thiếu proxy');
    const browser = browsers.get(proxy);
    if (!browser) return res.status(400).send('Proxy chưa mở');

    await browser.close();
    browsers.delete(proxy);
    res.send(`Đã đóng proxy ${proxy}`);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.listen(4500, () => console.log('Server chạy tại http://localhost:4500'));
