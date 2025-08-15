const express = require('express');
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const chromedriver = require('chromedriver');
const cors = require('cors');
const fs = require('fs');
const fsExtra = require('fs-extra'); // Thư viện xóa folder dễ dàng
const path = require('path');

const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json());

const drivers = new Map();

const service = new chrome.ServiceBuilder(chromedriver.path);

function createProxyAuthExtension(proxyHost, proxyPort, username, password, scheme = 'http') {
  // Tạo thư mục riêng cho mỗi proxy
  const extDir = path.join(__dirname, 'proxy_auth_ext', `${proxyHost}_${proxyPort}`);

  // Xóa thư mục cũ nếu tồn tại để tránh lỗi cache extension
  if (fs.existsSync(extDir)) {
    fsExtra.removeSync(extDir);
  }
  fs.mkdirSync(extDir, { recursive: true });

  const manifest = {
    "version": "1.0.0",
    "manifest_version": 2,
    "name": "Chrome Proxy",
    "permissions": [
      "proxy",
      "tabs",
      "unlimitedStorage",
      "storage",
      "<all_urls>",
      "webRequest",
      "webRequestBlocking"
    ],
    "background": {
      "scripts": ["background.js"]
    },
    "minimum_chrome_version": "22.0.0"
  };

  const background = `
var config = {
  mode: "fixed_servers",
  rules: {
    singleProxy: {
      scheme: "${scheme}",
      host: "${proxyHost}",
      port: parseInt(${proxyPort})
    },
    bypassList: ["localhost"]
  }
};

chrome.proxy.settings.set({value: config, scope: "regular"}, function() {});

function callbackFn(details) {
  return {
    authCredentials: {
      username: "${username}",
      password: "${password}"
    }
  };
}

chrome.webRequest.onAuthRequired.addListener(
  callbackFn,
  {urls: ["<all_urls>"]},
  ['blocking']
);
`;

  fs.writeFileSync(path.join(extDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(extDir, 'background.js'), background);

  return extDir;
}

app.post('/open', async (req, res) => {
  const proxy = req.body.proxy;
  if (!proxy) return res.status(400).send('Missing proxy');

  if (drivers.has(proxy)) return res.status(400).send('Proxy already opened');

  const parts = proxy.split(':');
  if(parts.length < 4) return res.status(400).send('Proxy format must be ip:port:username:password');

  const [proxyHost, proxyPort, proxyUser, proxyPass] = parts;

  try {
    let options = new chrome.Options();

    // Nếu proxy của bạn không phải http, chỉnh scheme tại đây:
    // const scheme = 'https'; // hoặc 'socks5' nếu cần
    const scheme = 'http';

    const extDir = createProxyAuthExtension(proxyHost, proxyPort, proxyUser, proxyPass, scheme);

    options.addArguments(
      `--disable-extensions-except=${extDir}`,
      `--load-extension=${extDir}`,
      '--start-maximized',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-infobars'
    );

    let driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .setChromeService(service)
      .build();

    await driver.get('https://www.google.com');

    drivers.set(proxy, driver);
    res.send(`Opened proxy ${proxy}`);
  } catch (error) {
    console.error('Error opening proxy:', error);
    res.status(500).send('Error opening proxy: ' + error.message);
  }
});

app.post('/close', async (req, res) => {
  const proxy = req.body.proxy;
  if (!proxy) return res.status(400).send('Missing proxy');

  const driver = drivers.get(proxy);
  if (!driver) return res.status(400).send('Proxy not opened');

  try {
    await driver.quit();
    drivers.delete(proxy);
    res.send(`Closed proxy ${proxy}`);
  } catch (error) {
    console.error('Error closing proxy:', error);
    res.status(500).send('Error closing proxy: ' + error.message);
  }
});

const PORT = 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
