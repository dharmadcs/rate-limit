const express = require('express');
const app = express();
const PORT = 8086;

// Counter untuk tracking ping requests
let pingCounter = 0;

// Middleware untuk logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

/**
 * Endpoint: GET /home
 * Deskripsi: Landing page aplikasi
 */
app.get('/home', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>LAB 4 - Rate Limiting</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }
        .container {
          background: rgba(255, 255, 255, 0.1);
          padding: 30px;
          border-radius: 10px;
          backdrop-filter: blur(10px);
        }
        h1 { margin-top: 0; }
        a {
          color: #ffd700;
          text-decoration: none;
          font-weight: bold;
        }
        a:hover { text-decoration: underline; }
        .endpoint {
          background: rgba(0, 0, 0, 0.2);
          padding: 10px;
          margin: 10px 0;
          border-radius: 5px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🛡️ LAB 4: Cloudflare WAF & Rate Limiting</h1>
        <p>Selamat datang di aplikasi practice untuk LAB 4!</p>
        
        <h2>Available Endpoints:</h2>
        <div class="endpoint">
          <strong>GET /home</strong> - Landing page (ini)
        </div>
        <div class="endpoint">
          <strong>GET /admin</strong> - Admin panel (harus dilindungi dengan WAF)
        </div>
        <div class="endpoint">
          <strong>GET /api/ping</strong> - API endpoint (harus di-rate limit)
        </div>
        
        <h2>Tasks:</h2>
        <ol>
          <li>Deploy aplikasi ini di VM Alibaba Cloud pada port 8086</li>
          <li>Setup Apache reverse proxy ke localhost:8086</li>
          <li>Konfigurasi Cloudflare DNS (orange cloud/proxied)</li>
          <li>Terapkan WAF rule untuk proteksi /admin (IP allowlist)</li>
          <li>Terapkan Rate Limiting untuk /api/* (10 req/10s)</li>
        </ol>
        
        <p><a href="/admin">→ Coba akses Admin</a></p>
        <p><a href="/api/ping">→ Coba API Ping</a></p>
      </div>
    </body>
    </html>
  `);
});

/**
 * Endpoint: GET /admin
 * Deskripsi: Admin panel yang harus dilindungi dengan Cloudflare WAF (IP allowlist)
 * Cloudflare akan memblokir akses dari IP yang tidak ada di allowlist
 */
app.get('/admin', (req, res) => {
  // Menampilkan info IP untuk debugging
  const clientIp = req.headers['cf-connecting-ip'] || 
                   req.headers['x-forwarded-for'] || 
                   req.ip;
  
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Admin Panel</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 50px auto;
          padding: 20px;
          background: #2c3e50;
          color: #ecf0f1;
        }
        .success {
          background: #27ae60;
          padding: 20px;
          border-radius: 10px;
          text-align: center;
        }
        .info {
          margin-top: 20px;
          padding: 15px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 5px;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="success">
        <h1>✅ admin ok</h1>
        <p>Anda berhasil mengakses admin panel!</p>
      </div>
      <div class="info">
        <strong>Client IP:</strong> ${clientIp}<br>
        <strong>Note:</strong> Jika WAF sudah dikonfigurasi, hanya IP yang di-allowlist yang bisa melihat halaman ini.
      </div>
      <p><a href="/home" style="color: #3498db;">← Kembali ke Home</a></p>
    </body>
    </html>
  `);
});

/**
 * Endpoint: GET /api/ping
 * Deskripsi: API endpoint yang harus di-rate limit oleh Cloudflare
 * Rate limit: 10 requests per 10 seconds
 */
app.get('/api/ping', (req, res) => {
  pingCounter++;
  
  const response = {
    message: `pong ke-${pingCounter}`,
    timestamp: new Date().toISOString(),
    counter: pingCounter,
    note: 'Cloudflare rate limiting: 10 req/10s. Request ke-11+ akan di-block dengan 429.'
  };
  
  res.json(response);
});

/**
 * Catch-all untuk root path
 */
app.get('/', (req, res) => {
  res.redirect('/home');
});

/**
 * 404 Handler
 */
app.use((req, res) => {
  res.status(404).send(`
    <html>
    <body style="font-family: Arial; text-align: center; margin-top: 50px;">
      <h1>404 - Not Found</h1>
      <p>Endpoint yang Anda cari tidak tersedia.</p>
      <a href="/home">Kembali ke Home</a>
    </body>
    </html>
  `);
});

// Start server
app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`🚀 LAB 4 Server berjalan di http://localhost:${PORT}`);
  console.log('='.repeat(60));
  console.log('Available endpoints:');
  console.log(`  - GET /home       → Landing page`);
  console.log(`  - GET /admin      → Admin panel (perlu WAF protection)`);
  console.log(`  - GET /api/ping   → API endpoint (perlu rate limiting)`);
  console.log('='.repeat(60));
  console.log('Deployment checklist:');
  console.log('  1. Install dependencies: npm install');
  console.log('  2. Run server: npm start');
  console.log('  3. Configure Apache reverse proxy');
  console.log('  4. Setup Cloudflare DNS (orange cloud)');
  console.log('  5. Apply Cloudflare WAF rule for /admin');
  console.log('  6. Apply Cloudflare Rate Limiting for /api/*');
  console.log('='.repeat(60));
});
