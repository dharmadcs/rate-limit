# 🛡️ LAB 4: Cloudflare WAF & Rate Limiting

> **Quiz 4 - Cloudflare WAF Custom Rule + Rate Limiting**  
> Proteksi `/admin` dan Kontrol Traffic `/api` untuk JavaScript Application

---

## 📋 Overview

Project ini adalah starter code untuk **LAB 4** yang mengajarkan cara menerapkan edge protection menggunakan **Cloudflare WAF** dan **Rate Limiting** pada aplikasi JavaScript (Express.js).

### Objectives
1. 🔐 Proteksi endpoint sensitif `/admin*` dengan **IP Allowlist** (WAF Custom Rule)
2. ⚡ Kontrol traffic `/api/*` dengan **Rate Limiting** (10 req/10s)
3. 🌐 Deploy aplikasi di VM dengan Apache reverse proxy
4. ☁️ Konfigurasi Cloudflare sebagai edge security layer

---

## 🎯 Learning Goals

Setelah menyelesaikan LAB ini, Anda akan mampu:
- ✅ Deploy aplikasi Node.js di production server
- ✅ Konfigurasi Apache sebagai reverse proxy dengan SSL
- ✅ Menerapkan Cloudflare WAF untuk endpoint protection
- ✅ Implementasi Rate Limiting untuk API protection
- ✅ Testing dan validasi security rules

---

## 📁 Project Structure

```
rate-limit-starter/
├── server.js                          # Main Express application
├── package.json                       # Dependencies & scripts
├── .gitignore                         # Git ignore file
├── README.md                          # This file
├── DOCUMENTATION-TEMPLATE.md          # Template untuk dokumentasi LAB
├── apache-config/
│   └── rate.devrama.my.id.conf       # Apache VirtualHost config
└── cloudflare-rules/
    ├── WAF-RULE-EXAMPLE.md           # Contoh WAF custom rule
    └── RATE-LIMIT-EXAMPLE.md         # Contoh rate limiting rule
```

---

## 🚀 Quick Start (Local Testing)

### Prerequisites
- Node.js (v14+)
- npm

### Installation
```bash
# Clone repository
git clone <repository-url>
cd rate-limit-starter

# Install dependencies
npm install

# Start server
npm start
```

Server akan berjalan di `http://localhost:8086`

### Available Endpoints
- `GET /home` - Landing page
- `GET /admin` - Admin panel (akan dilindungi WAF)
- `GET /api/ping` - API endpoint (akan di-rate limit)

---

## 🏗️ Production Deployment Guide

### Step 1: Persiapan VM (Alibaba Cloud ECS)

#### 1.1 Check Prerequisites
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Apache
sudo apt install -y apache2

# Install Git
sudo apt install -y git
```

#### 1.2 Configure Security Group
Buka port berikut di Alibaba Cloud Console:
- **Port 80** (HTTP)
- **Port 443** (HTTPS)
- **Port 8086** (Application)

---

### Step 2: Deploy Aplikasi

#### 2.1 Clone Repository
```bash
# Create directory
mkdir -p /var/www
cd /var/www

# Clone project
git clone <repository-url> rate-limit
cd rate-limit

# Install dependencies
npm install
```

#### 2.2 Setup PM2 (Process Manager)
```bash
# Install PM2
sudo npm install -g pm2

# Start application
pm2 start server.js --name rate-limit-app

# Enable auto-start on reboot
pm2 startup systemd
pm2 save
```

#### 2.3 Verify Application Running
```bash
# Check PM2 status
pm2 status

# Test locally
curl http://localhost:8086/home
```

---

### Step 3: Configure Apache Reverse Proxy

#### 3.1 Enable Required Modules
```bash
sudo a2enmod ssl proxy proxy_http rewrite headers
```

#### 3.2 Get Cloudflare Origin Certificate

1. Login ke **Cloudflare Dashboard**
2. Go to: **SSL/TLS** → **Origin Server** → **Create Certificate**
3. Generate certificate dengan settings:
   - **Hostnames:** `*.devrama.my.id`, `devrama.my.id`
   - **Validity:** 15 years
4. Download **Certificate** dan **Private Key**

#### 3.3 Install SSL Certificate
```bash
# Create directory
sudo mkdir -p /etc/ssl/cloudflare

