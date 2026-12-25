/**
 * Data Service & Backend API Bridge for Kedai Rumbur
 * Connects Vue.js Frontend to Node.js + Express.js Backend API
 * Features: JWT Authentication, Role-based API headers, User Management,
 * and automatic fallback to LocalStorage (Offline-First Architecture).
 */

const STORAGE_KEYS = {
  PRODUCTS: 'kedai_rumbur_products_v2',
  MATERIALS: 'kedai_rumbur_materials_v2',
  RECIPES: 'kedai_rumbur_recipes_v2',
  TRANSACTIONS: 'kedai_rumbur_transactions_v2',
  SHIFT: 'kedai_rumbur_shift_v2',
  AUTH: 'kedai_rumbur_auth_v2',
  TOKEN: 'kedai_rumbur_token_v2',
  USERS: 'kedai_rumbur_users_v2',
  SETTINGS: 'kedai_rumbur_settings_v2'
};

const API_BASE = '/api';

const DEFAULT_USERS = [
  {
    id: 'usr-admin-1',
    username: 'admin',
    name: 'Raka (Owner / Manager)',
    role: 'admin',
    pin: '9999',
    avatar: '👑',
    status: 'active'
  },
  {
    id: 'usr-kasir-1',
    username: 'kasir',
    name: 'Bima (Barista)',
    role: 'kasir',
    pin: '1234',
    avatar: '☕',
    status: 'active'
  },
  {
    id: 'usr-kasir-2',
    username: 'siti',
    name: 'Siti Rahma (Kasir Siang)',
    role: 'kasir',
    pin: '2345',
    avatar: '☕',
    status: 'active'
  }
];

