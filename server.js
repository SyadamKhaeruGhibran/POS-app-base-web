/**
 * KEDAI RUMBUR - Web POS & Inventory Management System
 * Backend Server: Node.js + Express.js
 * Features: Authentication, Role-Based Access Control (Admin/Kasir), REST API, BOM Deductions.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'data', 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'kedai-rumbur-secret-key-2026';

// Middleware
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// -----------------------------------------------------------------------------
// Initial Seed Data (Users, Katalog, Bahan Baku, Resep BOM, Transaksi Awal, Shift)
// -----------------------------------------------------------------------------
const DEFAULT_USERS = [
  {
    id: 'usr-admin-1',
    username: 'admin',
    name: 'Raka (Owner / Manager)',
    role: 'admin',
    pin: '9999',
    avatar: '👑',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr-kasir-1',
    username: 'kasir',
    name: 'Bima (Barista)',
    role: 'kasir',
    pin: '1234',
    avatar: '☕',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr-kasir-2',
    username: 'siti',
    name: 'Siti Rahma (Kasir Siang)',
    role: 'kasir',
    pin: '2345',
    avatar: '☕',
    status: 'active',
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_MATERIALS = [
  { id: 'mat-1', name: 'Biji Kopi Arabica Gayo', category: 'Biji Kopi', stock: 2450, unit: 'g', minStock: 500, costPerUnit: 250 },
  { id: 'mat-2', name: 'Biji Kopi Robusta Dampit', category: 'Biji Kopi', stock: 1800, unit: 'g', minStock: 500, costPerUnit: 180 },
  { id: 'mat-3', name: 'Fresh Milk Ultra', category: 'Susu & Dairy', stock: 8500, unit: 'ml', minStock: 2000, costPerUnit: 22 },
  { id: 'mat-4', name: 'Oat Milk Oatly', category: 'Susu & Dairy', stock: 950, unit: 'ml', minStock: 1500, costPerUnit: 48 },
  { id: 'mat-5', name: 'Sirup Gula Aren Asli', category: 'Sirup & Pemanis', stock: 1200, unit: 'ml', minStock: 500, costPerUnit: 35 },
  { id: 'mat-6', name: 'Sirup Vanilla Monin', category: 'Sirup & Pemanis', stock: 400, unit: 'ml', minStock: 500, costPerUnit: 70 },
  { id: 'mat-7', name: 'Bubuk Cokelat Dark Premium', category: 'Powder', stock: 1200, unit: 'g', minStock: 400, costPerUnit: 90 },
  { id: 'mat-8', name: 'Bubuk Matcha Uji Premium', category: 'Powder', stock: 650, unit: 'g', minStock: 300, costPerUnit: 150 },
  { id: 'mat-9', name: 'Paper Cup 12oz Regular', category: 'Kemasan', stock: 180, unit: 'pcs', minStock: 50, costPerUnit: 450 },
  { id: 'mat-10', name: 'Paper Cup 16oz Large', category: 'Kemasan', stock: 35, unit: 'pcs', minStock: 50, costPerUnit: 550 },
  { id: 'mat-11', name: 'Cup Lid (Tutup Cup)', category: 'Kemasan', stock: 210, unit: 'pcs', minStock: 60, costPerUnit: 250 },
  { id: 'mat-12', name: 'Sedotan Ramah Lingkungan', category: 'Kemasan', stock: 340, unit: 'pcs', minStock: 80, costPerUnit: 100 },
  { id: 'mat-13', name: 'Butter Croissant Dough (Frozen)', category: 'Pastry', stock: 24, unit: 'pcs', minStock: 10, costPerUnit: 8000 },
  { id: 'mat-14', name: 'Fudge Brownies Slice', category: 'Pastry', stock: 18, unit: 'pcs', minStock: 8, costPerUnit: 9000 }
];

const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Caffè Latte',
    category: 'Espresso Based',
    price: 25000,
    available: true,
    image: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=500&auto=format&fit=crop&q=80',
    description: 'Espresso kaya rasa dipadu dengan steamed fresh milk yang lembut dengan microfoam halus.'
  },
  {
    id: 'prod-2',
    name: 'Kopi Susu Gula Aren',
    category: 'Espresso Based',
    price: 22000,
    available: true,
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&auto=format&fit=crop&q=80',
    description: 'Signature Kedai Rumbur: Double shot espresso, fresh milk creamy, dan sirup gula aren organik harum.'
  },
  {
    id: 'prod-3',
    name: 'Americano / Long Black',
    category: 'Espresso Based',
    price: 18000,
    available: true,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&auto=format&fit=crop&q=80',
    description: 'Espresso Arabica murni dengan air mineral panas atau dingin, rasa bersih dan segar.'
  },
  {
    id: 'prod-4',
    name: 'Cappuccino',
    category: 'Espresso Based',
    price: 26000,
    available: true,
    image: 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=500&auto=format&fit=crop&q=80',
    description: 'Komposisi seimbang espresso, steamed milk, dan foam tebal bertabur bubuk cokelat.'
  },
  {
    id: 'prod-5',
    name: 'Caramel Macchiato',
    category: 'Espresso Based',
    price: 29000,
    available: true,
    image: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=500&auto=format&fit=crop&q=80',
    description: 'Fresh milk dingin dengan sirup vanilla, espresso poured over, dan drizzle caramel lezat.'
  },
  {
    id: 'prod-6',
    name: 'Manual Brew V60 Gayo',
    category: 'Manual Brew',
    price: 28000,
    available: true,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=500&auto=format&fit=crop&q=80',
    description: 'Single origin Arabica Aceh Gayo diseduh perlahan dengan V60. Notes buah tropis dan aftertaste manis.'
  },
  {
    id: 'prod-7',
    name: 'Japanese Iced Drip',
    category: 'Manual Brew',
    price: 30000,
    available: true,
    image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500&auto=format&fit=crop&q=80',
    description: 'Seduhan pour-over langsung jatuh di atas es batu, mengunci aroma cerah kopi Arabica.'
  },
  {
    id: 'prod-8',
    name: 'Matcha Uji Latte',
    category: 'Non-Coffee',
    price: 27000,
    available: true,
    image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500&auto=format&fit=crop&q=80',
    description: 'Authentic ceremonial grade Matcha dari Kyoto dipadu dengan fresh milk lembut.'
  },
  {
    id: 'prod-9',
    name: 'Signature Dark Chocolate',
    category: 'Non-Coffee',
    price: 25000,
    available: true,
    image: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=500&auto=format&fit=crop&q=80',
    description: 'Kakao artisan Indonesia 70% dengan susu segar, tebal dan tidak terlalu manis.'
  },
  {
    id: 'prod-10',
    name: 'Butter Croissant Crispy',
    category: 'Snacks / Pastry',
    price: 20000,
    available: true,
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&auto=format&fit=crop&q=80',
    description: 'Croissant flaky berlapis mentega Prancis murni, dipanggang hangat setiap pagi.'
  },
  {
    id: 'prod-11',
    name: 'Espresso Fudge Brownies',
    category: 'Snacks / Pastry',
    price: 22000,
    available: true,
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&auto=format&fit=crop&q=80',
    description: 'Brownies padat berkilau dengan sentuhan espresso shot dan taburan sea salt.'
  }
];

const DEFAULT_RECIPES = {
  'prod-1': [
    { materialId: 'mat-1', quantity: 18 },
    { materialId: 'mat-3', quantity: 150 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-2': [
    { materialId: 'mat-1', quantity: 18 },
    { materialId: 'mat-3', quantity: 120 },
    { materialId: 'mat-5', quantity: 25 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 },
    { materialId: 'mat-12', quantity: 1 }
  ],
  'prod-3': [
    { materialId: 'mat-1', quantity: 18 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-4': [
    { materialId: 'mat-1', quantity: 18 },
    { materialId: 'mat-3', quantity: 130 },
    { materialId: 'mat-7', quantity: 2 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-5': [
    { materialId: 'mat-1', quantity: 18 },
    { materialId: 'mat-3', quantity: 140 },
    { materialId: 'mat-6', quantity: 20 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-6': [
    { materialId: 'mat-1', quantity: 15 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-7': [
    { materialId: 'mat-1', quantity: 18 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 },
    { materialId: 'mat-12', quantity: 1 }
  ],
  'prod-8': [
    { materialId: 'mat-8', quantity: 8 },
    { materialId: 'mat-3', quantity: 150 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-9': [
    { materialId: 'mat-7', quantity: 25 },
    { materialId: 'mat-3', quantity: 150 },
    { materialId: 'mat-9', quantity: 1 },
    { materialId: 'mat-11', quantity: 1 }
  ],
  'prod-10': [
    { materialId: 'mat-13', quantity: 1 }
  ],
  'prod-11': [
    { materialId: 'mat-14', quantity: 1 }
  ]
};

const DEFAULT_TRANSACTIONS = [
  {
    id: 'TRX-1001',
    orderNumber: '#01',
    timestamp: new Date(Date.now() - 3600000 * 3.5).toISOString(),
    cashierName: 'Bima (Barista)',
    orderType: 'Dine-In (Meja 02)',
    customerName: 'Arya',
    items: [
      {
        id: 'prod-2',
        name: 'Kopi Susu Gula Aren',
        price: 22000,
        quantity: 2,
        unitPrice: 22000,
        subtotal: 44000,
        modifiers: { size: 'Regular', milk: 'Fresh Milk', sugar: 'Normal', ice: 'Normal Ice', extraShot: false, notes: '' }
      },
      {
        id: 'prod-10',
        name: 'Butter Croissant Crispy',
        price: 20000,
        quantity: 1,
        unitPrice: 20000,
        subtotal: 20000,
        modifiers: { size: 'Regular', milk: 'None', sugar: 'None', ice: 'None', extraShot: false, notes: 'Dipanaskan' }
      }
    ],
    subtotal: 64000,
    tax: 6400,
    total: 70400,
    paymentMethod: 'QRIS',
    cashReceived: 70400,
    change: 0,
    status: 'COMPLETED'
  },
  {
    id: 'TRX-1002',
    orderNumber: '#02',
    timestamp: new Date(Date.now() - 3600000 * 2.2).toISOString(),
    cashierName: 'Bima (Barista)',
    orderType: 'Takeaway',
    customerName: 'Siti Rahma',
    items: [
      {
        id: 'prod-1',
        name: 'Caffè Latte',
        price: 31000,
        quantity: 1,
        unitPrice: 31000,
        subtotal: 31000,
        modifiers: { size: 'Large', milk: 'Oat Milk', sugar: 'Less Sugar', ice: 'Less Ice', extraShot: false, notes: 'Less ice please' }
      }
    ],
    subtotal: 31000,
    tax: 3100,
    total: 34100,
    paymentMethod: 'Tunai',
    cashReceived: 50000,
    change: 15900,
    status: 'COMPLETED'
  }
];

const DEFAULT_SHIFT = {
  isOpen: true,
  openedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  openedBy: 'Bima (Barista)',
  startingCash: 250000,
  notes: 'Modal laci pagi pecahan 10k, 20k, 50k'
};

// -----------------------------------------------------------------------------
// Database Helper (Persistent JSON Storage)
// -----------------------------------------------------------------------------
function initDB() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      users: DEFAULT_USERS,
      products: DEFAULT_PRODUCTS,
      materials: DEFAULT_MATERIALS,
      recipes: DEFAULT_RECIPES,
      transactions: DEFAULT_TRANSACTIONS,
      shift: DEFAULT_SHIFT
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }

  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    // Ensure users collection exists in legacy db.json
    if (!parsed.users || !Array.isArray(parsed.users) || parsed.users.length === 0) {
      parsed.users = DEFAULT_USERS;
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    return parsed;
  } catch (err) {
    console.error('Error reading DB, resetting to defaults', err);
    const initialData = {
      users: DEFAULT_USERS,
      products: DEFAULT_PRODUCTS,
      materials: DEFAULT_MATERIALS,
      recipes: DEFAULT_RECIPES,
      transactions: DEFAULT_TRANSACTIONS,
      shift: DEFAULT_SHIFT
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }
}

function readDB() {
  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    if (!parsed.users) {
      parsed.users = DEFAULT_USERS;
      writeDB(parsed);
    }
    return parsed;
  } catch (err) {
    return initDB();
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Failed to write to DB', err);
    return false;
  }
}

// -----------------------------------------------------------------------------
// Authentication & Security (HMAC-SHA256 JWT Token)
// -----------------------------------------------------------------------------
function generateToken(user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    avatar: user.avatar,
    exp: Date.now() + 24 * 60 * 60 * 1000 // 24 hours expiry
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  if (signature !== expectedSig) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch (e) {
    return null;
  }
}

// Middleware: Authenticate Bearer Token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Sesi tidak ditemukan atau belum login. Silakan login terlebih dahulu.' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Sesi telah kedaluwarsa atau token tidak valid. Silakan login kembali.' });
  }

  req.user = decoded;
  next();
}

// Middleware: Require Specific Role(s)
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Autentikasi diperlukan.' });
    }

    const userRole = (req.user.role || '').toLowerCase();
    const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());

    const isAllowed = normalizedAllowed.includes(userRole) || 
      (normalizedAllowed.includes('admin') && userRole === 'owner') ||
      (normalizedAllowed.includes('owner') && userRole === 'admin');

    if (!isAllowed) {
      return res.status(403).json({ 
        error: `Akses ditolak: Fitur ini hanya dapat diakses oleh peran ${allowedRoles.join('/')}. Anda masuk sebagai ${req.user.role}.` 
      });
    }

    next();
  };
}

// Automatic BOM Raw Material Deductions Logic on Checkout
function deductBOMForOrder(orderItems, db) {
  const materials = db.materials;
  const recipes = db.recipes;
  const deductionsLog = [];

  orderItems.forEach(cartItem => {
    const prodId = cartItem.id;
    const qty = cartItem.quantity || 1;
    const recipe = recipes[prodId] || [];

    const isLarge = cartItem.modifiers?.size === 'Large';
    const isOatMilk = cartItem.modifiers?.milk === 'Oat Milk';
    const hasExtraShot = cartItem.modifiers?.extraShot === true;

    recipe.forEach(item => {
      let targetMatId = item.materialId;
      let deductAmount = item.quantity * qty;

      if (targetMatId === 'mat-3' && isOatMilk) {
        targetMatId = 'mat-4'; // Switch Fresh Milk -> Oat Milk
      }
      if (targetMatId === 'mat-9' && isLarge) {
        targetMatId = 'mat-10'; // Switch 12oz -> 16oz cup
      }

      const material = materials.find(m => m.id === targetMatId);
      if (material) {
        material.stock = Math.max(0, material.stock - deductAmount);
        deductionsLog.push({
          materialName: material.name,
          amount: deductAmount,
          unit: material.unit,
          remaining: material.stock
        });
      }
    });

    if (hasExtraShot) {
      const coffeeMat = materials.find(m => m.id === 'mat-1');
      if (coffeeMat) {
        const extraAmount = 9 * qty;
        coffeeMat.stock = Math.max(0, coffeeMat.stock - extraAmount);
        deductionsLog.push({
          materialName: `${coffeeMat.name} (Extra Shot)`,
          amount: extraAmount,
          unit: coffeeMat.unit,
          remaining: coffeeMat.stock
        });
      }
    }
  });

  return deductionsLog;
}

// -----------------------------------------------------------------------------
// REST API Endpoints (Express.js)
// -----------------------------------------------------------------------------

// System Health & Info (Public)
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    brand: 'KEDAI RUMBUR',
    version: '2.1.0',
    backend: 'Node.js + Express.js with JWT Auth & RBAC',
    timestamp: new Date().toISOString()
  });
});

// Full state sync (Authenticated)
app.get('/api/sync', authenticateToken, (req, res) => {
  const db = readDB();
  const safeData = {
    products: db.products || [],
    materials: db.materials || [],
    recipes: db.recipes || {},
    transactions: db.transactions || [],
    shift: db.shift || DEFAULT_SHIFT
  };
  // Only include user list for admin/owner
  if (req.user.role === 'admin' || req.user.role === 'owner') {
    safeData.users = (db.users || []).map(u => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      pin: u.pin,
      avatar: u.avatar,
      status: u.status,
      createdAt: u.createdAt
    }));
  }
  res.json(safeData);
});

// -----------------------------------------------------------------------------
// AUTHENTICATION & SESSION ENDPOINTS
// -----------------------------------------------------------------------------

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { username, pin } = req.body;
  if (!username || !pin) {
    return res.status(400).json({ error: 'Username dan PIN / Password wajib diisi!' });
  }

  const db = readDB();
  const inputUser = String(username).trim().toLowerCase();
  const inputPin = String(pin).trim();

  // Find user by username or full name or default aliases
  const user = (db.users || []).find(u => 
    u.username.toLowerCase() === inputUser || 
    u.name.toLowerCase() === inputUser ||
    (inputUser === 'kasir' && u.role === 'kasir') ||
    (inputUser === 'admin' && (u.role === 'admin' || u.role === 'owner'))
  );

  if (!user) {
    return res.status(401).json({ error: 'Pengguna tidak ditemukan. Periksa kembali username / ID Anda.' });
  }

  if (String(user.pin).trim() !== inputPin) {
    return res.status(401).json({ error: 'PIN / Password salah! Silakan periksa kembali.' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'Akun Anda berstatus nonaktif. Silakan hubungi Admin / Owner.' });
  }

  const token = generateToken(user);
  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      status: user.status
    }
  });
});

// GET /api/auth/me (Verify active session)
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const db = readDB();
  const user = (db.users || []).find(u => u.id === req.user.id);
  if (!user) {
    return res.json({ user: req.user });
  }
  res.json({
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      status: user.status
    }
  });
});

// POST /api/auth/logout
app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Berhasil keluar dari sesi POS Kedai Rumbur.' });
});

// -----------------------------------------------------------------------------
// USER MANAGEMENT & ROLE SETTINGS (ADMIN ONLY)
// -----------------------------------------------------------------------------

// GET /api/users
app.get('/api/users', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  res.json(db.users || []);
});

// POST /api/users (Add new employee/user)
app.post('/api/users', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const { name, username, role, pin, avatar } = req.body;

  if (!name || !username || !pin) {
    return res.status(400).json({ error: 'Nama, username, dan PIN wajib diisi!' });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  if ((db.users || []).some(u => u.username.toLowerCase() === cleanUsername)) {
    return res.status(400).json({ error: `Username "${cleanUsername}" sudah digunakan oleh karyawan lain!` });
  }

  const newUser = {
    id: 'usr-' + Date.now(),
    username: cleanUsername,
    name: String(name).trim(),
    role: role === 'admin' ? 'admin' : 'kasir',
    pin: String(pin).trim(),
    avatar: avatar || (role === 'admin' ? '👑' : '☕'),
    status: 'active',
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  writeDB(db);
  res.status(201).json(newUser);
});

// PUT /api/users/:id (Edit employee/user)
app.put('/api/users/:id', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const index = (db.users || []).findIndex(u => u.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  }

  const existing = db.users[index];
  const { name, username, role, pin, avatar, status } = req.body;

  if (username && username.toLowerCase() !== existing.username.toLowerCase()) {
    if (db.users.some(u => u.id !== existing.id && u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).json({ error: 'Username sudah digunakan oleh akun lain' });
    }
  }

  // Prevent demoting self if sole active admin
  if (existing.id === req.user.id && role && role !== existing.role) {
    const adminCount = db.users.filter(u => (u.role === 'admin' || u.role === 'owner') && u.status === 'active').length;
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Tidak dapat mengubah peran Anda sendiri karena Anda satu-satunya admin aktif!' });
    }
  }

  db.users[index] = {
    ...existing,
    name: name ? String(name).trim() : existing.name,
    username: username ? String(username).trim().toLowerCase() : existing.username,
    role: role ? (role === 'admin' ? 'admin' : 'kasir') : existing.role,
    pin: pin ? String(pin).trim() : existing.pin,
    avatar: avatar || existing.avatar,
    status: status || existing.status,
    updatedAt: new Date().toISOString()
  };

  writeDB(db);
  res.json(db.users[index]);
});

// DELETE /api/users/:id (Remove employee/user)
app.delete('/api/users/:id', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const userToDelete = (db.users || []).find(u => u.id === req.params.id);
  if (!userToDelete) {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  }

  if (userToDelete.id === req.user.id) {
    return res.status(400).json({ error: 'Tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan!' });
  }

  if (userToDelete.role === 'admin' || userToDelete.role === 'owner') {
    const adminCount = db.users.filter(u => u.role === 'admin' || u.role === 'owner').length;
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Tidak dapat menghapus admin terakhir pada sistem!' });
    }
  }

  db.users = db.users.filter(u => u.id !== req.params.id);
  writeDB(db);
  res.json({ success: true, message: `Akun ${userToDelete.name} berhasil dihapus.` });
});

// -----------------------------------------------------------------------------
// MENU & CATALOG ENDPOINTS (RBAC PROTECTED)
// -----------------------------------------------------------------------------
// Kasir & Admin can view products
app.get('/api/products', (req, res) => {
  const db = readDB();
  res.json(db.products || []);
});

// Only Admin can add products
app.post('/api/products', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const newProduct = {
    id: req.body.id || 'prod-' + (db.products.length + 1),
    name: req.body.name,
    category: req.body.category || 'Espresso Based',
    price: Number(req.body.price) || 0,
    available: req.body.available !== false,
    image: req.body.image || 'https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80',
    description: req.body.description || ''
  };

  db.products.push(newProduct);
  writeDB(db);
  res.status(201).json(newProduct);
});

// Only Admin can update products (or toggle availability)
app.put('/api/products/:id', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const index = db.products.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Produk tidak ditemukan' });
  }

  db.products[index] = {
    ...db.products[index],
    ...req.body,
    price: Number(req.body.price !== undefined ? req.body.price : db.products[index].price)
  };

  writeDB(db);
  res.json(db.products[index]);
});

// Only Admin can delete products
app.delete('/api/products/:id', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  db.products = db.products.filter(p => p.id !== req.params.id);
  writeDB(db);
  res.json({ success: true, message: 'Produk berhasil dihapus' });
});

// -----------------------------------------------------------------------------
// RAW MATERIALS & INVENTORY ENDPOINTS (RBAC PROTECTED)
// -----------------------------------------------------------------------------
// Kasir & Admin can view materials
app.get('/api/materials', (req, res) => {
  const db = readDB();
  res.json(db.materials || []);
});

// Only Admin can create new raw materials
app.post('/api/materials', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const newMaterial = {
    id: req.body.id || 'mat-' + (db.materials.length + 1),
    name: req.body.name,
    category: req.body.category || 'Biji Kopi',
    stock: Number(req.body.stock) || 0,
    unit: req.body.unit || 'g',
    minStock: Number(req.body.minStock) || 0,
    costPerUnit: Number(req.body.costPerUnit) || 0
  };

  db.materials.push(newMaterial);
  writeDB(db);
  res.status(201).json(newMaterial);
});

// Only Admin can update raw material specs and base cost
app.put('/api/materials/:id', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const index = db.materials.findIndex(m => m.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Bahan baku tidak ditemukan' });
  }

  db.materials[index] = {
    ...db.materials[index],
    ...req.body,
    stock: Number(req.body.stock !== undefined ? req.body.stock : db.materials[index].stock),
    minStock: Number(req.body.minStock !== undefined ? req.body.minStock : db.materials[index].minStock),
    costPerUnit: Number(req.body.costPerUnit !== undefined ? req.body.costPerUnit : db.materials[index].costPerUnit)
  };

  writeDB(db);
  res.json(db.materials[index]);
});

// Restock allows authenticated users (Kasir & Admin)
app.post('/api/materials/:id/restock', authenticateToken, (req, res) => {
  const db = readDB();
  const material = db.materials.find(m => m.id === req.params.id);
  if (!material) {
    return res.status(404).json({ error: 'Bahan baku tidak ditemukan' });
  }

  const amount = Number(req.body.amount) || 0;
  material.stock += amount;
  writeDB(db);

  res.json({ success: true, material, amountAdded: amount });
});

// Only Admin can delete raw material
app.delete('/api/materials/:id', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  db.materials = db.materials.filter(m => m.id !== req.params.id);
  writeDB(db);
  res.json({ success: true, message: 'Bahan baku berhasil dihapus' });
});

// -----------------------------------------------------------------------------
// BILL OF MATERIALS (BOM) RECIPES (RBAC PROTECTED)
// -----------------------------------------------------------------------------
app.get('/api/recipes', (req, res) => {
  const db = readDB();
  res.json(db.recipes || {});
});

// Only Admin can edit recipes & HPP formulas
app.put('/api/recipes/:productId', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const db = readDB();
  const prodId = req.params.productId;
  db.recipes[prodId] = req.body.ingredients || [];
  writeDB(db);
  res.json({ success: true, productId: prodId, ingredients: db.recipes[prodId] });
});

// -----------------------------------------------------------------------------
// TRANSACTIONS & CHECKOUT (KASIR & ADMIN)
// -----------------------------------------------------------------------------
app.get('/api/transactions', authenticateToken, (req, res) => {
  const db = readDB();
  res.json(db.transactions || []);
});

app.post('/api/transactions', authenticateToken, (req, res) => {
  const db = readDB();
  const cartItems = req.body.items || [];

  if (cartItems.length === 0) {
    return res.status(400).json({ error: 'Pesanan tidak boleh kosong' });
  }

  // 1. Perform atomic server-side BOM raw material deduction
  const deductions = deductBOMForOrder(cartItems, db);

  // 2. Generate and store transaction record
  const newOrderNum = '#' + String((db.transactions || []).length + 1).padStart(2, '0');
  const newTransaction = {
    id: req.body.id || 'TRX-' + (1000 + (db.transactions || []).length + 1),
    orderNumber: newOrderNum,
    timestamp: req.body.timestamp || new Date().toISOString(),
    cashierName: req.user ? req.user.name : (req.body.cashierName || 'Kasir'),
    orderType: req.body.orderType || 'Dine-In',
    customerName: req.body.customerName || 'Pelanggan',
    items: cartItems,
    subtotal: Number(req.body.subtotal) || 0,
    tax: Number(req.body.tax) || 0,
    total: Number(req.body.total) || 0,
    paymentMethod: req.body.paymentMethod || 'Tunai',
    cashReceived: Number(req.body.cashReceived) || Number(req.body.total) || 0,
    change: Number(req.body.change) || 0,
    status: 'COMPLETED'
  };

  db.transactions.unshift(newTransaction);
  writeDB(db);

  res.status(201).json({
    success: true,
    transaction: newTransaction,
    deductions: deductions,
    updatedMaterials: db.materials
  });
});

// -----------------------------------------------------------------------------
// SHIFT & CASH DRAWER (KASIR & ADMIN)
// -----------------------------------------------------------------------------
app.get('/api/shift', (req, res) => {
  const db = readDB();
  res.json(db.shift || DEFAULT_SHIFT);
});

app.post('/api/shift/open', authenticateToken, (req, res) => {
  const db = readDB();
  db.shift = {
    isOpen: true,
    openedAt: new Date().toISOString(),
    openedBy: req.user ? req.user.name : (req.body.openedBy || 'Kasir (Barista)'),
    startingCash: Number(req.body.startingCash) || 250000,
    notes: req.body.notes || ''
  };
  writeDB(db);
  res.json({ success: true, shift: db.shift });
});

app.post('/api/shift/close', authenticateToken, (req, res) => {
  const db = readDB();
  db.shift = {
    ...db.shift,
    isOpen: false,
    closedAt: new Date().toISOString(),
    closedBy: req.user ? req.user.name : (req.body.closedBy || 'Kasir'),
    physicalCash: Number(req.body.physicalCash) || 0,
    difference: Number(req.body.difference) || 0,
    notes: req.body.notes || db.shift.notes
  };
  writeDB(db);
  res.json({ success: true, shift: db.shift });
});

// -----------------------------------------------------------------------------
// RESET DATABASE (ADMIN ONLY)
// -----------------------------------------------------------------------------
app.post('/api/reset', authenticateToken, requireRole('admin', 'owner'), (req, res) => {
  const defaultData = {
    users: DEFAULT_USERS,
    products: DEFAULT_PRODUCTS,
    materials: DEFAULT_MATERIALS,
    recipes: DEFAULT_RECIPES,
    transactions: DEFAULT_TRANSACTIONS,
    shift: DEFAULT_SHIFT
  };
  writeDB(defaultData);
  res.json({ success: true, message: 'Data berhasil direset ke kondisi awal', data: defaultData });
});

// -----------------------------------------------------------------------------
// Static Web Serving & SPA Fallback
// -----------------------------------------------------------------------------
app.use(express.static(path.join(__dirname)));

// Fallback to index.html for SPA routing (Express 5 compatible)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Initialize database file on startup
initDB();

// Start Server
const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n☕ ========================================================`);
  console.log(`   KEDAI RUMBUR - WEB POS & INVENTORY CONTROL SYSTEM`);
  console.log(`   Backend: Node.js + Express.js`);
  console.log(`   Security: HMAC-SHA256 JWT Authentication & RBAC`);
  console.log(`   Database: File JSON Persisten (data/db.json)`);
  console.log(`   Server berjalan di: http://localhost:${PORT} (http://127.0.0.1:${PORT})`);
  console.log(`   Auth Ready:`);
  console.log(`     • POST /api/auth/login    • GET /api/auth/me`);
  console.log(`     • GET  /api/users         • POST /api/users`);
  console.log(`===========================================================\n`);
});

module.exports = { app, server, readDB, writeDB, initDB };
