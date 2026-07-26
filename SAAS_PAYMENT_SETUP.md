# How to Accept Payments — 10 Minute Setup

## For the SaaS (6 web tools)

### 1. Create Stripe Account
- Go to https://dashboard.stripe.com/register
- Sign up (takes 2 minutes)
- Verify your email

### 2. Get Your API Keys
- Go to https://dashboard.stripe.com/test/apikeys
- Copy **Publishable key** (starts with `pk_test_`)
- Copy **Secret key** (starts with `sk_test_`)
- Copy both into `saas/.env`:

```
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxx
BASE_URL=http://localhost:3000
```

### 3. Create Subscription Prices
- Go to https://dashboard.stripe.com/test/products
- Click "Add Product"
- Create one product for each tool with monthly pricing:

| Tool | Price |
|------|-------|
| Sponsor Tracker | $5/month |
| Roommate Split (Premium) | $3/month |
| Allergy Alert (Premium) | $5/month |
| Gallery Drop (Premium) | $10/month |
| Pet Sitter Pro (Premium) | $8/month |
| Menu Sync | $15/month |

- After creating each, copy the **Price ID** (starts with `price_`)
- Add to `saas/.env`:

```
PRICE_SPONSOR_MONTHLY=price_xxxxxxxx
PRICE_ROOMMATE_MONTHLY=price_xxxxxxxx
PRICE_ALLERGY_MONTHLY=price_xxxxxxxx
PRICE_GALLERY_MONTHLY=price_xxxxxxxx
PRICE_PETSITTER_MONTHLY=price_xxxxxxxx
PRICE_MENU_MONTHLY=price_xxxxxxxx
```

### 4. Set Up Webhook (for production)
- Go to https://dashboard.stripe.com/test/webhooks
- Click "Add endpoint"
- URL: `https://yourdomain.com/billing/webhook`
- Events: Select `checkout.session.completed`
- Copy the **Webhook Secret** (starts with `whsec_`)
- Add to `saas/.env`: `STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxx`

### 5. Restart the server
```bash
cd saas
npm start
```

Your pricing page will be live at: http://localhost:3000/billing

---

## For the Downloadable Tools ($29 Bundle)

### Option A: Sell on Gumroad (Easiest — 5 minutes)
1. Go to https://gumroad.com and sign up
2. Create a new product
3. Upload the ZIP of `docs/` folder
4. Set price: $29 (bundle) or $14 each
5. Click "Publish"
6. Share the Gumroad link: `https://gumroad.com/l/your-product`

Gumroad handles everything: payment processing, tax, VAT, delivery, refunds. They take ~9% + $0.30.

### Option B: Sell on Stripe (Direct)
1. Go to https://dashboard.stripe.com/test/payment-links
2. Create a payment link for $29.00
3. Share the link: `https://buy.stripe.com/test_xxxxx`
4. When someone buys, Stripe emails you — you email them the ZIP

### Option C: Sell on CodeCanyon
1. Go to https://codecanyon.net
2. Register as an author
3. Submit the tools as HTML templates
4. Set price $12-18 each
5. CodeCanyon handles everything

---

## For the Chrome Extensions
1. Go to https://chrome.google.com/webstore/devconsole
2. Pay one-time $5 registration fee
3. Click "New item" and upload each extension folder
4. Fill in the store listing (copy from `marketing/03_chrome_store_listings.md`)
5. Set as Free or add Premium features for $2.99
6. Submit for review (takes 1-3 days)

---

## Summary
| Product | Platform | You Keep | Time to Set Up |
|---------|----------|----------|---------------|
| SaaS Tools | Stripe subscriptions | ~97% - $0.30 | 10 min |
| Downloadable Bundle | Gumroad | ~91% - $0.30 | 5 min |
| Chrome Extensions | CWS | 70% (or 85% after $100k) | 10 min each |

Total setup time: **25 minutes**
