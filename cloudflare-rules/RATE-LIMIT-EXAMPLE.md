# Cloudflare Rate Limiting untuk /api/* Protection

## Tujuan
Membatasi jumlah request ke endpoint `/api/*` untuk mencegah spam dan brute force attacks.

---

## Rule Configuration

### Rule Name
```
Rate Limit API Endpoints
```

### Threshold
- **10 requests** per **10 seconds** per IP address

### Mitigation Action
- **Block** dengan HTTP status code **429 (Too Many Requests)**
- **Duration:** 60 seconds

---

## Langkah Setup di Cloudflare Dashboard

### 1. Masuk ke Rate Limiting Section
1. Login ke Cloudflare Dashboard
2. Pilih domain `devrama.my.id`
3. Navigate ke: **Security** → **WAF** → **Rate limiting rules**
4. Klik **Create rule**

### 2. Konfigurasi Rule Name

**Rule name:**
```
API Rate Limit (10 req/10s)
```

### 3. Set Matching Criteria

**When incoming requests match...**

**Field:** `Hostname`  
**Operator:** `equals`  
**Value:** `rate.devrama.my.id`

**AND**

**Field:** `URI Path`  
**Operator:** `starts with`  
**Value:** `/api`

Atau gunakan Expression Editor:
```
(http.host eq "rate.devrama.my.id" and starts_with(http.request.uri.path, "/api"))
```

### 4. Set Rate Limiting Threshold

**With the same characteristics...**

**Characteristics:** `IP Address`

**Threshold:**
- Requests: `10`
- Period: `10 seconds`

### 5. Set Mitigation Action

**Then take action...**

**Action:** `Block`

**For duration:** `60 seconds`

**With response:**
- Status code: `429`
- Response body: `Too Many Requests - Rate limit exceeded`

### 6. Deploy Rule

Klik **Deploy** untuk mengaktifkan rule.

---

## Testing Rate Limiting

### Manual Test dengan Curl

Buat script sederhana untuk mengirim multiple requests:

```bash
#!/bin/bash
echo "Testing Rate Limiting..."
for i in {1..15}
do
  echo "Request #$i"
  curl -I https://rate.devrama.my.id/api/ping
  sleep 0.5
done
```

**Expected Result:**
- Request 1-10: HTTP/2 200
- Request 11+: HTTP/2 429 (Too Many Requests)

### Test dengan Apache Bench (ab)

```bash
ab -n 20 -c 5 https://rate.devrama.my.id/api/ping
```

**Parameters:**
- `-n 20`: Total 20 requests
- `-c 5`: 5 concurrent requests

**Expected:** Beberapa request akan mendapat 429 response.

---

## Screenshot yang Diperlukan untuk Dokumentasi

1. **Rule configuration** - Menampilkan:
   - Rule name
   - Matching criteria (hostname + URI path)
   - Threshold (10 req/10s)
   - Mitigation action (Block, 60s)

2. **Test results** - Screenshot showing:
   - Request 1-10 mendapat status 200
   - Request 11+ mendapat status 429
   - Gunakan curl dengan `-I` flag untuk menampilkan headers

### Contoh Test Command
```bash
# Request pertama (harusnya berhasil)
curl -I https://rate.devrama.my.id/api/ping

# Kirim 12 requests secara cepat
for i in {1..12}; do 
  echo "Request $i: $(curl -s -o /dev/null -w '%{http_code}' https://rate.devrama.my.id/api/ping)"
done
```

---

## Advanced: Testing dengan Python Script

```python
import requests
import time

url = "https://rate.devrama.my.id/api/ping"

print("Testing Rate Limiting...")
for i in range(1, 16):
    response = requests.get(url)
    print(f"Request {i}: Status {response.status_code}")
    if response.status_code == 429:
        print(f"  → Rate limited! Waiting 60 seconds...")
        break
    time.sleep(0.5)
```

---

## Monitoring

### Melihat Rate Limiting Analytics

1. Go to: **Security** → **Analytics**
2. Filter by: **Rate limiting rules**
3. Lihat metrics:
   - Total requests blocked
   - Top blocked IPs
   - Top blocked paths

---

## Troubleshooting

### Problem: Rate limit tidak bekerja
**Solution:**
- Pastikan DNS record "Proxied" (orange cloud)
- Cek expression benar: `starts_with(http.request.uri.path, "/api")`
- Pastikan rule status = "Enabled"
- Clear Cloudflare cache

### Problem: Rate limit terlalu ketat/terlalu longgar
**Solution:**
- Adjust threshold sesuai kebutuhan
- Untuk testing: gunakan threshold lebih rendah (misal 3 req/10s)
- Untuk production: sesuaikan dengan expected traffic

### Problem: Legitimate users ke-block
**Solution:**
- Naikkan threshold
- Kurangi mitigation duration
- Pertimbangkan bypass rule untuk known good IPs
