const express = require('express');
const router = express.Router();
const config = require('../config');
const { getDb } = require('../db/setup');
const { v4: uuidv4 } = require('uuid');

// Stripe setup (only if keys are configured)
let stripe = null;
try {
  if (config.stripe.secretKey) {
    stripe = require('stripe')(config.stripe.secretKey);
  }
} catch (e) {
  // Stripe not configured
}

// Pricing tiers
const PLANS = [
  { id: 'sponsor', name: 'Sponsor Tracker', slug: 'sponsor-tracker', monthly: 5, desc: 'Track sponsor outreach' },
  { id: 'roommate', name: 'Roommate Split', slug: 'roommate-split', monthly: 3, desc: 'Premium: payment links, reminders' },
  { id: 'allergy', name: 'Allergy Alert', slug: 'allergy-list', monthly: 5, desc: 'Unlimited lists + SMS notifications' },
  { id: 'gallery', name: 'Gallery Drop', slug: 'photo-gallery', monthly: 10, desc: 'Unlimited galleries & photos' },
  { id: 'petsitter', name: 'Pet Sitter Pro', slug: 'pet-sitter', monthly: 8, desc: 'Multi-sitter team support' },
  { id: 'menu', name: 'Menu Sync', slug: 'menu-sync', monthly: 15, desc: 'Multi-location support' }
];

// Pricing page
router.get('/', (req, res) => {
  res.render('billing', {
    plans: PLANS,
    stripeKey: config.stripe.publishableKey,
    user: req.session.user,
    title: 'Pricing'
  });
});

// Create Stripe Checkout session for subscription
router.post('/create-checkout', async (req, res) => {
  if (!stripe) {
    return res.status(400).json({ error: 'Stripe not configured. Add your Stripe keys to the .env file.' });
  }

  const { priceId, planId } = req.body;
  if (!priceId) {
    return res.status(400).json({ error: 'No price ID provided. Create a product in Stripe Dashboard first.' });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${config.baseUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.baseUrl}/billing`,
      metadata: { plan_id: planId || 'unknown' }
    });
    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Success page
router.get('/success', (req, res) => {
  res.render('billing-success', { user: req.session.user, title: 'Payment Successful' });
});

// Stripe webhook (called by Stripe after payment)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe) return res.status(400).send('Stripe not configured');

  let event;
  try {
    const sig = req.headers['stripe-signature'];
    event = stripe.webhooks.constructEvent(req.body, sig, config.stripe.webhookSecret);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const db = getDb();
    db.prepare('INSERT INTO subscriptions (stripe_session_id, customer_email, plan_id, status, created_at) VALUES (?, ?, ?, ?, datetime("now"))')
      .run(session.id, session.customer_details?.email || '', session.metadata?.plan_id || '', 'active');
    db.close();
  }

  res.json({ received: true });
});

// Portal to manage subscription (placeholder)
router.get('/portal', (req, res) => {
  res.redirect('/billing');
});

module.exports = { router, PLANS };
