const express = require('express');
const router = express.Router();
const path = require('path');
const { getDb } = require('../../db/setup');

router.get('/', (req, res) => {
  const db = getDb();
  const sponsors = db.prepare('SELECT * FROM sponsors ORDER BY created_at DESC').all();
  db.close();
  res.render('sponsor-tracker', { sponsors, user: req.session.user, title: 'Sponsor Tracker' });
});

router.post('/add', (req, res) => {
  const { company_name, contact_email, status, follow_up_date, notes } = req.body;
  const db = getDb();
  db.prepare('INSERT INTO sponsors (company_name, contact_email, status, follow_up_date, notes) VALUES (?, ?, ?, ?, ?)').run(company_name, contact_email, status || 'pending', follow_up_date || null, notes || '');
  db.close();
  res.redirect('/sponsor-tracker');
});

router.post('/update/:id', (req, res) => {
  const { company_name, contact_email, status, follow_up_date, notes } = req.body;
  const db = getDb();
  db.prepare('UPDATE sponsors SET company_name=?, contact_email=?, status=?, follow_up_date=?, notes=?, last_contact=datetime("now") WHERE id=?').run(company_name, contact_email, status, follow_up_date, notes, req.params.id);
  db.close();
  res.redirect('/sponsor-tracker');
});

router.post('/delete/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM sponsors WHERE id=?').run(req.params.id);
  db.close();
  res.redirect('/sponsor-tracker');
});

module.exports = router;
