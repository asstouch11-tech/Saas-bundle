const express = require('express');
const router = express.Router();
const path = require('path');
const { getDb } = require('../../db/setup');

router.get('/', (req, res) => {
  const db = getDb();
  const clients = db.prepare('SELECT c.*, (SELECT COUNT(*) FROM pets p WHERE p.client_id = c.id) as pet_count FROM clients c ORDER BY c.name').all();
  const today = new Date().toISOString().slice(0, 10);
  const todayVisits = db.prepare('SELECT v.*, c.name as client_name, c.address FROM visits v JOIN clients c ON v.client_id = c.id WHERE v.date = ? ORDER BY v.time_slot').all(today);
  db.close();
  res.render('pet-sitter', { clients, todayVisits, today, user: req.session.user, title: 'Pet Sitter Pro' });
});

router.post('/add-client', (req, res) => {
  const { name, phone, address, notes } = req.body;
  const db = getDb();
  db.prepare('INSERT INTO clients (name, phone, address, notes) VALUES (?, ?, ?, ?)').run(name, phone, address, notes);
  db.close();
  res.redirect('/pet-sitter');
});

router.get('/client/:id', (req, res) => {
  const db = getDb();
  const client = db.prepare('SELECT * FROM clients WHERE id=?').get(req.params.id);
  if (!client) { db.close(); return res.status(404).send('Client not found'); }
  const pets = db.prepare('SELECT * FROM pets WHERE client_id=?').all(req.params.id);
  const visits = db.prepare('SELECT * FROM visits WHERE client_id=? ORDER BY date DESC').all(req.params.id);
  db.close();
  res.render('pet-client', { client, pets, visits, title: client.name });
});

router.post('/client/:id/add-pet', (req, res) => {
  const { name, species, breed, feeding_instructions, medication, vet_phone } = req.body;
  const db = getDb();
  db.prepare('INSERT INTO pets (client_id, name, species, breed, feeding_instructions, medication, vet_phone) VALUES (?, ?, ?, ?, ?, ?, ?)').run(req.params.id, name, species, breed, feeding_instructions, medication, vet_phone);
  db.close();
  res.redirect(`/pet-sitter/client/${req.params.id}`);
});

router.post('/add-visit', (req, res) => {
  const { client_id, date, time_slot, duration, notes } = req.body;
  const db = getDb();
  db.prepare('INSERT INTO visits (client_id, date, time_slot, duration, notes) VALUES (?, ?, ?, ?, ?)').run(client_id, date, time_slot, duration, notes);
  db.close();
  res.redirect('/pet-sitter');
});

router.post('/complete-visit/:id', (req, res) => {
  const db = getDb();
  db.prepare('UPDATE visits SET completed=1 WHERE id=?').run(req.params.id);
  db.close();
  res.redirect('/pet-sitter');
});

module.exports = router;