# Upload certificate files (gunakan scp atau nano)
sudo nano /etc/ssl/cloudflare/rate.devrama.my.id.pem
# Paste Origin Certificate

sudo nano /etc/ssl/cloudflare/rate.devrama.my.id.key
# Paste Private Key

# Set permissions
sudo chmod 600 /etc/ssl/cloudflare/rate.devrama.my.id.key
```

#### 3.4 Configure VirtualHost
```bash
# Copy config template
sudo cp apache-config/rate.devrama.my.id.conf /etc/apache2/sites-available/

# Edit config file
sudo nano /etc/apache2/sites-available/rate.devrama.my.id.conf
```

Update path SSL certificate di config:
```apache
SSLCertificateFile /etc/ssl/cloudflare/rate.devrama.my.id.pem
SSLCertificateKeyFile /etc/ssl/cloudflare/rate.devrama.my.id.key
```

#### 3.5 Activate Site
```bash
# Enable site
sudo a2ensite rate.devrama.my.id.conf

# Disable default site (opsional)
sudo a2dissite 000-default.conf

# Test configuration
sudo apache2ctl configtest

# Restart Apache
sudo systemctl restart apache2
```

---

### Step 4: Configure Cloudflare DNS

#### 4.1 Add DNS Record
1. Login ke **Cloudflare Dashboard**
2. Pilih domain `devrama.my.id`
3. Go to: **DNS** → **Records**
4. Klik **Add record**:
   - **Type:** A
   - **Name:** rate
   - **IPv4 address:** [IP Public VM Anda]
   - **Proxy status:** **Proxied** (✅ Orange Cloud)
   - **TTL:** Auto

> ⚠️ **PENTING:** Pastikan Proxy status = **Proxied** (orange cloud), bukan DNS Only!

#### 4.2 Set SSL/TLS Mode
1. Go to: **SSL/TLS** → **Overview**
2. Set encryption mode: **Full (strict)**
3. Enable: **Always Use HTTPS**

#### 4.3 Test DNS
```bash
# Check DNS propagation
nslookup rate.devrama.my.id

