const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { getDb } = require('../../db/setup');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'galleries');

const storage = multer.diskStorage({
  destination: (req, file, cb) => { if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true }); cb(null, uploadsDir); },
  filename: (req, file, cb) => { const ext = path.extname(file.originalname); cb(null, uuidv4() + ext); }
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.get('/', (req, res) => {
  const db = getDb();
  const galleries = db.prepare('SELECT * FROM galleries ORDER BY created_at DESC').all();
  db.close();
  res.render('photo-gallery', { galleries, user: req.session.user, title: 'Gallery Drop' });
});

router.post('/create', (req, res) => {
  const { title, client_name } = req.body;
  const code = uuidv4().slice(0, 8);
  const db = getDb();
  db.prepare('INSERT INTO galleries (title, client_name, share_code) VALUES (?, ?, ?)').run(title, client_name || '', code);
  db.close();
  res.redirect('/photo-gallery');
});

router.get('/gallery/:code', (req, res) => {
  const db = getDb();
  const gallery = db.prepare('SELECT * FROM galleries WHERE share_code=?').get(req.params.code);
  if (!gallery) { db.close(); return res.status(404).send('Gallery not found'); }
  const photos = db.prepare('SELECT * FROM gallery_photos WHERE gallery_id=? ORDER BY created_at').all(gallery.id);
  db.close();
  res.render('gallery-manage', { req, gallery, photos, title: gallery.title });
});

router.get('/client/:code', (req, res) => {
  const db = getDb();
  const gallery = db.prepare('SELECT * FROM galleries WHERE share_code=?').get(req.params.code);
  if (!gallery) { db.close(); return res.status(404).send('Gallery not found'); }
  const photos = db.prepare('SELECT * FROM gallery_photos WHERE gallery_id=? ORDER BY created_at').all(gallery.id);
  db.close();
  res.render('gallery-client', { gallery, photos, title: gallery.title });
});

router.post('/gallery/:code/upload', upload.array('photos', 50), (req, res) => {
  const db = getDb();
  const gallery = db.prepare('SELECT * FROM galleries WHERE share_code=?').get(req.params.code);
  if (gallery && req.files) {
    const insert = db.prepare('INSERT INTO gallery_photos (gallery_id, filename, original_name) VALUES (?, ?, ?)');
    req.files.forEach(f => insert.run(gallery.id, f.filename, f.originalname));
  }
  db.close();
  res.redirect(`/photo-gallery/gallery/${req.params.code}`);
});

router.post('/gallery/:code/delete-photo/:id', (req, res) => {
  const db = getDb();
  const photo = db.prepare('SELECT * FROM gallery_photos WHERE id=?').get(req.params.id);
  if (photo) {
    const filepath = path.join(uploadsDir, photo.filename);
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    db.prepare('DELETE FROM gallery_photos WHERE id=?').run(req.params.id);
  }
  db.close();
  res.redirect(`/photo-gallery/gallery/${req.params.code}`);
});

module.exports = router;
