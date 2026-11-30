const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { createHmac, randomBytes, scryptSync, timingSafeEqual } = require('crypto');

const app = express();
const port = Number(process.env.PORT || 8080);
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured in production');
}
const jwtSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
const dbPath = path.join(__dirname, 'data', 'sccms.sqlite');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT
  );
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    department_id INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY(department_id) REFERENCES departments(id)
  );
  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_no TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    location TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL,
    reporter_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(category_id) REFERENCES categories(id),
    FOREIGN KEY(reporter_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS complaint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER NOT NULL,
    old_status TEXT,
    new_status TEXT NOT NULL,
    changed_by_name TEXT NOT NULL,
    notes TEXT,
    changed_at TEXT NOT NULL,
    FOREIGN KEY(complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER NOT NULL UNIQUE,
    rating INTEGER NOT NULL,
    comments TEXT,
    submitted_by TEXT NOT NULL DEFAULT '',
    submitted_at TEXT NOT NULL,
    FOREIGN KEY(complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
  );
`);



app.use(cors());
app.use(express.json({ limit: '1mb' }));
const api = '/api/v1';

function payloadForToken(token) {
  if (!token) return null;
  try {
    const [header, encodedPayload, signature, extra] = token.split('.');
    if (!header || !encodedPayload || !signature || extra !== undefined) return null;
    const signingInput = `${header}.${encodedPayload}`;
    const expected = createHmac('sha256', jwtSecret).update(signingInput).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
  } catch {
    return null;
  }
}
function currentUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const payload = payloadForToken(token);
  if (!payload?.sub) return null;
  return db.prepare('SELECT * FROM users WHERE email = ?').get(payload.sub);
}
function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ message: 'Authentication required' });
  req.user = user;
  next();
}
function makeToken(user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: user.email, exp: Math.floor(Date.now() / 1000) + 86400 })).toString('base64url');
  const signingInput = `${header}.${payload}`;
  const signature = createHmac('sha256', jwtSecret).update(signingInput).digest('base64url');
  return `${signingInput}.${signature}`;
}
function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  if (!stored.startsWith('scrypt:')) return password === stored;
  const [, salt, hash] = stored.split(':');
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function seedDemoData() {
  const now = Date.now();
  db.prepare('INSERT OR IGNORE INTO departments (name, description) VALUES (?, ?)').run(
    'Campus Support',
    'General campus facilities and student support',
  );
  const departmentId = db.prepare('SELECT id FROM departments WHERE name = ?').get('Campus Support').id;
  const categoryNames = [
    'Internet & Wi-Fi',
    'Water & Plumbing',
    'Classroom Equipment',
    'Electrical & Lighting',
    'Campus Cleanliness',
    'Hostel & Mess',
    'Security & Access',
    'Library & Labs',
  ];
  for (const name of categoryNames) {
    if (!db.prepare('SELECT id FROM categories WHERE name = ?').get(name)) {
      db.prepare('INSERT INTO categories (name, department_id, active) VALUES (?, ?, 1)').run(name, departmentId);
    }
  }
  const categories = categoryNames.map(name => db.prepare('SELECT id FROM categories WHERE name = ?').get(name).id);

  if (process.env.NODE_ENV === 'production') return;

  const sampleUserName = 'Aarav Sharma';
  const sampleUserEmail = 'aarav.sharma@campus.edu';
  let sampleUser = db.prepare('SELECT id, name FROM users WHERE lower(email) = lower(?)').get(sampleUserEmail);
  if (!sampleUser) {
    const userColumns = db.prepare('PRAGMA table_info(users)').all().map(column => column.name);
    const userValues = {
      name: sampleUserName,
      email: sampleUserEmail,
      password: hashPassword('campus123'),
      created_at: new Date(now).toISOString(),
    };
    if (userColumns.includes('role')) userValues.role = 'STUDENT';
    if (userColumns.includes('account_status')) userValues.account_status = 'ACTIVE';
    if (userColumns.includes('department_id')) userValues.department_id = null;
    const columns = Object.keys(userValues).filter(column => userColumns.includes(column));
    const userResult = db.prepare(`
      INSERT INTO users (${columns.join(', ')})
      VALUES (${columns.map(() => '?').join(', ')})
    `).run(...columns.map(column => userValues[column]));
    sampleUser = db.prepare('SELECT id, name FROM users WHERE id = ?').get(userResult.lastInsertRowid);
  }
  const userId = Number(sampleUser.id);

  const insertComplaint = db.prepare(`
    INSERT INTO complaints (reference_no, title, description, category_id, location, priority, status, reporter_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertHistory = db.prepare(`
    INSERT INTO complaint_history (complaint_id, old_status, new_status, changed_by_name, notes, changed_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const sampleComplaints = [
    {
      title: 'Wi-Fi keeps disconnecting in the hostel',
      description: 'The connection drops every few minutes in the east wing, especially during evening study hours.',
      categoryId: categories[0],
      location: 'Hostel Block B, Pune Campus',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      daysAgo: 2,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Forwarded to the campus network team'],
        ['ACKNOWLEDGED', 'Campus Support', 'Issue acknowledged for investigation'],
        ['IN_PROGRESS', 'Campus Support', 'Access point signal is being checked'],
      ],
    },
    {
      title: 'Water leaking near the second-floor washbasin',
      description: 'A slow leak has left the floor wet near the washbasin outside the lecture halls.',
      categoryId: categories[1],
      location: 'Main Academic Block, Pune Campus',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      daysAgo: 5,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Forwarded to campus maintenance'],
        ['IN_PROGRESS', 'Campus Support', 'Pipe joint replacement started'],
        ['RESOLVED', 'Campus Support', 'Pipe joint replaced and area cleaned'],
      ],
    },
    {
      title: 'Projector not connecting in Room 204',
      description: 'The classroom projector turns on but does not detect laptops connected through HDMI.',
      categoryId: categories[2],
      location: 'Engineering Block, Room 204, Pune Campus',
      priority: 'MEDIUM',
      status: 'SUBMITTED',
      daysAgo: 0.3,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
      ],
    },
    {
      title: 'Corridor lights are flickering after sunset',
      description: 'Two lights flicker in the corridor connecting the library and the student centre.',
      categoryId: categories[3],
      location: 'Library Corridor, Pune Campus',
      priority: 'LOW',
      status: 'CLOSED',
      daysAgo: 9,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['IN_PROGRESS', 'Campus Support', 'Light fittings inspected'],
        ['RESOLVED', 'Campus Support', 'Faulty driver replaced and lights tested'],
        ['CLOSED', sampleUser.name, 'Marked as closed'],
      ],
    },
    {
      title: 'Main Computer Lab AC unit leaking condensation',
      description: 'Water is dripping from the ceiling AC duct onto workstation #14 in Lab 2.',
      categoryId: categories[7],
      location: 'CS Building, Lab 202',
      priority: 'URGENT',
      status: 'ACKNOWLEDGED',
      daysAgo: 0.6,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Urgent issue reported before lab exam'],
        ['ASSIGNED', 'Campus Support', 'Routed to HVAC & Labs maintenance'],
        ['ACKNOWLEDGED', 'Campus Support', 'Technician on the way with drain pump'],
      ],
    },
    {
      title: 'Biometric turnstile at North Gate not scanning ID cards',
      description: 'Students have to queue at the manual register because the RFID reader is unresponsive.',
      categoryId: categories[6],
      location: 'North Security Gate',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      daysAgo: 1.4,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Assigned to Security Systems'],
        ['ACKNOWLEDGED', 'Campus Support', 'Controller board fault detected'],
        ['IN_PROGRESS', 'Campus Support', 'Replacing RFID reader module'],
      ],
    },
    {
      title: 'Hostel Block A hot water geyser tripping MCB',
      description: 'Every time the 3rd-floor geyser is switched on, the wing circuit breaker trips.',
      categoryId: categories[5],
      location: 'Hostel Block A, 3rd Floor',
      priority: 'HIGH',
      status: 'ASSIGNED',
      daysAgo: 1.8,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Assigned to Hostel Electrical Team'],
      ],
    },
    {
      title: 'Overflowing recycling bins behind Cafeteria',
      description: 'Waste bins near the outdoor seating area have not been cleared since yesterday afternoon.',
      categoryId: categories[4],
      location: 'Central Cafeteria Courtyard',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      daysAgo: 3.5,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Dispatched sanitation crew'],
        ['IN_PROGRESS', 'Campus Support', 'Clearing and sanitizing bins'],
        ['RESOLVED', 'Campus Support', 'Area cleared and extra bins placed'],
      ],
    },
    {
      title: 'Dead Wi-Fi zone in Central Library Quiet Study Room',
      description: 'Signal drops to 1 bar near the west reading tables, making online research impossible.',
      categoryId: categories[0],
      location: 'Central Library, 2nd Floor West',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      daysAgo: 6.2,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Assigned to Network Operations'],
        ['IN_PROGRESS', 'Campus Support', 'Adding ceiling mesh access point'],
        ['RESOLVED', 'Campus Support', 'New Wi-Fi 6 AP installed and verified'],
      ],
    },
    {
      title: 'Broken smartboard stylus & calibration drift in Seminar Hall',
      description: 'Touch calibration is off by 4 inches on the left side of the interactive display.',
      categoryId: categories[2],
      location: 'Seminar Hall 1, Ground Floor',
      priority: 'LOW',
      status: 'CLOSED',
      daysAgo: 11.5,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Assigned to AV Support'],
        ['RESOLVED', 'Campus Support', 'Display recalibrated and spare stylus added'],
        ['CLOSED', sampleUser.name, 'Confirmed working by reporter'],
      ],
    },
    {
      title: 'Streetlight out near Girls Hostel pathway',
      description: 'Lamp post #12 along the main walkway is completely dark, creating a safety concern at night.',
      categoryId: categories[3],
      location: 'South Campus Pathway, Pole #12',
      priority: 'URGENT',
      status: 'IN_PROGRESS',
      daysAgo: 0.9,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Prioritized for same-day electrical crew'],
        ['ACKNOWLEDGED', 'Campus Support', 'Crew dispatched with lift'],
        ['IN_PROGRESS', 'Campus Support', 'Replacing underground ballast & LED fixture'],
      ],
    },
    {
      title: 'Water cooler dispensing warm water in Science Block',
      description: 'The chilled water tap on the 1st floor is running at room temperature.',
      categoryId: categories[1],
      location: 'Science Block, 1st Floor Lobby',
      priority: 'LOW',
      status: 'SUBMITTED',
      daysAgo: 0.2,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
      ],
    },
    {
      title: 'Microscope power outlets not working on Bench 4',
      description: 'Two 3-pin sockets on Bench 4 in the Biology Lab have no power.',
      categoryId: categories[7],
      location: 'Biology Lab 105',
      priority: 'MEDIUM',
      status: 'CLOSED',
      daysAgo: 13,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Assigned to Lab Maintenance'],
        ['IN_PROGRESS', 'Campus Support', 'Replacing loose socket module'],
        ['RESOLVED', 'Campus Support', 'Outlets tested at 230V'],
        ['CLOSED', sampleUser.name, 'Verified and closed'],
      ],
    },
    {
      title: 'Dining hall fan making loud rattling noise',
      description: 'Ceiling fan above table row 6 vibrates loudly and seems loose.',
      categoryId: categories[5],
      location: 'Student Mess Hall, Row 6',
      priority: 'HIGH',
      status: 'RESOLVED',
      daysAgo: 4.1,
      updates: [
        ['SUBMITTED', sampleUser.name, 'Complaint submitted'],
        ['ASSIGNED', 'Campus Support', 'Assigned to Hostel Maintenance'],
        ['IN_PROGRESS', 'Campus Support', 'Tightening mount and replacing bearing'],
        ['RESOLVED', 'Campus Support', 'Fan balanced and noise eliminated'],
      ],
    },
  ];

  const year = new Date(now).getFullYear();
  sampleComplaints.forEach(sample => {
    const existing = db.prepare('SELECT id FROM complaints WHERE title = ? AND description = ?')
      .get(sample.title, sample.description);
    if (existing) {
      db.prepare('UPDATE complaints SET reporter_id = ? WHERE id = ?').run(userId, existing.id);
      db.prepare(`
        UPDATE complaint_history
        SET changed_by_name = ?
        WHERE complaint_id = ? AND new_status IN ('SUBMITTED', 'CLOSED')
      `).run(sampleUser.name, existing.id);
      db.prepare('UPDATE feedback SET submitted_by = ? WHERE complaint_id = ?').run(sampleUser.name, existing.id);
      return;
    }

    const createdAt = now - sample.daysAgo * 86_400_000;
    const updatedAt = createdAt + (now - createdAt) * 0.8;
    let referenceNumber = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count + 1;
    let referenceNo = `SCC-${year}-${String(referenceNumber).padStart(4, '0')}`;
    while (db.prepare('SELECT 1 FROM complaints WHERE reference_no = ?').get(referenceNo)) {
      referenceNumber += 1;
      referenceNo = `SCC-${year}-${String(referenceNumber).padStart(4, '0')}`;
    }
    const result = insertComplaint.run(
      referenceNo,
      sample.title,
      sample.description,
      sample.categoryId,
      sample.location,
      sample.priority,
      sample.status,
      userId,
      new Date(createdAt).toISOString(),
      new Date(updatedAt).toISOString(),
    );
    let oldStatus = null;
    sample.updates.forEach(([newStatus, actor, notes], updateIndex) => {
      const changedAt = createdAt + ((updatedAt - createdAt) * updateIndex) / Math.max(1, sample.updates.length - 1);
      insertHistory.run(Number(result.lastInsertRowid), oldStatus, newStatus, actor, notes, new Date(changedAt).toISOString());
      oldStatus = newStatus;
    });
  });

  const resolvedSample = sampleComplaints.find(sample => sample.status === 'RESOLVED');
  const resolvedId = db.prepare('SELECT id FROM complaints WHERE title = ? AND description = ?')
    .get(resolvedSample.title, resolvedSample.description).id;
  db.prepare(`
    INSERT INTO feedback (complaint_id, rating, comments, submitted_by, submitted_at)
    VALUES (?, 5, ?, ?, ?)
    ON CONFLICT(complaint_id) DO UPDATE SET submitted_by = excluded.submitted_by
  `).run(resolvedId, 'The leak was fixed quickly and the area was left clean. Thank you!', sampleUser.name, new Date(now - 86_400_000).toISOString());
}

seedDemoData();

app.post(`${api}/auth/login`, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = ?').get(email);
  if (!user || (user.account_status && user.account_status !== 'ACTIVE')) return res.status(401).json({ message: 'Invalid email or password' });
  if (!verifyPassword(String(req.body.password || ''), user.password)) return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: makeToken(user), userId: user.id, name: user.name, email: user.email });
});

app.post(`${api}/auth/register`, (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  try {
    const result = db.prepare(`
      INSERT INTO users (name, email, password, created_at)
      VALUES (?, ?, ?, ?)
    `).run(name, email, hashPassword(password), new Date().toISOString());
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.json({ token: makeToken(user), userId: user.id, name: user.name, email: user.email });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ message: 'An account with this email already exists' });
    throw error;
  }
});

app.get(`${api}/auth/me`, requireAuth, (req, res) => {
  res.json({ userId: req.user.id, name: req.user.name, email: req.user.email });
});
app.patch(`${api}/auth/profile`, requireAuth, (req, res) => {
  const name = String(req.body.name || req.user.name).trim();
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
  res.json({ userId: req.user.id, name, email: req.user.email });
});
app.post(`${api}/auth/password`, requireAuth, (req, res) => {
  const user = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(String(req.body.currentPassword || ''), user.password)) return res.status(400).json({ message: 'Current password is incorrect' });
  if (!String(req.body.newPassword || '').trim()) return res.status(400).json({ message: 'New password is required' });
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(req.body.newPassword), req.user.id);
  res.json({});
});

app.get(`${api}/categories`, requireAuth, (req, res) => {
  res.json(db.prepare('SELECT id, name FROM categories WHERE active = 1 ORDER BY name').all());
});

function complaintSummary(row) {
  const category = db.prepare('SELECT name FROM categories WHERE id = ?').get(row.category_id);
  return {
    id: row.id,
    referenceNo: row.reference_no,
    title: row.title,
    categoryName: category?.name || 'General',
    categoryId: row.category_id,
    location: row.location,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
function complaintDetail(row) {
  const history = db.prepare('SELECT id, old_status AS oldStatus, new_status AS newStatus, changed_by_name AS changedByName, notes, changed_at AS changedAt FROM complaint_history WHERE complaint_id = ? ORDER BY id').all(row.id);
  const feedbackRow = db.prepare('SELECT id, rating, comments, submitted_at AS submittedAt FROM feedback WHERE complaint_id = ?').get(row.id);
  return { summary: complaintSummary(row), description: row.description, history, feedback: feedbackRow || null };
}

app.get(`${api}/complaints`, requireAuth, (req, res) => {
  let sql = 'SELECT * FROM complaints WHERE reporter_id = ?';
  const params = [req.user.id];
  if (req.query.status) { sql += ' AND status = ?'; params.push(req.query.status); }
  if (req.query.priority) { sql += ' AND priority = ?'; params.push(req.query.priority); }
  if (req.query.categoryId) { sql += ' AND category_id = ?'; params.push(req.query.categoryId); }
  if (req.query.from) { sql += ' AND created_at >= ?'; params.push(new Date(String(req.query.from)).toISOString()); }
  if (req.query.to) {
    const toDate = new Date(String(req.query.to));
    toDate.setHours(23, 59, 59, 999);
    sql += ' AND created_at <= ?';
    params.push(toDate.toISOString());
  }
  if (req.query.q) { sql += ' AND (title LIKE ? OR reference_no LIKE ? OR location LIKE ?)'; params.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`); }
  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params);
  const size = Number(req.query.size || 10);
  const page = Number(req.query.page || 0);
  const content = rows.slice(page * size, (page + 1) * size).map(complaintSummary);
  res.json({ content, totalElements: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / size)), number: page, size });
});

