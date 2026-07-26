const express = require('express');
const router = express.Router();
const path = require('path');
const { getDb } = require('../../db/setup');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  const db = getDb();
  const lists = db.prepare('SELECT al.*, (SELECT COUNT(*) FROM allergy_entries ae WHERE ae.list_id = al.id) as entry_count FROM allergy_lists al ORDER BY al.created_at DESC').all();
  db.close();
  res.render('allergy-list', { lists, user: req.session.user, title: 'Allergy Alert' });
});

router.post('/create', (req, res) => {
  const { list_name } = req.body;
  const code = uuidv4().slice(0, 8);
  const db = getDb();
  db.prepare('INSERT INTO allergy_lists (list_name, share_code) VALUES (?, ?)').run(list_name, code);
  db.close();
  res.redirect('/allergy-list');
});

router.get('/list/:code', (req, res) => {
  const db = getDb();
  const list = db.prepare('SELECT * FROM allergy_lists WHERE share_code=?').get(req.params.code);
  if (!list) { db.close(); return res.status(404).send('List not found'); }
  const entries = db.prepare('SELECT * FROM allergy_entries WHERE list_id=? ORDER BY child_name, severity DESC').all(list.id);
  const subscribers = db.prepare('SELECT * FROM allergy_subscribers WHERE list_id=?').all(list.id);
  db.close();
  res.render('allergy-view', { req, list, entries, subscribers, title: list.list_name });
});

router.post('/list/:code/add-entry', (req, res) => {
  const { child_name, allergy, severity, notes } = req.body;
  const db = getDb();
  const list = db.prepare('SELECT * FROM allergy_lists WHERE share_code=?').get(req.params.code);
  if (list) {
    db.prepare('INSERT INTO allergy_entries (list_id, child_name, allergy, severity, notes) VALUES (?, ?, ?, ?, ?)').run(list.id, child_name, allergy, severity, notes);
  }
  db.close();
  res.redirect(`/allergy-list/list/${req.params.code}`);
});

router.post('/list/:code/subscribe', (req, res) => {
  const { phone, email } = req.body;
  const db = getDb();
  const list = db.prepare('SELECT * FROM allergy_lists WHERE share_code=?').get(req.params.code);
  if (list) {
    db.prepare('INSERT INTO allergy_subscribers (list_id, phone, email) VALUES (?, ?, ?)').run(list.id, phone || null, email || null);
  }
  db.close();
  res.redirect(`/allergy-list/list/${req.params.code}`);
});

router.post('/list/:code/delete-entry/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM allergy_entries WHERE id=?').run(req.params.id);
  db.close();
  res.redirect(`/allergy-list/list/${req.params.code}`);
});

module.exports = router;
