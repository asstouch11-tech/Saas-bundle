const express = require('express');
const router = express.Router();
const path = require('path');
const { getDb } = require('../../db/setup');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  const db = getDb();
  const roommates = db.prepare('SELECT * FROM roommates ORDER BY name').all();
  const expenses = db.prepare('SELECT e.*, r.name as paid_by_name FROM expenses e JOIN roommates r ON e.paid_by = r.id ORDER BY e.created_at DESC LIMIT 50').all();
  db.close();
  res.render('roommate-split', { roommates, expenses, user: req.session.user, title: 'Roommate Split' });
});

router.post('/add-roommate', (req, res) => {
  const { name } = req.body;
  const shareCode = uuidv4().slice(0, 8);
  const db = getDb();
  db.prepare('INSERT INTO roommates (name, share_link) VALUES (?, ?)').run(name, shareCode);
  db.close();
  res.redirect('/roommate-split');
});

router.get('/share/:code', (req, res) => {
  const db = getDb();
  const roommate = db.prepare('SELECT * FROM roommates WHERE share_link=?').get(req.params.code);
  if (!roommate) { db.close(); return res.status(404).send('Link not found'); }
  const expenses = db.prepare('SELECT e.*, r.name as paid_by_name FROM expenses e JOIN roommates r ON e.paid_by = r.id WHERE instr(e.split_among, ?) > 0 ORDER BY e.created_at DESC').all(roommate.name);
  const owes = db.prepare(`
    SELECT COALESCE(SUM(e.amount / (SELECT COUNT(*) FROM roommates)), 0) as total
    FROM expenses e WHERE instr(e.split_among, ?) > 0
  `).get(roommate.name);
  db.close();
  res.render('roommate-share', { roommate, expenses, totalOwed: owes.total, title: 'Roommate Split' });
});

router.post('/add-expense', (req, res) => {
  const { description, amount, paid_by, split_among } = req.body;
  const db = getDb();
  db.prepare('INSERT INTO expenses (description, amount, paid_by, split_among) VALUES (?, ?, ?, ?)').run(description, amount, paid_by, split_among);
  db.close();
  res.redirect('/roommate-split');
});

module.exports = router;
