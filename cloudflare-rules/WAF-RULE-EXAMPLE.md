# Cloudflare WAF Custom Rule untuk /admin Protection

## Tujuan
Melindungi endpoint `/admin` agar hanya bisa diakses dari IP address yang sudah di-allowlist.

---

## Rule Configuration

### Rule Name
```
Block Admin Access (IP Allowlist)
```

### Expression (Custom)
```
(http.host eq "rate.devrama.my.id" and http.request.uri.path contains "/admin")
```

### Action
**Block** - Jika IP TIDAK ada di allowlist

---

## Langkah Setup di Cloudflare Dashboard

### 1. Masuk ke WAF Section
1. Login ke Cloudflare Dashboard
2. Pilih domain `devrama.my.id`
3. Navigate ke: **Security** → **WAF** → **Custom rules**
4. Klik **Create rule**

### 2. Konfigurasi Rule

**Rule name:**
```
Block Admin Access
```

**Field:** `Hostname`  
**Operator:** `equals`  
**Value:** `rate.devrama.my.id`

**AND**

**Field:** `URI Path`  
**Operator:** `contains`  
**Value:** `/admin`

### 3. Tambahkan IP Allowlist

Klik **Edit expression** untuk masuk ke Expression Editor, kemudian modifikasi menjadi:

```
(http.host eq "rate.devrama.my.id" and http.request.uri.path contains "/admin" and not ip.src in {IP_ALLOWLIST})
```

Ganti `{IP_ALLOWLIST}` dengan IP address yang diizinkan, contoh:

```
(http.host eq "rate.devrama.my.id" and http.request.uri.path contains "/admin" and not ip.src in {103.xxx.xxx.xxx 110.xxx.xxx.xxx})
```

**Note:** Gunakan 1-2 public IP address (IP laptop/komputer Anda dan IP instruktur)

### 4. Set Action

**Then...** = **Block**

### 5. Deploy Rule

Klik **Deploy** untuk mengaktifkan rule.

---

## Cara Mendapatkan Public IP Address

### Option 1: Via Terminal/Command Prompt
```bash
curl ifconfig.me
```

### Option 2: Via Browser
Buka: https://www.whatismyip.com/

---

## Testing

### Test 1: Akses dari IP yang Di-allowlist
```bash
curl -I https://rate.devrama.my.id/admin
```

**Expected Result:**
```
HTTP/2 200
```

### Test 2: Akses dari IP yang TIDAK Di-allowlist
Gunakan VPN atau proxy untuk mengubah IP, lalu:
```bash
curl -I https://rate.devrama.my.id/admin
```

**Expected Result:**
```
HTTP/2 403
```

Atau Anda akan melihat halaman Cloudflare block page.

---

## Screenshot yang Diperlukan untuk Dokumentasi

1. **Rule overview** - Menampilkan rule name, expression, dan action
2. **IP allowlist** - Menampilkan IP address yang diizinkan
3. **Test result** - Screenshot curl command menunjukkan:
   - Status 200 dari IP yang di-allowlist
   - Status 403 dari IP yang di-block

---

## Troubleshooting

### Problem: Semua IP bisa akses /admin
**Solution:**
- Pastikan expression benar: `not ip.src in {...}`
- Pastikan rule sudah di-deploy
- Pastikan DNS record di-set ke "Proxied" (orange cloud)

### Problem: IP yang di-allowlist malah ke-block
**Solution:**
- Cek lagi public IP Anda dengan `curl ifconfig.me`
- Pastikan IP di-list dengan benar dalam expression
- Pastikan tidak ada typo di IP address