# Test HTTPS access
curl -I https://rate.devrama.my.id/home
```

---

### Step 5: Configure Cloudflare WAF (Admin Protection)

#### 5.1 Create WAF Custom Rule
1. Go to: **Security** → **WAF** → **Custom rules**
2. Klik **Create rule**

#### 5.2 Rule Configuration

**Rule name:**
```
Block Admin Access - IP Allowlist
```

**Expression (Edit expression mode):**
```
(http.host eq "rate.devrama.my.id" and http.request.uri.path contains "/admin" and not ip.src in {YOUR_IP_1 YOUR_IP_2})
```

Ganti `YOUR_IP_1` dan `YOUR_IP_2` dengan:
- IP public laptop/komputer Anda
- IP instruktur (opsional)

**Action:** **Block**

#### 5.3 Get Your Public IP
```bash
curl ifconfig.me
```
Atau buka: https://www.whatismyip.com/

#### 5.4 Deploy Rule
Klik **Deploy** untuk mengaktifkan rule.

> 📖 **Detail Guide:** Lihat [cloudflare-rules/WAF-RULE-EXAMPLE.md](cloudflare-rules/WAF-RULE-EXAMPLE.md)

---

### Step 6: Configure Cloudflare Rate Limiting (API Protection)

#### 6.1 Create Rate Limiting Rule
1. Go to: **Security** → **WAF** → **Rate limiting rules**
2. Klik **Create rule**

#### 6.2 Rule Configuration

**Rule name:**
```
API Rate Limit (10 req/10s)
```

**Matching criteria (Expression Editor):**
```
(http.host eq "rate.devrama.my.id" and starts_with(http.request.uri.path, "/api"))
```

**Characteristics:** `IP Address`

**Threshold:**
- **Requests:** 10
- **Period:** 10 seconds

**Mitigation:**
- **Action:** Block
- **Duration:** 60 seconds
- **Response code:** 429

#### 6.3 Deploy Rule
Klik **Deploy** untuk mengaktifkan rule.

> 📖 **Detail Guide:** Lihat [cloudflare-rules/RATE-LIMIT-EXAMPLE.md](cloudflare-rules/RATE-LIMIT-EXAMPLE.md)

---

## ✅ Testing & Validation

### Test 1: Homepage Access
```bash
curl https://rate.devrama.my.id/home
```
**Expected:** Status 200, menampilkan landing page

---

### Test 2: WAF Protection (Admin Endpoint)

#### Test dari IP Allowlist:
```bash
curl -I https://rate.devrama.my.id/admin
```
**Expected:** `HTTP/2 200` - Access granted

#### Test dari IP yang TIDAK di-allowlist:
Gunakan VPN atau proxy untuk mengubah IP, lalu:
```bash
curl -I https://rate.devrama.my.id/admin
```
**Expected:** `HTTP/2 403` - Access denied (Cloudflare block)

---

### Test 3: Rate Limiting (API Endpoint)

#### Script Testing:
```bash
#!/bin/bash
echo "Testing Rate Limiting..."
for i in {1..15}
do
  STATUS=$(curl -s -o /dev/null -w '%{http_code}' https://rate.devrama.my.id/api/ping)
  echo "Request #$i: HTTP $STATUS"
  sleep 0.5
done
```

**Expected Output:**
```
Request #1: HTTP 200
Request #2: HTTP 200
...
Request #10: HTTP 200
Request #11: HTTP 429  ← Rate limited!
Request #12: HTTP 429
```

---

## 📸 Documentation Requirements

Untuk pengumpulan LAB, Anda harus menyertakan screenshot berikut:

### 1. Cloudflare DNS Record
- Menampilkan record `rate.devrama.my.id` dengan status **Proxied** (orange cloud)

### 2. WAF Custom Rule Configuration
- Rule name, expression, IP allowlist, dan action

### 3. Rate Limiting Rule Configuration
- Rule name, matching criteria, threshold (10/10s), dan mitigation action

### 4. Test Results
- ✅ Admin access dari IP allowlist (200)
- ❌ Admin access dari IP non-allowlist (403)
- ✅ API request 1-10 (200)
- ❌ API request 11+ (429)

> 📄 **Template:** Gunakan [DOCUMENTATION-TEMPLATE.md](DOCUMENTATION-TEMPLATE.md) untuk dokumentasi Anda.

---

## 🐛 Troubleshooting

### Problem: Aplikasi tidak bisa diakses

**Checklist:**
- [ ] PM2 process running? (`pm2 status`)
- [ ] Apache running? (`sudo systemctl status apache2`)
- [ ] Firewall/Security Group port 80, 443, 8086 open?
- [ ] DNS Proxied (orange cloud)?

### Problem: SSL Certificate Error

**Solution:**
- Check Cloudflare SSL/TLS mode = **Full (strict)**
- Verify Origin Certificate di-install dengan benar
- Check certificate path di Apache config

### Problem: WAF Rule tidak bekerja

**Solution:**
- DNS record harus **Proxied** (orange cloud), not DNS Only
- Check expression syntax di WAF rule
- Verify IP di allowlist benar (gunakan `curl ifconfig.me`)

### Problem: Rate Limiting tidak trigger

**Solution:**
- Check expression: `starts_with(http.request.uri.path, "/api")`
- Pastikan rule status = **Enabled**
- Clear Cloudflare cache

---

## 📚 Additional Resources

### Cloudflare Documentation
- [WAF Custom Rules](https://developers.cloudflare.com/waf/custom-rules/)
- [Rate Limiting Rules](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [Origin CA Certificates](https://developers.cloudflare.com/ssl/origin-configuration/origin-ca/)

### Apache Documentation
- [ProxyPass Directive](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html#proxypass)
- [SSL/TLS Configuration](https://httpd.apache.org/docs/2.4/ssl/)

---

## 📝 Success Criteria

Lab dianggap berhasil jika:

- ✅ Aplikasi dapat diakses via `https://rate.devrama.my.id/home`
- ✅ Endpoint `/admin` hanya bisa diakses dari IP allowlist (403 untuk IP lain)
- ✅ Endpoint `/api/ping` ter-rate limit di 10 req/10s (429 untuk request ke-11+)
- ✅ SSL/TLS berfungsi dengan benar (Full strict mode)
- ✅ Apache reverse proxy berjalan dengan baik
- ✅ Semua dokumentasi lengkap dengan screenshot

---

## 📧 Support

Jika mengalami kesulitan, hubungi:
- **Instructor:** [Email instruktur]
- **TA:** [Email TA]

---

## 📄 License

MIT License - For educational purposes only.

---

**Good luck! 🚀**
