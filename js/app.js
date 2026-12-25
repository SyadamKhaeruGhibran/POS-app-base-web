/**
 * KEDAI RUMBUR - Web POS & Inventory Management System
 * Migrated to Vue.js (Vue 3 Reactive Application)
 */

const { createApp, ref, reactive, computed, onMounted, nextTick } = Vue;

const Utils = {
  formatIDR(num) {
    if (isNaN(num) || num === null || num === undefined) return 'Rp 0';
    return 'Rp ' + Number(num).toLocaleString('id-ID');
  },

  formatDateTime(isoStr) {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoStr;
    }
  },

  formatDate(isoStr) {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch (e) {
      return isoStr;
    }
  }
};

const app = createApp({
  setup() {
    // -------------------------------------------------------------------------
    // Core Application State & Navigation
    // -------------------------------------------------------------------------
    const currentScreen = ref('login'); // login, dashboard, pos, inventory, bom, menu, reports, users
    const currentUser = ref(null); // { id, name, username, role: 'kasir' | 'admin' | 'owner', avatar, status }
    const loginSelectedRole = ref('kasir');
    const loginUsername = ref('kasir');
    const loginPassword = ref('1234');
    const showPassword = ref(false);
    const loginLoading = ref(false);
    const loginErrorMessage = ref('');

    // Computed Roles & Permissions
    const isAdmin = computed(() => {
      const role = currentUser.value?.role;
      return role === 'admin' || role === 'owner';
    });

    const isKasir = computed(() => {
      return currentUser.value?.role === 'kasir';
    });

    // Toast Notification State
    const toast = reactive({
      show: false,
      message: '',
      type: 'info', // success, error, info
      timer: null
    });

    const showToast = (message, type = 'info') => {
      toast.message = message;
      toast.type = type;
      toast.show = true;
      if (toast.timer) clearTimeout(toast.timer);
      toast.timer = setTimeout(() => {
        toast.show = false;
      }, 3200);
    };

    // -------------------------------------------------------------------------
    // Data Store (Synced with DataService / localStorage)
    // -------------------------------------------------------------------------
    const products = ref([]);
    const materials = ref([]);
    const recipes = ref({});
    const transactions = ref([]);
    const shift = ref({
      isOpen: true,
      openedAt: new Date().toISOString(),
      openedBy: 'Bima (Barista)',
      startingCash: 250000,
      notes: ''
    });

    const loadDataFromStorage = async () => {
      DataService.init();
      products.value = DataService.getProducts();
      materials.value = DataService.getMaterials();
      recipes.value = DataService.getRecipes();
      transactions.value = DataService.getTransactions();
      shift.value = DataService.getShift();

      // Check active authentication session via Token
      try {
        const me = await DataService.apiGetMe();
        if (me && me.role) {
          currentUser.value = me;
          if (currentScreen.value === 'login') {
            currentScreen.value = (me.role === 'admin' || me.role === 'owner') ? 'dashboard' : 'pos';
          }
        } else {
          const savedUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH));
          if (savedUser && savedUser.role) {
            currentUser.value = savedUser;
            if (currentScreen.value === 'login') {
              currentScreen.value = (savedUser.role === 'admin' || savedUser.role === 'owner') ? 'dashboard' : 'pos';
            }
          }
        }
      } catch (e) {
        console.warn('Session verification fallback to local:', e);
      }

      // Background sync with Node.js + Express.js Backend API
      const serverData = await DataService.syncFromServer();
      if (serverData) {
        if (serverData.products) products.value = serverData.products;
        if (serverData.materials) materials.value = serverData.materials;
        if (serverData.recipes) recipes.value = serverData.recipes;
        if (serverData.transactions) transactions.value = serverData.transactions;
        if (serverData.shift) shift.value = serverData.shift;
      }

      if (isAdmin.value) {
        loadUsers();
      }
    };

    const syncProducts = () => {
      DataService.saveProducts(products.value);
    };

    const syncMaterials = () => {
      DataService.saveMaterials(materials.value);
    };

    const syncRecipes = () => {
      DataService.saveRecipes(recipes.value);
    };

    const syncTransactions = () => {
      DataService.saveTransactions(transactions.value);
    };

    const syncShift = () => {
      DataService.saveShift(shift.value);
    };

    // -------------------------------------------------------------------------
    // Navigation & Auth Methods
    // -------------------------------------------------------------------------
    const setLoginRole = (role) => {
      loginSelectedRole.value = role;
      loginErrorMessage.value = '';
      SoundEffects.click();
      if (role === 'kasir') {
        loginUsername.value = 'kasir';
        loginPassword.value = '1234';
      } else {
        loginUsername.value = 'admin';
        loginPassword.value = '9999';
      }
    };

    const togglePasswordVisibility = () => {
      showPassword.value = !showPassword.value;
    };

    const handleLogin = async () => {
      if (!loginUsername.value || !loginPassword.value) {
        loginErrorMessage.value = 'Silakan isi username dan PIN!';
        return;
      }

      loginLoading.value = true;
      loginErrorMessage.value = '';

      try {
        const res = await DataService.apiLogin({
          username: loginUsername.value,
          pin: loginPassword.value
        });

        currentUser.value = res.user;
        SoundEffects.success();
        showToast(`Selamat datang, ${res.user.name}!`, 'success');

        if (isAdmin.value) {
          currentScreen.value = 'dashboard';
          loadUsers();
        } else {
          currentScreen.value = 'pos';
        }
      } catch (err) {
        loginErrorMessage.value = err.message || 'Login gagal. Periksa username dan PIN.';
        SoundEffects.error();
        showToast(loginErrorMessage.value, 'error');
      } finally {
        loginLoading.value = false;
      }
    };

    const loginDemo = async (role) => {
      setLoginRole(role);
      await handleLogin();
    };

    const logout = async () => {
      if (confirm('Keluar dari sistem Kedai Rumbur POS?')) {
        try {
          await DataService.apiLogout();
        } catch (e) {}
        currentUser.value = null;
        DataService.clearToken();
        localStorage.removeItem(STORAGE_KEYS.AUTH);
        SoundEffects.click();
        showToast('Anda telah keluar dari sistem.', 'info');
        currentScreen.value = 'login';
      }
    };

    const navigateTo = (screenId) => {
      const adminOnlyScreens = ['dashboard', 'menu', 'bom', 'reports', 'users'];
      if (!isAdmin.value && adminOnlyScreens.includes(screenId)) {
        SoundEffects.error();
        showToast('Akses Ditolak: Halaman ini memerlukan hak akses Admin / Owner!', 'error');
        return;
      }
      currentScreen.value = screenId;
      SoundEffects.click();

      if (screenId === 'users' && isAdmin.value) {
        loadUsers();
      }
    };

    const resetDemoData = () => {
      if (confirm('Kembalikan seluruh data transaksi, bahan baku, dan menu ke kondisi awal (Reset Demo Data)?')) {
        DataService.resetAll();
        loadDataFromStorage();
        SoundEffects.success();
        showToast('Data demo berhasil direset ke setelan awal!', 'success');
      }
    };

    // -------------------------------------------------------------------------
    // User & Role Management State & Methods (Admin Only)
    // -------------------------------------------------------------------------
    const usersList = ref([]);
    const usersLoading = ref(false);
    const userSearchQuery = ref('');
    const userRoleFilter = ref('Semua');
    const showUserModal = ref(false);
    const userFormMode = ref('add'); // 'add' | 'edit'
    const showUserPin = ref(false);
    const userFormData = reactive({
      id: '',
      username: '',
      name: '',
      role: 'kasir',
      pin: '',
      avatar: '☕',
      status: 'active'
    });

    const loadUsers = async () => {
      if (!isAdmin.value) return;
      usersLoading.value = true;
      try {
        const list = await DataService.apiGetUsers();
        usersList.value = list || [];
      } catch (err) {
        showToast(err.message || 'Gagal memuat daftar pengguna', 'error');
      } finally {
        usersLoading.value = false;
      }
    };

    const totalUsersCount = computed(() => usersList.value.length);
    const activeUsersCount = computed(() => usersList.value.filter(u => u.status === 'active').length);
    const adminUsersCount = computed(() => usersList.value.filter(u => u.role === 'admin' || u.role === 'owner').length);
    const kasirUsersCount = computed(() => usersList.value.filter(u => u.role === 'kasir').length);

    const filteredUsers = computed(() => {
      let list = usersList.value;
      if (userRoleFilter.value !== 'Semua') {
        const roleTarget = userRoleFilter.value.toLowerCase();
        list = list.filter(u => {
          if (roleTarget === 'admin') return u.role === 'admin' || u.role === 'owner';
          return u.role === roleTarget;
        });
      }
      if (userSearchQuery.value.trim()) {
        const q = userSearchQuery.value.toLowerCase().trim();
        list = list.filter(u => 
          (u.name && u.name.toLowerCase().includes(q)) || 
          (u.username && u.username.toLowerCase().includes(q))
        );
      }
      return list;
    });

    const openAddUserModal = () => {
      userFormMode.value = 'add';
      userFormData.id = '';
      userFormData.username = '';
      userFormData.name = '';
      userFormData.role = 'kasir';
      userFormData.pin = '';
      userFormData.avatar = '☕';
      userFormData.status = 'active';
      showUserPin.value = false;
      showUserModal.value = true;
    };

    const openEditUserModal = (user) => {
      userFormMode.value = 'edit';
      userFormData.id = user.id;
      userFormData.username = user.username;
      userFormData.name = user.name;
      userFormData.role = (user.role === 'owner') ? 'admin' : user.role;
      userFormData.pin = user.pin;
      userFormData.avatar = user.avatar || (user.role === 'admin' || user.role === 'owner' ? '👑' : '☕');
      userFormData.status = user.status || 'active';
      showUserPin.value = false;
      showUserModal.value = true;
    };

    const closeUserModal = () => {
      showUserModal.value = false;
    };

    const submitUserForm = async () => {
      if (!userFormData.name.trim() || !userFormData.username.trim() || !userFormData.pin.trim()) {
        showToast('Mohon lengkapi Nama, Username, dan PIN!', 'error');
        return;
      }

      if (userFormData.pin.trim().length < 4) {
        showToast('PIN minimal 4 digit angka!', 'error');
        return;
      }

      try {
        if (userFormMode.value === 'add') {
          await DataService.apiCreateUser({
            name: userFormData.name.trim(),
            username: userFormData.username.trim().toLowerCase(),
            role: userFormData.role,
            pin: userFormData.pin.trim(),
            avatar: userFormData.avatar,
            status: userFormData.status
          });
          showToast(`Pengguna "${userFormData.name}" berhasil ditambahkan!`, 'success');
        } else {
          await DataService.apiUpdateUser(userFormData.id, {
            name: userFormData.name.trim(),
            username: userFormData.username.trim().toLowerCase(),
            role: userFormData.role,
            pin: userFormData.pin.trim(),
            avatar: userFormData.avatar,
            status: userFormData.status
          });
          showToast(`Pengguna "${userFormData.name}" berhasil diperbarui!`, 'success');
        }

        closeUserModal();
        await loadUsers();
        SoundEffects.success();
      } catch (err) {
        showToast(err.message || 'Gagal menyimpan pengguna', 'error');
        SoundEffects.error();
      }
    };

    const toggleUserStatus = async (user) => {
      if (user.id === currentUser.value?.id) {
        showToast('Anda tidak dapat menonaktifkan akun sendiri yang sedang digunakan!', 'error');
        return;
      }

      const nextStatus = user.status === 'active' ? 'inactive' : 'active';
      try {
        await DataService.apiUpdateUser(user.id, { status: nextStatus });
        user.status = nextStatus;
        showToast(`Status pengguna ${user.name} diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}`, 'info');
        SoundEffects.click();
      } catch (err) {
        showToast(err.message || 'Gagal mengubah status', 'error');
        SoundEffects.error();
      }
    };

    const deleteUser = async (user) => {
      if (user.id === currentUser.value?.id) {
        showToast('Anda tidak dapat menghapus akun Anda sendiri!', 'error');
        return;
      }

      const activeAdmins = usersList.value.filter(u => (u.role === 'admin' || u.role === 'owner') && u.status === 'active');
      if ((user.role === 'admin' || user.role === 'owner') && activeAdmins.length <= 1) {
        showToast('Tidak dapat menghapus Admin terakhir dalam sistem!', 'error');
        return;
      }

      if (!confirm(`Hapus pengguna "${user.name}" (@${user.username})? Tindakan ini permanen.`)) {
        return;
      }

      try {
        await DataService.apiDeleteUser(user.id);
        showToast(`Pengguna "${user.name}" telah dihapus`, 'success');
        await loadUsers();
        SoundEffects.trash();
      } catch (err) {
        showToast(err.message || 'Gagal menghapus pengguna', 'error');
        SoundEffects.error();
      }
    };

    // -------------------------------------------------------------------------
    // POS Terminal & Cart State
    // -------------------------------------------------------------------------
    const posSelectedCategory = ref('Semua');
    const posSearchQuery = ref('');
    const orderType = ref('Dine-In');
    const tableNumber = ref('04');
    const customerName = ref('Pelanggan');
    const cart = ref([]);

    const categories = computed(() => {
      const cats = ['Semua', ...new Set(products.value.map(p => p.category))];
      return cats;
    });

    const getProductCategoryCount = (cat) => {
      if (cat === 'Semua') return products.value.length;
      return products.value.filter(p => p.category === cat).length;
    };

    const filteredProducts = computed(() => {
      let list = products.value;
      if (posSelectedCategory.value !== 'Semua') {
        list = list.filter(p => p.category === posSelectedCategory.value);
      }
      if (posSearchQuery.value.trim()) {
        const q = posSearchQuery.value.toLowerCase().trim();
        list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q)));
      }
      return list;
    });

    const cartSubtotal = computed(() => {
      return cart.value.reduce((sum, item) => sum + (item.subtotal || 0), 0);
    });

    const cartTax = computed(() => {
      return Math.round(cartSubtotal.value * 0.10); // PB1 10%
    });

    const cartTotal = computed(() => {
      return cartSubtotal.value + cartTax.value;
    });

    const cartCount = computed(() => {
      return cart.value.reduce((sum, item) => sum + (item.quantity || 0), 0);
    });

    // -------------------------------------------------------------------------
    // Product Customization Modal (Screen Modifiers)
    // -------------------------------------------------------------------------
    const showModifierModal = ref(false);
    const activeCustomizingProduct = ref(null);
    const modifierForm = reactive({
      size: 'Regular', // 'Regular' | 'Large' (+5000)
      milk: 'Fresh Milk', // 'Fresh Milk' | 'Oat Milk' (+6000)
      sugar: 'Normal', // 'Normal' | 'Less Sugar' | 'No Sugar'
      ice: 'Normal Ice', // 'Normal Ice' | 'Less Ice' | 'Panas (Hot)'
      extraShot: false, // +7000
      notes: ''
    });

    const openModifierModal = (product) => {
      if (!product.available) {
        showToast('Maaf, produk ini sedang habis!', 'error');
        SoundEffects.error();
        return;
      }
      activeCustomizingProduct.value = product;
      modifierForm.size = 'Regular';
      modifierForm.milk = 'Fresh Milk';
      modifierForm.sugar = 'Normal';
      modifierForm.ice = 'Normal Ice';
      modifierForm.extraShot = false;
      modifierForm.notes = '';
      showModifierModal.value = true;
      SoundEffects.click();
    };

    const closeModifierModal = () => {
      showModifierModal.value = false;
      activeCustomizingProduct.value = null;
    };

    const modifierCalculatedUnitPrice = computed(() => {
      if (!activeCustomizingProduct.value) return 0;
      let price = activeCustomizingProduct.value.price || 0;
      if (modifierForm.size === 'Large') price += 5000;
      if (modifierForm.milk === 'Oat Milk') price += 6000;
      if (modifierForm.extraShot) price += 7000;
      return price;
    });

    const submitModifierModal = () => {
      if (!activeCustomizingProduct.value) return;

      const product = activeCustomizingProduct.value;
      const unitPrice = modifierCalculatedUnitPrice.value;
      const signature = `${product.id}_${modifierForm.size}_${modifierForm.milk}_${modifierForm.sugar}_${modifierForm.ice}_${modifierForm.extraShot}_${modifierForm.notes.trim()}`;

      const existingIndex = cart.value.findIndex(item => item.signature === signature);
      if (existingIndex > -1) {
        cart.value[existingIndex].quantity += 1;
        cart.value[existingIndex].subtotal = cart.value[existingIndex].quantity * unitPrice;
      } else {
        cart.value.push({
          id: product.id,
          name: product.name,
          category: product.category,
          image: product.image,
          unitPrice: unitPrice,
          quantity: 1,
          subtotal: unitPrice,
          modifiers: {
            size: modifierForm.size,
            milk: modifierForm.milk,
            sugar: modifierForm.sugar,
            ice: modifierForm.ice,
            extraShot: modifierForm.extraShot,
            notes: modifierForm.notes.trim(),
            unitPrice: unitPrice
          },
          signature: signature
        });
      }

      SoundEffects.beep();
      showToast(`${product.name} ditambahkan ke pesanan!`, 'success');
      closeModifierModal();
    };

    const updateCartQuantity = (index, delta) => {
      const item = cart.value[index];
      if (!item) return;
      item.quantity += delta;
      if (item.quantity <= 0) {
        cart.value.splice(index, 1);
        SoundEffects.click();
      } else {
        item.subtotal = item.quantity * item.unitPrice;
        SoundEffects.beep();
      }
    };

    const removeCartItem = (index) => {
      cart.value.splice(index, 1);
      SoundEffects.click();
    };

    const clearCart = () => {
      if (cart.value.length === 0) return;
      if (confirm('Kosongkan keranjang belanja kasir?')) {
        cart.value = [];
        SoundEffects.click();
        showToast('Keranjang berhasil dikosongkan', 'info');
      }
    };

    // -------------------------------------------------------------------------
    // Checkout & Multi-payment Modal (Screen 4)
    // -------------------------------------------------------------------------
    const showCheckoutModal = ref(false);
    const checkoutPaymentMethod = ref('Tunai'); // 'Tunai' | 'QRIS' | 'Transfer Bank' | 'E-Wallet'
    const checkoutCashReceived = ref(0);
    const checkoutNotes = ref('');

    const openCheckoutModal = () => {
      if (cart.value.length === 0) {
        showToast('Keranjang masih kosong!', 'error');
        SoundEffects.error();
        return;
      }
      checkoutPaymentMethod.value = 'Tunai';
      checkoutCashReceived.value = cartTotal.value; // Default exact money
      showCheckoutModal.value = true;
      SoundEffects.click();
    };

    const closeCheckoutModal = () => {
      showCheckoutModal.value = false;
    };

    const setPaymentMethod = (method) => {
      checkoutPaymentMethod.value = method;
      SoundEffects.click();
    };

    const setCashReceivedPreset = (amount) => {
      checkoutCashReceived.value = amount;
      SoundEffects.click();
    };

    const checkoutCashChange = computed(() => {
      return Math.max(0, checkoutCashReceived.value - cartTotal.value);
    });

    const isCashSufficient = computed(() => {
      if (checkoutPaymentMethod.value !== 'Tunai') return true;
      return checkoutCashReceived.value >= cartTotal.value;
    });

    const cashShortcuts = computed(() => {
      const total = cartTotal.value;
      const list = [
        { label: 'Uang Pas', amount: total },
        { label: 'Rp 50.000', amount: 50000 },
        { label: 'Rp 100.000', amount: 100000 },
        { label: 'Rp 200.000', amount: 200000 }
      ];
      return list.filter(item => item.amount >= total || item.label === 'Uang Pas');
    });

    const simulateQRISSuccess = () => {
      checkoutCashReceived.value = cartTotal.value;
      showToast('Pembayaran QRIS Berhasil Diverifikasi!', 'success');
      processPayment();
    };

    // -------------------------------------------------------------------------
    // Receipt & Thermal Preview Modal
    // -------------------------------------------------------------------------
    const showReceiptModal = ref(false);
    const completedTransaction = ref(null);
    const deductionLogs = ref([]);

    const openReceiptModal = (trx, deductions = []) => {
      completedTransaction.value = trx;
      deductionLogs.value = deductions;
      showReceiptModal.value = true;
    };

    const closeReceiptModal = () => {
      showReceiptModal.value = false;
      completedTransaction.value = null;
      deductionLogs.value = [];
    };

    const printReceipt = () => {
      window.print();
    };

    const processPayment = async () => {
      const total = cartTotal.value;
      const subtotal = cartSubtotal.value;
      const tax = cartTax.value;

      if (checkoutPaymentMethod.value === 'Tunai' && checkoutCashReceived.value < total) {
        SoundEffects.error();
        showToast('Nominal uang tunai kurang dari total tagihan!', 'error');
        return;
      }

      const change = checkoutPaymentMethod.value === 'Tunai' ? Math.max(0, checkoutCashReceived.value - total) : 0;
      const activeUser = currentUser.value || { name: 'Kasir (Barista)' };

      // Generate Transaction Record
      const newOrderNum = '#' + String(transactions.value.length + 1).padStart(2, '0');
      const newTrx = {
        id: 'TRX-' + (1000 + transactions.value.length + 1),
        orderNumber: newOrderNum,
        timestamp: new Date().toISOString(),
        cashierName: activeUser.name,
        orderType: orderType.value === 'Dine-In' ? `Dine-In (Meja ${tableNumber.value})` : orderType.value,
        customerName: customerName.value || 'Pelanggan',
        items: JSON.parse(JSON.stringify(cart.value)),
        subtotal,
        tax,
        total,
        paymentMethod: checkoutPaymentMethod.value,
        cashReceived: checkoutPaymentMethod.value === 'Tunai' ? checkoutCashReceived.value : total,
        change,
        status: 'COMPLETED'
      };

      // 1. Process payment via Express.js Backend API (with atomic server-side BOM deduction)
      const result = await DataService.apiProcessTransaction(newTrx);
      materials.value = DataService.getMaterials();
      transactions.value = DataService.getTransactions();

      // 2. Audio & Toast
      SoundEffects.success();
      showToast('Pembayaran berhasil dan struk dicetak!', 'success');

      // 3. Close Checkout & Open Receipt
      closeCheckoutModal();
      openReceiptModal(result.transaction || newTrx, result.deductions || []);

      // 4. Clear Cart
      cart.value = [];
    };

    // -------------------------------------------------------------------------
    // Screen 2: Owner Dashboard Metrics & Charts
    // -------------------------------------------------------------------------
    const todayTransactions = computed(() => {
      const today = new Date().toDateString();
      return transactions.value.filter(t => new Date(t.timestamp).toDateString() === today);
    });

    const dashboardRevenueToday = computed(() => {
      return todayTransactions.value.reduce((sum, t) => sum + (t.total || 0), 0);
    });

    const dashboardTrxCount = computed(() => {
      return todayTransactions.value.length;
    });

    const dashboardAOV = computed(() => {
      if (dashboardTrxCount.value === 0) return 0;
      return Math.round(dashboardRevenueToday.value / dashboardTrxCount.value);
    });

    const lowStockMaterials = computed(() => {
      return materials.value.filter(m => m.stock <= m.minStock);
    });

    const topSellingProducts = computed(() => {
      const counts = {};
      transactions.value.forEach(trx => {
        (trx.items || []).forEach(item => {
          counts[item.name] = (counts[item.name] || 0) + (item.quantity || 1);
        });
      });

      const defaults = {
        'Kopi Susu Gula Aren': 48,
        'Caffè Latte': 35,
        'Americano / Long Black': 24,
        'Caramel Macchiato': 18,
        'Matcha Uji Latte': 14
      };

      const combined = { ...defaults, ...counts };
      const sorted = Object.entries(combined)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      const max = Math.max(...sorted.map(s => s[1]), 1);
      return sorted.map(([name, count]) => ({
        name,
        count,
        percent: Math.round((count / max) * 100)
      }));
    });

    const jumpToLowStock = () => {
      invFilterOnlyLowStock.value = true;
      navigateTo('inventory');
    };

    // -------------------------------------------------------------------------
    // Screen 5: Inventory & Raw Materials Management
    // -------------------------------------------------------------------------
    const invSelectedCategory = ref('Semua');
    const invSearchQuery = ref('');
    const invFilterOnlyLowStock = ref(false);

    const materialCategories = computed(() => {
      return ['Semua', ...new Set(materials.value.map(m => m.category))];
    });

    const filteredMaterials = computed(() => {
      let list = materials.value;
      if (invSelectedCategory.value !== 'Semua') {
        list = list.filter(m => m.category === invSelectedCategory.value);
      }
      if (invFilterOnlyLowStock.value) {
        list = list.filter(m => m.stock <= m.minStock);
      }
      if (invSearchQuery.value.trim()) {
        const q = invSearchQuery.value.toLowerCase().trim();
        list = list.filter(m => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
      }
      return list;
    });

    // Restock Modal
    const showRestockModal = ref(false);
    const restockTargetMaterial = ref(null);
    const restockAmount = ref(100);
    const restockNotes = ref('');

    const openRestockModal = (material) => {
      restockTargetMaterial.value = material;
      restockAmount.value = material.unit === 'g' || material.unit === 'ml' ? 1000 : 50;
      restockNotes.value = 'Restock barang masuk supplier';
      showRestockModal.value = true;
      SoundEffects.click();
    };

    const closeRestockModal = () => {
      showRestockModal.value = false;
      restockTargetMaterial.value = null;
    };

    const submitRestock = async () => {
      if (!restockTargetMaterial.value || restockAmount.value <= 0) return;
      const mat = materials.value.find(m => m.id === restockTargetMaterial.value.id);
      if (mat) {
        await DataService.apiRestockMaterial(mat.id, restockAmount.value);
        materials.value = DataService.getMaterials();
        SoundEffects.success();
        showToast(`Stok ${mat.name} berhasil ditambah +${restockAmount.value} ${mat.unit}!`, 'success');
      }
      closeRestockModal();
    };

    // Add / Edit Material Modal
    const showMaterialFormModal = ref(false);
    const materialFormMode = ref('add'); // 'add' | 'edit'
    const materialFormData = reactive({
      id: '',
      name: '',
      category: 'Biji Kopi',
      stock: 1000,
      unit: 'g',
      minStock: 200,
      costPerUnit: 200
    });

    const openAddMaterialModal = () => {
      materialFormMode.value = 'add';
      materialFormData.id = 'mat-' + (materials.value.length + 1);
      materialFormData.name = '';
      materialFormData.category = 'Biji Kopi';
      materialFormData.stock = 1000;
      materialFormData.unit = 'g';
      materialFormData.minStock = 200;
      materialFormData.costPerUnit = 200;
      showMaterialFormModal.value = true;
      SoundEffects.click();
    };

    const openEditMaterialModal = (material) => {
      materialFormMode.value = 'edit';
      materialFormData.id = material.id;
      materialFormData.name = material.name;
      materialFormData.category = material.category;
      materialFormData.stock = material.stock;
      materialFormData.unit = material.unit;
      materialFormData.minStock = material.minStock;
      materialFormData.costPerUnit = material.costPerUnit;
      showMaterialFormModal.value = true;
      SoundEffects.click();
    };

    const closeMaterialFormModal = () => {
      showMaterialFormModal.value = false;
    };

    const submitMaterialForm = async () => {
      if (!materialFormData.name.trim()) {
        showToast('Nama bahan baku harus diisi!', 'error');
        return;
      }

      if (materialFormMode.value === 'add') {
        const newMat = {
          id: materialFormData.id,
          name: materialFormData.name.trim(),
          category: materialFormData.category,
          stock: Number(materialFormData.stock),
          unit: materialFormData.unit,
          minStock: Number(materialFormData.minStock),
          costPerUnit: Number(materialFormData.costPerUnit)
        };
        await DataService.apiCreateMaterial(newMat);
        showToast(`Bahan baku ${materialFormData.name} berhasil ditambahkan!`, 'success');
      } else {
        const updatedMat = {
          id: materialFormData.id,
          name: materialFormData.name.trim(),
          category: materialFormData.category,
          stock: Number(materialFormData.stock),
          unit: materialFormData.unit,
          minStock: Number(materialFormData.minStock),
          costPerUnit: Number(materialFormData.costPerUnit)
        };
        await DataService.apiUpdateMaterial(updatedMat);
        showToast(`Bahan baku ${materialFormData.name} berhasil diperbarui!`, 'success');
      }

      materials.value = DataService.getMaterials();
      SoundEffects.success();
      closeMaterialFormModal();
    };

    const deleteMaterial = async (materialId) => {
      const mat = materials.value.find(m => m.id === materialId);
      if (!mat) return;
      if (confirm(`Hapus bahan baku "${mat.name}" dari sistem?`)) {
        await DataService.apiDeleteMaterial(materialId);
        materials.value = DataService.getMaterials();
        SoundEffects.click();
        showToast(`Bahan baku ${mat.name} telah dihapus.`, 'info');
      }
    };

    // -------------------------------------------------------------------------
    // Screen 6: Bill of Materials (BOM) Recipe Mapping
    // -------------------------------------------------------------------------
    const bomSelectedProductId = ref('prod-1');
    const bomSearchQuery = ref('');

    const bomFilteredProducts = computed(() => {
      let list = products.value;
      if (bomSearchQuery.value.trim()) {
        const q = bomSearchQuery.value.toLowerCase().trim();
        list = list.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
      }
      return list;
    });

    const selectedBomProduct = computed(() => {
      return products.value.find(p => p.id === bomSelectedProductId.value) || products.value[0];
    });

    const selectedBomRecipe = computed(() => {
      if (!selectedBomProduct.value) return [];
      return recipes.value[selectedBomProduct.value.id] || [];
    });

    const bomRecipeDetails = computed(() => {
      const list = [];
      const currentRecipe = selectedBomRecipe.value;

      currentRecipe.forEach(item => {
        const mat = materials.value.find(m => m.id === item.materialId);
        if (mat) {
          const cost = item.quantity * mat.costPerUnit;
          list.push({
            materialId: mat.id,
            materialName: mat.name,
            materialCategory: mat.category,
            quantity: item.quantity,
            unit: mat.unit,
            costPerUnit: mat.costPerUnit,
            cost: cost
          });
        }
      });
      return list;
    });

    const bomCalculatedHPP = computed(() => {
      return bomRecipeDetails.value.reduce((sum, item) => sum + item.cost, 0);
    });

    const bomGrossMargin = computed(() => {
      if (!selectedBomProduct.value || selectedBomProduct.value.price === 0) return 0;
      const profit = selectedBomProduct.value.price - bomCalculatedHPP.value;
      return Math.round((profit / selectedBomProduct.value.price) * 100);
    });

    // Add Ingredient to BOM Modal
    const showBomAddModal = ref(false);
    const bomAddMaterialId = ref('');
    const bomAddQuantity = ref(15);

    const openBomAddModal = () => {
      if (materials.value.length > 0) {
        bomAddMaterialId.value = materials.value[0].id;
      }
      bomAddQuantity.value = 15;
      showBomAddModal.value = true;
      SoundEffects.click();
    };

    const closeBomAddModal = () => {
      showBomAddModal.value = false;
    };

    const submitBomAdd = async () => {
      if (!selectedBomProduct.value || !bomAddMaterialId.value || bomAddQuantity.value <= 0) return;

      const prodId = selectedBomProduct.value.id;
      if (!recipes.value[prodId]) {
        recipes.value[prodId] = [];
      }

      const existingIndex = recipes.value[prodId].findIndex(item => item.materialId === bomAddMaterialId.value);
      if (existingIndex > -1) {
        recipes.value[prodId][existingIndex].quantity = Number(bomAddQuantity.value);
      } else {
        recipes.value[prodId].push({
          materialId: bomAddMaterialId.value,
          quantity: Number(bomAddQuantity.value)
        });
      }

      await DataService.apiSaveRecipe(prodId, recipes.value[prodId]);
      recipes.value = DataService.getRecipes();
      SoundEffects.success();
      showToast('Bahan baku berhasil ditambahkan ke resep!', 'success');
      closeBomAddModal();
    };

    const removeBomIngredient = async (materialId) => {
      if (!selectedBomProduct.value) return;
      const prodId = selectedBomProduct.value.id;
      if (recipes.value[prodId]) {
        recipes.value[prodId] = recipes.value[prodId].filter(item => item.materialId !== materialId);
        await DataService.apiSaveRecipe(prodId, recipes.value[prodId]);
        recipes.value = DataService.getRecipes();
        SoundEffects.click();
        showToast('Bahan resep dihapus', 'info');
      }
    };

    // -------------------------------------------------------------------------
    // Screen: Menu Catalog Administration (Owner)
    // -------------------------------------------------------------------------
    const menuAdminCategory = ref('Semua');
    const menuAdminSearch = ref('');

    const filteredMenuAdminProducts = computed(() => {
      let list = products.value;
      if (menuAdminCategory.value !== 'Semua') {
        list = list.filter(p => p.category === menuAdminCategory.value);
      }
      if (menuAdminSearch.value.trim()) {
        const q = menuAdminSearch.value.toLowerCase().trim();
        list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q)));
      }
      return list;
    });

    const toggleProductAvailability = async (product) => {
      product.available = !product.available;
      await DataService.apiUpdateProduct(product);
      products.value = DataService.getProducts();
      SoundEffects.click();
      showToast(`${product.name} sekarang ${product.available ? 'Tersedia' : 'Habis'}`, product.available ? 'success' : 'info');
    };

    // Add / Edit Product Menu Modal
    const showMenuFormModal = ref(false);
    const menuFormMode = ref('add'); // 'add' | 'edit'
    const menuFormData = reactive({
      id: '',
      name: '',
      category: 'Espresso Based',
      price: 25000,
      available: true,
      image: '',
      description: ''
    });

    const openAddMenuModal = () => {
      menuFormMode.value = 'add';
      menuFormData.id = 'prod-' + (products.value.length + 1);
      menuFormData.name = '';
      menuFormData.category = 'Espresso Based';
      menuFormData.price = 25000;
      menuFormData.available = true;
      menuFormData.image = '';
      menuFormData.description = '';
      showMenuFormModal.value = true;
      SoundEffects.click();
    };

    const openEditMenuModal = (product) => {
      menuFormMode.value = 'edit';
      menuFormData.id = product.id;
      menuFormData.name = product.name;
      menuFormData.category = product.category;
      menuFormData.price = product.price;
      menuFormData.available = product.available;
      menuFormData.image = product.image || '';
      menuFormData.description = product.description || '';
      showMenuFormModal.value = true;
      SoundEffects.click();
    };

    const closeMenuFormModal = () => {
      showMenuFormModal.value = false;
    };

    // Image Upload with Canvas compression
    const compressImage = (file, maxWidth = 640, quality = 0.85) => {
      return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
          return reject(new Error('File yang dipilih bukan gambar yang valid'));
        }
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            let width = img.width;
            let height = img.height;
            if (width > height) {
              if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
              }
            } else {
              if (height > maxWidth) {
                width = Math.round((width * maxWidth) / height);
                height = maxWidth;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve(dataUrl);
          };
          img.onerror = () => reject(new Error('Gagal memproses file gambar'));
          img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
        reader.readAsDataURL(file);
      });
    };

    const handleMenuImageUpload = async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      try {
        const dataUrl = await compressImage(file);
        menuFormData.image = dataUrl;
        SoundEffects.click();
        showToast('Foto produk berhasil diunggah!', 'success');
      } catch (err) {
        SoundEffects.error();
        showToast(err.message || 'Gagal mengunggah foto', 'error');
      }
    };

    const removeMenuImage = () => {
      menuFormData.image = '';
      SoundEffects.click();
    };

    const submitMenuForm = async () => {
      if (!menuFormData.name.trim()) {
        showToast('Nama produk harus diisi!', 'error');
        return;
      }

      const fallbackImage = 'https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80';
      const finalImage = menuFormData.image || fallbackImage;

      if (menuFormMode.value === 'add') {
        const newProduct = {
          id: menuFormData.id,
          name: menuFormData.name.trim(),
          category: menuFormData.category,
          price: Number(menuFormData.price),
          available: menuFormData.available,
          image: finalImage,
          description: menuFormData.description.trim()
        };
        await DataService.apiCreateProduct(newProduct);
        showToast(`Menu "${menuFormData.name}" berhasil ditambahkan!`, 'success');
      } else {
        const updatedProduct = {
          id: menuFormData.id,
          name: menuFormData.name.trim(),
          category: menuFormData.category,
          price: Number(menuFormData.price),
          available: menuFormData.available,
          image: finalImage,
          description: menuFormData.description.trim()
        };
        await DataService.apiUpdateProduct(updatedProduct);
        showToast(`Menu "${menuFormData.name}" berhasil diperbarui!`, 'success');
      }

      products.value = DataService.getProducts();
      SoundEffects.success();
      closeMenuFormModal();
    };

    const deleteProduct = async (productId) => {
      const prod = products.value.find(p => p.id === productId);
      if (!prod) return;
      if (confirm(`Hapus menu "${prod.name}" dari sistem?`)) {
        await DataService.apiDeleteProduct(productId);
        products.value = DataService.getProducts();
        SoundEffects.click();
        showToast(`Menu "${prod.name}" berhasil dihapus.`, 'info');
      }
    };

    // -------------------------------------------------------------------------
    // Screen: Sales Reports & CSV Export
    // -------------------------------------------------------------------------
    const reportsDateFilter = ref('today'); // 'today' | 'week' | 'month' | 'all'

    const filteredReportTransactions = computed(() => {
      const all = transactions.value;
      const now = new Date();

      if (reportsDateFilter.value === 'today') {
        const todayStr = now.toDateString();
        return all.filter(t => new Date(t.timestamp).toDateString() === todayStr);
      } else if (reportsDateFilter.value === 'week') {
        const sevenDaysAgo = now.getTime() - 7 * 24 * 3600 * 1000;
        return all.filter(t => new Date(t.timestamp).getTime() >= sevenDaysAgo);
      } else if (reportsDateFilter.value === 'month') {
        const thirtyDaysAgo = now.getTime() - 30 * 24 * 3600 * 1000;
        return all.filter(t => new Date(t.timestamp).getTime() >= thirtyDaysAgo);
      }
      return all;
    });

    const reportTotalSales = computed(() => {
      return filteredReportTransactions.value.reduce((sum, t) => sum + (t.total || 0), 0);
    });

    const reportTotalCount = computed(() => {
      return filteredReportTransactions.value.length;
    });

    const reportAOV = computed(() => {
      if (reportTotalCount.value === 0) return 0;
      return Math.round(reportTotalSales.value / reportTotalCount.value);
    });

    const reportPaymentBreakdown = computed(() => {
      const breakdown = {
        'Tunai': 0,
        'QRIS': 0,
        'Transfer Bank': 0,
        'E-Wallet': 0
      };

      filteredReportTransactions.value.forEach(t => {
        const m = t.paymentMethod || 'Tunai';
        breakdown[m] = (breakdown[m] || 0) + t.total;
      });

      const grandTotal = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;
      return Object.entries(breakdown).map(([method, amount]) => ({
        method,
        amount,
        percent: Math.round((amount / grandTotal) * 100)
      }));
    });

    const exportCSV = () => {
      const trxs = filteredReportTransactions.value;
      if (trxs.length === 0) {
        showToast('Tidak ada transaksi untuk diekspor!', 'error');
        return;
      }

      const headers = ['ID Transaksi', 'No Pesanan', 'Waktu', 'Kasir', 'Pelanggan', 'Tipe Pesanan', 'Metode Bayar', 'Subtotal', 'Pajak (PB1)', 'Total', 'Status'];
      const rows = trxs.map(t => [
        t.id,
        t.orderNumber,
        `"${new Date(t.timestamp).toLocaleString('id-ID')}"`,
        `"${t.cashierName}"`,
        `"${t.customerName}"`,
        `"${t.orderType}"`,
        `"${t.paymentMethod}"`,
        t.subtotal,
        t.tax,
        t.total,
        t.status
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Laporan_Penjualan_Kedai_Rumbur_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      SoundEffects.success();
      showToast('Laporan penjualan CSV berhasil diunduh!', 'success');
    };

    const viewTransactionReceipt = (trx) => {
      openReceiptModal(trx, []);
    };

    // -------------------------------------------------------------------------
    // Shift & Cash Drawer Reconciliation Modal
    // -------------------------------------------------------------------------
    const showShiftModal = ref(false);
    const shiftPhysicalCash = ref(0);
    const shiftFormNotes = ref('');
    const newStartingCash = ref(250000);

    const openShiftModal = () => {
      shiftPhysicalCash.value = shiftExpectedCash.value;
      shiftFormNotes.value = shift.value.notes || '';
      showShiftModal.value = true;
      SoundEffects.click();
    };

    const closeShiftModal = () => {
      showShiftModal.value = false;
    };

    const shiftCashSales = computed(() => {
      const today = new Date().toDateString();
      return transactions.value
        .filter(t => new Date(t.timestamp).toDateString() === today && t.paymentMethod === 'Tunai')
        .reduce((sum, t) => sum + (t.total || 0), 0);
    });

    const shiftNonCashSales = computed(() => {
      const today = new Date().toDateString();
      return transactions.value
        .filter(t => new Date(t.timestamp).toDateString() === today && t.paymentMethod !== 'Tunai')
        .reduce((sum, t) => sum + (t.total || 0), 0);
    });

    const shiftExpectedCash = computed(() => {
      return (shift.value.startingCash || 0) + shiftCashSales.value;
    });

    const shiftDifference = computed(() => {
      return shiftPhysicalCash.value - shiftExpectedCash.value;
    });

    const submitOpenShift = async () => {
      const shiftData = {
        isOpen: true,
        openedAt: new Date().toISOString(),
        openedBy: currentUser.value ? currentUser.value.name : 'Kasir',
        startingCash: Number(newStartingCash.value),
        notes: shiftFormNotes.value
      };
      await DataService.apiOpenShift(shiftData);
      shift.value = DataService.getShift();
      SoundEffects.success();
      showToast('Shift kasir berhasil dibuka dengan modal baru!', 'success');
      closeShiftModal();
    };

    const submitCloseShift = async () => {
      const diff = shiftDifference.value;
      let diffMsg = 'Kas Laci Seimbang (Pass)';
      if (diff > 0) diffMsg = `Lebih kas ${Utils.formatIDR(diff)}`;
      if (diff < 0) diffMsg = `Kurang kas ${Utils.formatIDR(Math.abs(diff))}`;

      const shiftData = {
        isOpen: false,
        closedAt: new Date().toISOString(),
        closedBy: currentUser.value ? currentUser.value.name : 'Kasir',
        physicalCash: shiftPhysicalCash.value,
        difference: diff,
        notes: shiftFormNotes.value
      };
      await DataService.apiCloseShift(shiftData);
      shift.value = DataService.getShift();

      SoundEffects.success();
      showToast(`Shift ditutup. ${diffMsg}`, diff === 0 ? 'success' : 'info');
      closeShiftModal();
    };

    // -------------------------------------------------------------------------
    // Lifecycle Hooks & Hotkeys
    // -------------------------------------------------------------------------
    onMounted(() => {
      loadDataFromStorage();

      // Keyboard hotkeys
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeModifierModal();
          closeCheckoutModal();
          closeReceiptModal();
          closeRestockModal();
          closeMaterialFormModal();
          closeBomAddModal();
          closeMenuFormModal();
          closeShiftModal();
          closeUserModal();
        }
      });
    });

    return {
      Utils,
      currentScreen,
      currentUser,
      loginSelectedRole,
      loginUsername,
      loginPassword,
      showPassword,
      loginLoading,
      loginErrorMessage,
      isAdmin,
      isKasir,
      toast,
      showToast,
      setLoginRole,
      togglePasswordVisibility,
      handleLogin,
      loginDemo,
      logout,
      navigateTo,
      resetDemoData,

      // User & Role Management (Admin)
      usersList,
      usersLoading,
      userSearchQuery,
      userRoleFilter,
      showUserModal,
      userFormMode,
      showUserPin,
      userFormData,
      loadUsers,
      totalUsersCount,
      activeUsersCount,
      adminUsersCount,
      kasirUsersCount,
      filteredUsers,
      openAddUserModal,
      openEditUserModal,
      closeUserModal,
      submitUserForm,
      toggleUserStatus,
      deleteUser,

      // POS
      products,
      categories,
      posSelectedCategory,
      posSearchQuery,
      orderType,
      tableNumber,
      customerName,
      cart,
      filteredProducts,
      cartSubtotal,
      cartTax,
      cartTotal,
      cartCount,
      getProductCategoryCount,

      // Modifiers
      showModifierModal,
      activeCustomizingProduct,
      modifierForm,
      modifierCalculatedUnitPrice,
      openModifierModal,
      closeModifierModal,
      submitModifierModal,
      updateCartQuantity,
      removeCartItem,
      clearCart,

      // Checkout
      showCheckoutModal,
      checkoutPaymentMethod,
      checkoutCashReceived,
      checkoutNotes,
      cashShortcuts,
      checkoutCashChange,
      isCashSufficient,
      openCheckoutModal,
      closeCheckoutModal,
      setPaymentMethod,
      setCashReceivedPreset,
      simulateQRISSuccess,
      processPayment,

      // Receipt
      showReceiptModal,
      completedTransaction,
      deductionLogs,
      openReceiptModal,
      closeReceiptModal,
      printReceipt,

      // Dashboard
      dashboardRevenueToday,
      dashboardTrxCount,
      dashboardAOV,
      lowStockMaterials,
      topSellingProducts,
      todayTransactions,
      jumpToLowStock,

      // Inventory
      materials,
      materialCategories,
      invSelectedCategory,
      invSearchQuery,
      invFilterOnlyLowStock,
      filteredMaterials,
      showRestockModal,
      restockTargetMaterial,
      restockAmount,
      restockNotes,
      openRestockModal,
      closeRestockModal,
      submitRestock,
      showMaterialFormModal,
      materialFormMode,
      materialFormData,
      openAddMaterialModal,
      openEditMaterialModal,
      closeMaterialFormModal,
      submitMaterialForm,
      deleteMaterial,

      // BOM
      recipes,
      bomSelectedProductId,
      bomSearchQuery,
      bomFilteredProducts,
      selectedBomProduct,
      selectedBomRecipe,
      bomRecipeDetails,
      bomCalculatedHPP,
      bomGrossMargin,
      showBomAddModal,
      bomAddMaterialId,
      bomAddQuantity,
      openBomAddModal,
      closeBomAddModal,
      submitBomAdd,
      removeBomIngredient,

      // Menu Admin
      menuAdminCategory,
      menuAdminSearch,
      filteredMenuAdminProducts,
      toggleProductAvailability,
      showMenuFormModal,
      menuFormMode,
      menuFormData,
      openAddMenuModal,
      openEditMenuModal,
      closeMenuFormModal,
      handleMenuImageUpload,
      removeMenuImage,
      submitMenuForm,
      deleteProduct,

      // Reports
      reportsDateFilter,
      filteredReportTransactions,
      reportTotalSales,
      reportTotalCount,
      reportAOV,
      reportPaymentBreakdown,
      exportCSV,
      viewTransactionReceipt,

      // Shift
      shift,
      showShiftModal,
      shiftPhysicalCash,
      shiftFormNotes,
      newStartingCash,
      shiftCashSales,
      shiftNonCashSales,
      shiftExpectedCash,
      shiftDifference,
      openShiftModal,
      closeShiftModal,
      submitOpenShift,
      submitCloseShift
    };
  }
});

// Mount Vue application to #app
window.addEventListener('DOMContentLoaded', () => {
  app.mount('#app');
});
