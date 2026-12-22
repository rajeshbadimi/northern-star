# ★ Northern Star — Men’s Wear E-Commerce Website & Mobile App

A full-stack **Men’s Wear** e-commerce platform modeled after **Myntra & Ajio** — featuring a Next.js storefront + PWA + Admin Console, a Node.js/TypeScript + PostgreSQL Commerce API, an Expo React Native mobile app (Android & iOS), and a turnkey AWS EC2 Docker + Nginx deployment kit.

## Project Structure

```text
northern-star/
├── apps/
│   ├── api/            # Express + TypeScript + PostgreSQL/JSON Commerce REST API
│   ├── web/            # Next.js 15 Men's Wear Storefront, Studio, Checkout, Orders & Admin
│   └── mobile/         # Expo React Native Android & iOS Shopping App
├── infra/nginx/        # Production Nginx reverse proxy config (northernstar.in / EC2 IP)
├── scripts/
│   └── ec2-deploy.sh   # One-command Ubuntu AWS EC2 bootstrap & deploy script
├── docker-compose.prod.yml
└── .env.example
```

## Men’s Wear Features Included

- **100% Men’s Wear Departments:** Outerwear, Topwear, Ethnic & Festive, Bottomwear, Footwear, Accessories, and **Northern Star Studio** ("Shop the Look" curated menswear outfits).
- **Myntra × Ajio Shopping Experience:** Editorial Hero Carousel, Flash Deal countdown timer, Shop by Category visual cards, Brand Spotlight, left faceted filter sidebar (Category, Brand, Size, Price Range, Discount), Sort bar, Wishlist drawer, Shopping Bag with coupons (`STAR20`, `FIRST500`, `NORTHERN10`), Pincode delivery ETA checker, Size Chart modal, Verified Customer Reviews, Express Checkout (UPI / Razorpay Test / Card / COD), and Live Order Tracking.
- **Seller / Admin Portal (`/admin`):** Revenue & order KPIs, Add/Delete Men’s Wear SKUs, and live Order Fulfillment status updates.
- **Demo Accounts:**
  - **Admin:** `admin@northernstar.in` / `Admin@123`
  - **Customer:** `rajesh@northernstar.in` / `Shop@123`

## Deploy to Your AWS EC2 Instance

1. Ensure your EC2 Security Group allows inbound TCP ports **22 (SSH)**, **80 (HTTP)**, and **443 (HTTPS)**.
2. SSH into your EC2 Ubuntu instance, clone/copy `northern-star`, and run:
   ```bash
   chmod +x scripts/ec2-deploy.sh
   ./scripts/ec2-deploy.sh
   ```
3. Point your DNS `A` record for `northernstar.in` (and `www.northernstar.in`) to your EC2 Elastic IP, then enable free HTTPS with Certbot.

## Local Development

```bash
# Terminal 1: Start Commerce API (port 4000)
cd apps/api && npm install && npm run dev

# Terminal 2: Start Next.js Storefront (port 3000)
cd apps/web && npm install && npm run dev

# Terminal 3 (Optional): Start Expo Mobile App
cd apps/mobile && npm install && EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:4000 npm start
```