const DataService = {
  isOnlineWithServer: false,

  init() {
    // Initial local cache check
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      this.saveUsers(DEFAULT_USERS);
    }
  },

  // Token Management
  getToken() {
    return localStorage.getItem(STORAGE_KEYS.TOKEN) || '';
  },

  setToken(token) {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
    }
  },

  clearToken() {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  },

  getAuthHeaders(extraHeaders = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...extraHeaders
    };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  // ---------------------------------------------------------------------------
  // Authentication API Methods
  // ---------------------------------------------------------------------------
  async apiLogin(credentials) {
    const { username, pin } = credentials;

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, pin })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login gagal. Periksa username dan PIN Anda.');
      }

      this.isOnlineWithServer = true;
      this.setToken(data.token);
      localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(data.user));
      return data;
    } catch (err) {
      // If server is unreachable, attempt local offline authentication
      if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        console.warn('Backend server unreachable, trying offline credentials...');
        const users = this.getUsers();
        const inputUser = String(username).trim().toLowerCase();
        const inputPin = String(pin).trim();

        const match = users.find(u => 
          u.username.toLowerCase() === inputUser || 
          u.name.toLowerCase() === inputUser ||
          (inputUser === 'kasir' && u.role === 'kasir') ||
          (inputUser === 'admin' && (u.role === 'admin' || u.role === 'owner'))
        );

        if (!match) {
          throw new Error('Pengguna tidak ditemukan dalam basis data.');
        }

        if (String(match.pin).trim() !== inputPin) {
          throw new Error('PIN / Password salah!');
        }

        if (match.status === 'inactive') {
          throw new Error('Akun berstatus nonaktif.');
        }

        const offlineUser = {
          id: match.id,
          username: match.username,
          name: match.name,
          role: match.role,
          avatar: match.avatar,
          status: match.status
        };

        const offlineToken = 'offline-token-' + Date.now();
        this.setToken(offlineToken);
        localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(offlineUser));
        return { success: true, token: offlineToken, user: offlineUser, offline: true };
      }

      throw err;
    }
  },

  async apiGetMe() {
    const token = this.getToken();
    if (!token) return null;

    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: this.getAuthHeaders(),
        cache: 'no-store'
      });

      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(data.user));
          return data.user;
        }
      } else if (res.status === 401) {
        this.clearToken();
        localStorage.removeItem(STORAGE_KEYS.AUTH);
        return null;
      }
    } catch (e) {
      // Offline fallback: return cached user
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH));
      } catch (err) {
        return null;
      }
    }
    return null;
  },

  async apiLogout() {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });
    } catch (e) {}

    this.clearToken();
    localStorage.removeItem(STORAGE_KEYS.AUTH);
  },

  // ---------------------------------------------------------------------------
  // User Management & Role Settings (Admin Only)
  // ---------------------------------------------------------------------------
  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || DEFAULT_USERS;
    } catch (e) {
      return DEFAULT_USERS;
    }
  },

  saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },

  async apiGetUsers() {
    try {
      const res = await fetch(`${API_BASE}/users`, {
        headers: this.getAuthHeaders(),
        cache: 'no-store'
      });

      if (res.ok) {
        const users = await res.json();
        this.saveUsers(users);
        return users;
      } else if (res.status === 403) {
        throw new Error('Akses Ditolak: Hanya Admin / Owner yang dapat mengelola pengguna.');
      }
    } catch (e) {
      if (e.message.includes('Akses Ditolak')) throw e;
    }
    return this.getUsers();
  },

  async apiCreateUser(userData) {
    try {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(userData)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan pengguna baru.');
      }

      const users = this.getUsers();
      users.push(data);
      this.saveUsers(users);
      return data;
    } catch (e) {
      if (!e.message.includes('Failed to fetch')) throw e;
      // Local fallback
      const users = this.getUsers();
      const localNew = { ...userData, id: 'usr-' + Date.now(), createdAt: new Date().toISOString() };
      users.push(localNew);
      this.saveUsers(users);
      return localNew;
    }
  },

  async apiUpdateUser(userId, userData) {
    try {
      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(userData)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui pengguna.');
      }

      const users = this.getUsers().map(u => u.id === userId ? { ...u, ...data } : u);
      this.saveUsers(users);
      return data;
    } catch (e) {
      if (!e.message.includes('Failed to fetch')) throw e;
      const users = this.getUsers().map(u => u.id === userId ? { ...u, ...userData } : u);
      this.saveUsers(users);
      return { id: userId, ...userData };
    }
  },

  async apiDeleteUser(userId) {
    try {
      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus pengguna.');
      }

      const users = this.getUsers().filter(u => u.id !== userId);
      this.saveUsers(users);
      return data;
    } catch (e) {
      if (!e.message.includes('Failed to fetch')) throw e;
      const users = this.getUsers().filter(u => u.id !== userId);
      this.saveUsers(users);
      return { success: true };
    }
  },

  // ---------------------------------------------------------------------------
  // Data Sync & State
  // ---------------------------------------------------------------------------
  async checkBackendHealth() {
    try {
      const res = await fetch(`${API_BASE}/status`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        this.isOnlineWithServer = true;
        return data;
      }
    } catch (e) {
      this.isOnlineWithServer = false;
    }
    return null;
  },

  async syncFromServer() {
    try {
      const res = await fetch(`${API_BASE}/sync`, {
        headers: this.getAuthHeaders(),
        cache: 'no-store'
      });
      if (res.ok) {
        const serverDB = await res.json();
        this.isOnlineWithServer = true;
        if (serverDB.products) this.saveProducts(serverDB.products);
        if (serverDB.materials) this.saveMaterials(serverDB.materials);
        if (serverDB.recipes) this.saveRecipes(serverDB.recipes);
        if (serverDB.transactions) this.saveTransactions(serverDB.transactions);
        if (serverDB.shift) this.saveShift(serverDB.shift);
        if (serverDB.users) this.saveUsers(serverDB.users);
        return serverDB;
      }
    } catch (e) {
      this.isOnlineWithServer = false;
    }
    return null;
  },

  resetAll() {
    fetch(`${API_BASE}/reset`, {
      method: 'POST',
      headers: this.getAuthHeaders()
    }).catch(() => {});
  },

  // ---------------------------------------------------------------------------
  // Products API
  // ---------------------------------------------------------------------------
  getProducts() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
    } catch (e) {
      return [];
    }
  },

  saveProducts(products) {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },

  async apiCreateProduct(product) {
    this.saveProducts([...this.getProducts(), product]);
    try {
      const res = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(product)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return product;
  },

  async apiUpdateProduct(product) {
    const list = this.getProducts().map(p => p.id === product.id ? product : p);
    this.saveProducts(list);
    try {
      const res = await fetch(`${API_BASE}/products/${product.id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(product)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return product;
  },

  async apiDeleteProduct(productId) {
    const list = this.getProducts().filter(p => p.id !== productId);
    this.saveProducts(list);
    try {
      await fetch(`${API_BASE}/products/${productId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });
    } catch (e) {}
  },

  // ---------------------------------------------------------------------------
  // Materials API
  // ---------------------------------------------------------------------------
  getMaterials() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.MATERIALS)) || [];
    } catch (e) {
      return [];
    }
  },

  saveMaterials(materials) {
    localStorage.setItem(STORAGE_KEYS.MATERIALS, JSON.stringify(materials));
  },

  async apiCreateMaterial(material) {
    this.saveMaterials([...this.getMaterials(), material]);
    try {
      const res = await fetch(`${API_BASE}/materials`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(material)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return material;
  },

  async apiUpdateMaterial(material) {
    const list = this.getMaterials().map(m => m.id === material.id ? material : m);
    this.saveMaterials(list);
    try {
      const res = await fetch(`${API_BASE}/materials/${material.id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(material)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return material;
  },

  async apiRestockMaterial(materialId, amount) {
    const materials = this.getMaterials();
    const target = materials.find(m => m.id === materialId);
    if (target) {
      target.stock += Number(amount);
      this.saveMaterials(materials);
    }
    try {
      const res = await fetch(`${API_BASE}/materials/${materialId}/restock`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ amount: Number(amount) })
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return { material: target };
  },

  async apiDeleteMaterial(materialId) {
    const list = this.getMaterials().filter(m => m.id !== materialId);
    this.saveMaterials(list);
    try {
      await fetch(`${API_BASE}/materials/${materialId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });
    } catch (e) {}
  },

  // ---------------------------------------------------------------------------
  // Recipes API
  // ---------------------------------------------------------------------------
  getRecipes() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES)) || {};
    } catch (e) {
      return {};
    }
  },

  saveRecipes(recipes) {
    localStorage.setItem(STORAGE_KEYS.RECIPES, JSON.stringify(recipes));
  },

  async apiSaveRecipe(productId, ingredients) {
    const recipes = this.getRecipes();
    recipes[productId] = ingredients;
    this.saveRecipes(recipes);
    try {
      await fetch(`${API_BASE}/recipes/${productId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ ingredients })
      });
    } catch (e) {}
  },

  // ---------------------------------------------------------------------------
  // Transactions API
  // ---------------------------------------------------------------------------
  getTransactions() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) || [];
    } catch (e) {
      return [];
    }
  },

  saveTransactions(transactions) {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  },

  async apiProcessTransaction(transactionData) {
    try {
      const res = await fetch(`${API_BASE}/transactions`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(transactionData)
      });

      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          const currentTrxs = this.getTransactions();
          currentTrxs.unshift(result.transaction);
          this.saveTransactions(currentTrxs);
          if (result.updatedMaterials) {
            this.saveMaterials(result.updatedMaterials);
          }
          return {
            transaction: result.transaction,
            deductions: result.deductions
          };
        }
      }
    } catch (e) {
      console.warn('Backend unavailable, executing client-side BOM deduction fallback');
    }

    // Client-side fallback BOM deduction
    const deductions = this.deductInventoryForOrder(transactionData.items);
    const trxs = this.getTransactions();
    trxs.unshift(transactionData);
    this.saveTransactions(trxs);

    return {
      transaction: transactionData,
      deductions: deductions
    };
  },

  // ---------------------------------------------------------------------------
  // Shift API
  // ---------------------------------------------------------------------------
  getShift() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SHIFT)) || { isOpen: false, startingCash: 250000 };
    } catch (e) {
      return { isOpen: false, startingCash: 250000 };
    }
  },

  saveShift(shift) {
    localStorage.setItem(STORAGE_KEYS.SHIFT, JSON.stringify(shift));
  },

  async apiOpenShift(shiftData) {
    this.saveShift(shiftData);
    try {
      const res = await fetch(`${API_BASE}/shift/open`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(shiftData)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return { shift: shiftData };
  },

  async apiCloseShift(shiftData) {
    this.saveShift(shiftData);
    try {
      const res = await fetch(`${API_BASE}/shift/close`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(shiftData)
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return { shift: shiftData };
  },

  // Client-side fallback BOM deduction
  deductInventoryForOrder(orderItems) {
    const materials = this.getMaterials();
    const recipes = this.getRecipes();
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
          targetMatId = 'mat-4';
        }
        if (targetMatId === 'mat-9' && isLarge) {
          targetMatId = 'mat-10';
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

    this.saveMaterials(materials);
    return deductionsLog;
  }
};

// Initialize right away
DataService.init();
