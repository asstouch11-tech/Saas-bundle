// Copy .env.example to .env and fill in your Stripe keys
// Get keys: https://dashboard.stripe.com/test/apikeys

const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

module.exports = {
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || ''
  },
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  prices: {
    sponsor: process.env.PRICE_SPONSOR_MONTHLY || '',
    roommate: process.env.PRICE_ROOMMATE_MONTHLY || '',
    allergy: process.env.PRICE_ALLERGY_MONTHLY || '',
    gallery: process.env.PRICE_GALLERY_MONTHLY || '',
    petsitter: process.env.PRICE_PETSITTER_MONTHLY || '',
    menu: process.env.PRICE_MENU_MONTHLY || ''
  }
};
