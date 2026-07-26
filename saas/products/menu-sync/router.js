const express = require('express');
const router = express.Router();
const path = require('path');
const { getDb } = require('../../db/setup');

const PLATFORMS = ['Uber Eats', 'DoorDash', 'Grubhub', 'Your Website'];

router.get('/', (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT mi.*,
      (SELECT COUNT(*) FROM platform_syncs ps WHERE ps.menu_item_id = mi.id AND ps.status = 'synced') as synced_count,
      (SELECT COUNT(*) FROM platform_syncs ps WHERE ps.menu_item_id = mi.id) as total_platforms
    FROM menu_items mi ORDER BY mi.category, mi.name
  `).all();
  const categories = db.prepare('SELECT DISTINCT category FROM menu_items WHERE category IS NOT NULL').all();
  db.close();
  res.render('menu-sync', { items, categories, platforms: PLATFORMS, user: req.session.user, title: 'Menu Sync' });
});

router.post('/add-item', (req, res) => {
  const { name, description, price, category } = req.body;
  const db = getDb();
  const result = db.prepare('INSERT INTO menu_items (name, description, price, category) VALUES (?, ?, ?, ?)').run(name, description, parseFloat(price), category);
  const itemId = result.lastInsertRowid;
  const insert = db.prepare('INSERT INTO platform_syncs (menu_item_id, platform) VALUES (?, ?)');
  PLATFORMS.forEach(p => insert.run(itemId, p));
  db.close();
  res.redirect('/menu-sync');
});

router.post('/update-item/:id', (req, res) => {
  const { name, description, price, category, available } = req.body;
  const db = getDb();
  db.prepare('UPDATE menu_items SET name=?, description=?, price=?, category=?, available=?, updated_at=datetime("now") WHERE id=?').run(name, description, parseFloat(price), category, available ? 1 : 0, req.params.id);
  db.close();
  res.redirect('/menu-sync');
});

router.post('/delete-item/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM platform_syncs WHERE menu_item_id=?').run(req.params.id);
  db.prepare('DELETE FROM menu_items WHERE id=?').run(req.params.id);
  db.close();
  res.redirect('/menu-sync');
});

router.post('/sync-to-platform/:id/:platform', (req, res) => {
  const db = getDb();
  const item = db.prepare('SELECT * FROM menu_items WHERE id=?').get(req.params.id);
  if (item) {
    db.prepare('UPDATE platform_syncs SET platform_item_id=?, last_synced=datetime("now"), status="synced" WHERE menu_item_id=? AND platform=?').run(`ext_${item.id}_${req.params.platform.toLowerCase().replace(/\s/g, '_')}`, req.params.id, req.params.platform);
  }
  db.close();
  res.redirect('/menu-sync');
});

router.post('/sync-all/:id', (req, res) => {
  const db = getDb();
  const item = db.prepare('SELECT * FROM menu_items WHERE id=?').get(req.params.id);
  if (item) {
    PLATFORMS.forEach(p => {
      db.prepare('UPDATE platform_syncs SET platform_item_id=?, last_synced=datetime("now"), status="synced" WHERE menu_item_id=? AND platform=?').run(`ext_${item.id}_${p.toLowerCase().replace(/\s/g, '_')}`, req.params.id, p);
    });
  }
  db.close();
  res.redirect('/menu-sync');
});

module.exports = router;