app.post(`${api}/complaints`, requireAuth, (req, res) => {
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.body.categoryId);
  if (!category) return res.status(400).json({ message: 'Please select a valid category' });
  const count = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count + 1;
  const now = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO complaints (reference_no, title, description, category_id, location, priority, status, reporter_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?, ?)
  `).run(`SCC-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`, req.body.title, req.body.description, req.body.categoryId, req.body.location, req.body.priority || 'MEDIUM', req.user.id, now, now);
  db.prepare(`
    INSERT INTO complaint_history (complaint_id, old_status, new_status, changed_by_name, notes, changed_at)
    VALUES (?, NULL, 'SUBMITTED', ?, 'Submitted', ?)
  `).run(result.lastInsertRowid, req.user.name, now);
  res.json(complaintSummary(db.prepare('SELECT * FROM complaints WHERE id = ?').get(result.lastInsertRowid)));
});

app.get(`${api}/complaints/ref/:referenceNo`, (req, res) => {
  const row = db.prepare('SELECT * FROM complaints WHERE upper(reference_no) = upper(?)').get(req.params.referenceNo);
  if (!row) return res.status(404).json({ message: 'No complaint found with that reference number' });
  res.json(complaintSummary(row));
});

app.get(`${api}/complaints/:id`, requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM complaints WHERE id = ? AND reporter_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ message: 'Complaint not found' });
  res.json(complaintDetail(row));
});
app.get(`${api}/complaints/:id/history`, requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM complaints WHERE id = ? AND reporter_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ message: 'Complaint not found' });
  res.json(db.prepare('SELECT id, old_status AS oldStatus, new_status AS newStatus, changed_by_name AS changedByName, notes, changed_at AS changedAt FROM complaint_history WHERE complaint_id = ? ORDER BY id').all(row.id));
});
app.post(`${api}/complaints/:id/close`, requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM complaints WHERE id = ? AND reporter_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ message: 'Complaint not found' });
  if (row.status !== 'RESOLVED') return res.status(400).json({ message: 'Only resolved complaints can be closed' });
  const now = new Date().toISOString();
  db.prepare('UPDATE complaints SET status = ?, updated_at = ? WHERE id = ?').run('CLOSED', now, row.id);
  db.prepare('INSERT INTO complaint_history (complaint_id, old_status, new_status, changed_by_name, notes, changed_at) VALUES (?, ?, ?, ?, ?, ?)').run(row.id, row.status, 'CLOSED', req.user.name, 'Marked as closed', now);
  res.json(complaintDetail(db.prepare('SELECT * FROM complaints WHERE id = ?').get(row.id)));
});
app.post(`${api}/complaints/:id/feedback`, requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM complaints WHERE id = ? AND reporter_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ message: 'Complaint not found' });
  if (!['RESOLVED', 'CLOSED'].includes(row.status)) return res.status(400).json({ message: 'Feedback is available after a complaint is resolved' });
  const rating = Number(req.body.rating);
  if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
  db.prepare(`
    INSERT INTO feedback (complaint_id, rating, comments, submitted_by, submitted_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(complaint_id) DO UPDATE SET rating = excluded.rating, comments = excluded.comments, submitted_at = excluded.submitted_at
  `).run(row.id, rating, req.body.comments || null, req.user.name, new Date().toISOString());
  res.json(complaintDetail(db.prepare('SELECT * FROM complaints WHERE id = ?').get(row.id)));
});

app.listen(port, () => {
  console.log(`SCCMS running at http://localhost:${port}`);
  console.log(`SQLite database: ${dbPath}`);
});
