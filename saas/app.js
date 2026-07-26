const express = require('express');
const session = require('express-session');
const path = require('path');
const { initDb } = require('./db/setup');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: '6-saas-secret-key-change-in-production',
  resave: false,
  saveUninitialized: true
}));

// View engine — support both main views and per-product views
app.set('view engine', 'ejs');
app.set('views', [
  path.join(__dirname, 'views'),
  path.join(__dirname, 'products/sponsor-tracker/views'),
  path.join(__dirname, 'products/roommate-split/views'),
  path.join(__dirname, 'products/allergy-list/views'),
  path.join(__dirname, 'products/photo-gallery/views'),
  path.join(__dirname, 'products/pet-sitter/views'),
  path.join(__dirname, 'products/menu-sync/views')
]);

// Initialize database
initDb();

// Routes — each product is self-contained in its own folder
const sponsorTracker = require('./products/sponsor-tracker/router');
const roommateSplit = require('./products/roommate-split/router');
const allergyList = require('./products/allergy-list/router');
const photoGallery = require('./products/photo-gallery/router');
const petSitter = require('./products/pet-sitter/router');
const menuSync = require('./products/menu-sync/router');

app.use('/sponsor-tracker', sponsorTracker);
app.use('/roommate-split', roommateSplit);
app.use('/allergy-list', allergyList);
app.use('/photo-gallery', photoGallery);
app.use('/pet-sitter', petSitter);
app.use('/menu-sync', menuSync);

// Billing / Stripe
const billingRouter = require('./routes/billing');
app.use('/billing', billingRouter.router);

// Serve uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Home page
app.get('/', (req, res) => {
  const products = [
    { slug: 'sponsor-tracker', name: 'Sponsor Tracker', desc: 'Track sponsor outreach for YouTube creators', icon: '📧' },
    { slug: 'roommate-split', name: 'Roommate Split', desc: 'Split expenses with roommates — no app install required', icon: '💰' },
    { slug: 'allergy-list', name: 'Allergy Alert', desc: 'Shared allergy lists that ping everyone when something changes', icon: '⚠️' },
    { slug: 'photo-gallery', name: 'Gallery Drop', desc: 'Deliver photo galleries to clients — no monthly fee', icon: '📸' },
    { slug: 'pet-sitter', name: 'Pet Sitter Pro', desc: 'Schedule + client info + route optimization for pet sitters', icon: '🐾' },
    { slug: 'menu-sync', name: 'Menu Sync', desc: 'Sync menu changes across all delivery platforms', icon: '📋' }
  ];
  res.render('index', { products, user: req.session.user });
});

app.listen(PORT, () => {
  console.log(`6 SaaS Products running at http://localhost:${PORT}`);
});
