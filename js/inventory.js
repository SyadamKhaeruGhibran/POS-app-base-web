/**
 * Inventory & Stock Management Module - Screen 5
 * Tracking raw materials, low stock warnings, restock logs, and supplier additions.
 */

const InventoryModule = {
  selectedCategory: 'Semua',
  searchQuery: '',
  filterOnlyLowStock: false,
  editingMaterialId: null,

  init() {
    this.bindEvents();
    this.renderCategoryFilter();
    this.renderMaterialsTable();
  },

  bindEvents() {
    const searchInput = document.getElementById('inv-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        this.renderMaterialsTable();
      });
    }

    const categorySelect = document.getElementById('inv-category-filter');
    if (categorySelect) {
      categorySelect.addEventListener('change', (e) => {
        this.selectedCategory = e.target.value;
        this.renderMaterialsTable();
      });
    }
  },

  renderCategoryFilter() {
    const select = document.getElementById('inv-category-filter');
    if (!select) return;

    const materials = DataService.getMaterials();
    const categories = ['Semua', ...new Set(materials.map(m => m.category))];

    select.innerHTML = categories.map(cat => `
      <option value="${cat}">${cat}</option>
    `).join('');
  },

  toggleLowStockFilter(forceValue = null) {
    if (forceValue !== null) {
      this.filterOnlyLowStock = forceValue;
    } else {
      this.filterOnlyLowStock = !this.filterOnlyLowStock;
    }

    const badge = document.getElementById('inv-lowstock-toggle-btn');
    if (badge) {
      if (this.filterOnlyLowStock) {
        badge.classList.add('bg-rose-700', 'text-white');
        badge.classList.remove('bg-rose-100', 'text-rose-800');
      } else {
        badge.classList.remove('bg-rose-700', 'text-white');
        badge.classList.add('bg-rose-100', 'text-rose-800');
      }
    }

    this.renderMaterialsTable();
  },

  renderMaterialsTable() {
    const tbody = document.getElementById('inv-materials-table-body');
    const lowStockCountEl = document.getElementById('inv-lowstock-count');
    const totalMaterialsCountEl = document.getElementById('inv-total-count');
    if (!tbody) return;

    let materials = DataService.getMaterials();
    const totalMaterials = materials.length;

    const lowStockCount = materials.filter(m => m.stock <= m.minStock).length;
    if (lowStockCountEl) lowStockCountEl.textContent = lowStockCount;
    if (totalMaterialsCountEl) totalMaterialsCountEl.textContent = totalMaterials;

    // Apply Filters
    if (this.selectedCategory !== 'Semua') {
      materials = materials.filter(m => m.category === this.selectedCategory);
    }

    if (this.filterOnlyLowStock) {
      materials = materials.filter(m => m.stock <= m.minStock);
    }

    if (this.searchQuery) {
      materials = materials.filter(m => 
        m.name.toLowerCase().includes(this.searchQuery) ||
        m.category.toLowerCase().includes(this.searchQuery)
      );
    }

    if (materials.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="py-12 text-center text-stone-400">
            <svg class="w-10 h-10 mx-auto mb-2 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
            <p class="font-medium text-sm">Tidak ada bahan baku yang sesuai</p>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = materials.map((mat, idx) => {
      const isLow = mat.stock <= mat.minStock;
      const percentage = Math.min(100, Math.round((mat.stock / (mat.minStock * 2)) * 100));

      return `
        <tr class="border-b border-stone-200/80 hover:bg-amber-50/40 transition-colors">
          <td class="py-3 px-4">
            <div class="font-bold text-stone-900 text-sm">${mat.name}</div>
            <div class="text-[11px] text-stone-400">Biaya estimasi: Rp ${mat.costPerUnit || 0} / ${mat.unit}</div>
          </td>
          <td class="py-3 px-4">
            <span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-warm-100 text-stone-700">
              ${mat.category}
            </span>
          </td>
          <td class="py-3 px-4">
            <div class="flex items-center gap-2">
              <span class="font-extrabold text-sm ${isLow ? 'text-rose-700' : 'text-stone-900'}">
                ${mat.stock.toLocaleString('id-ID')} ${mat.unit}
              </span>
            </div>
            <!-- Progress bar -->
            <div class="w-24 h-1.5 bg-stone-200 rounded-full mt-1 overflow-hidden">
              <div class="h-full rounded-full ${isLow ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${percentage}%"></div>
            </div>
          </td>
          <td class="py-3 px-4 text-xs font-semibold text-stone-600">
            ${mat.minStock.toLocaleString('id-ID')} ${mat.unit}
          </td>
          <td class="py-3 px-4">
            ${isLow ? `
              <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                <span class="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse"></span>
                Menipis
              </span>
            ` : `
              <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                Aman
              </span>
            `}
          </td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1.5">
              <button 
                type="button" 
                onclick="InventoryModule.openRestockModal('${mat.id}')"
                class="px-2.5 py-1 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shadow-xs"
                title="Tambah Stok / Restock"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                <span>Restock</span>
              </button>
              <button 
                type="button" 
                onclick="InventoryModule.openEditModal('${mat.id}')"
                class="p-1.5 hover:bg-stone-200/60 rounded-lg text-stone-500 hover:text-stone-800 transition-colors"
                title="Edit Bahan Baku"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
              </button>
              <button 
                type="button" 
                onclick="InventoryModule.deleteMaterial('${mat.id}')"
                class="p-1.5 hover:bg-rose-100 rounded-lg text-stone-400 hover:text-rose-600 transition-colors"
                title="Hapus Bahan Baku"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  // Open Quick Restock Modal
  openRestockModal(materialId) {
    const materials = DataService.getMaterials();
    const material = materials.find(m => m.id === materialId);
    if (!material) return;

    const modal = document.getElementById('restock-modal');
    const content = document.getElementById('restock-modal-content');
    if (!modal || !content) return;

    content.innerHTML = `
      <div class="p-6">
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div>
            <span class="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">Restock Bahan Baku</span>
            <h3 class="text-lg font-black text-stone-900 mt-1">${material.name}</h3>
            <p class="text-xs text-stone-500">Stok saat ini: <strong class="text-stone-800">${material.stock.toLocaleString()} ${material.unit}</strong> (Batas min: ${material.minStock} ${material.unit})</p>
          </div>
          <button onclick="InventoryModule.closeRestockModal()" class="text-stone-400 hover:text-stone-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <form onsubmit="InventoryModule.submitRestock(event, '${material.id}')" class="space-y-4 py-4">
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Jumlah Tambahan Masuk (${material.unit})</label>
            <input 
              type="number" 
              id="restock-qty-input" 
              required 
              min="1" 
              class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-base font-bold text-stone-900 focus:outline-none focus:border-amber-800"
              placeholder="Contoh: 1000"
              autofocus
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Catatan / Nama Supplier</label>
            <input 
              type="text" 
              id="restock-notes-input" 
              class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-800"
              placeholder="Contoh: Supplier Gayo Roastery / Toko Susu Lembang"
            />
          </div>

          <div class="pt-3 flex items-center justify-end gap-2 border-t border-stone-200">
            <button 
              type="button" 
              onclick="InventoryModule.closeRestockModal()"
              class="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-bold"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="px-5 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              Simpan Tambah Stok
            </button>
          </div>
        </form>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  closeRestockModal() {
    const modal = document.getElementById('restock-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  submitRestock(event, materialId) {
    event.preventDefault();
    const qtyInput = document.getElementById('restock-qty-input');
    const notesInput = document.getElementById('restock-notes-input');
    const addedQty = parseInt(qtyInput.value, 10);

    if (isNaN(addedQty) || addedQty <= 0) return;

    const materials = DataService.getMaterials();
    const material = materials.find(m => m.id === materialId);
    if (!material) return;

    material.stock += addedQty;
    DataService.saveMaterials(materials);

    SoundEffects.success();
    Utils.showToast(`Berhasil menambahkan +${addedQty} ${material.unit} ke stok ${material.name}!`, 'success');

    this.closeRestockModal();
    this.renderMaterialsTable();
    if (window.DashboardModule) DashboardModule.refresh();
  },

  // Add / Edit Material Modal
  openAddModal() {
    this.editingMaterialId = null;
    this.renderMaterialFormModal();
  },

  openEditModal(id) {
    this.editingMaterialId = id;
    this.renderMaterialFormModal();
  },

  renderMaterialFormModal() {
    const modal = document.getElementById('material-form-modal');
    const content = document.getElementById('material-form-modal-content');
    if (!modal || !content) return;

    let initial = {
      name: '',
      category: 'Biji Kopi',
      stock: 1000,
      unit: 'g',
      minStock: 200,
      costPerUnit: 100
    };

    if (this.editingMaterialId) {
      const mat = DataService.getMaterials().find(m => m.id === this.editingMaterialId);
      if (mat) initial = { ...mat };
    }

    content.innerHTML = `
      <div class="p-6">
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div>
            <h3 class="text-lg font-black text-stone-900">${this.editingMaterialId ? 'Edit Bahan Baku' : 'Tambah Bahan Baku Baru'}</h3>
            <p class="text-xs text-stone-500">Isi data bahan mentah untuk perhitungan inventori & BOM</p>
          </div>
          <button onclick="InventoryModule.closeMaterialFormModal()" class="text-stone-400 hover:text-stone-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <form onsubmit="InventoryModule.submitMaterialForm(event)" class="space-y-3.5 py-4">
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Nama Bahan Baku</label>
            <input 
              type="text" 
              id="mat-form-name" 
              value="${initial.name}" 
              required 
              class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none"
              placeholder="Contoh: Biji Kopi Arabica Toraja"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Kategori</label>
              <select id="mat-form-category" class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none bg-white">
                <option value="Biji Kopi" ${initial.category === 'Biji Kopi' ? 'selected' : ''}>Biji Kopi</option>
                <option value="Susu & Dairy" ${initial.category === 'Susu & Dairy' ? 'selected' : ''}>Susu & Dairy</option>
                <option value="Sirup & Pemanis" ${initial.category === 'Sirup & Pemanis' ? 'selected' : ''}>Sirup & Pemanis</option>
                <option value="Powder" ${initial.category === 'Powder' ? 'selected' : ''}>Powder / Bubuk</option>
                <option value="Kemasan" ${initial.category === 'Kemasan' ? 'selected' : ''}>Kemasan / Cup</option>
                <option value="Pastry" ${initial.category === 'Pastry' ? 'selected' : ''}>Pastry / Makanan</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Satuan Unit</label>
              <select id="mat-form-unit" class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none bg-white">
                <option value="g" ${initial.unit === 'g' ? 'selected' : ''}>gram (g)</option>
                <option value="ml" ${initial.unit === 'ml' ? 'selected' : ''}>mililiter (ml)</option>
                <option value="pcs" ${initial.unit === 'pcs' ? 'selected' : ''}>pieces (pcs)</option>
                <option value="botol" ${initial.unit === 'botol' ? 'selected' : ''}>botol</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Stok Awal</label>
              <input 
                type="number" 
                id="mat-form-stock" 
                value="${initial.stock}" 
                required 
                min="0"
                class="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-bold focus:border-amber-800 focus:outline-none"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Batas Minimum</label>
              <input 
                type="number" 
                id="mat-form-min" 
                value="${initial.minStock}" 
                required 
                min="0"
                class="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-bold text-rose-700 focus:border-amber-800 focus:outline-none"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Biaya / Satuan (Rp)</label>
              <input 
                type="number" 
                id="mat-form-cost" 
                value="${initial.costPerUnit || 0}" 
                min="0"
                class="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-bold focus:border-amber-800 focus:outline-none"
              />
            </div>
          </div>

          <div class="pt-4 flex items-center justify-end gap-2 border-t border-stone-200">
            <button 
              type="button" 
              onclick="InventoryModule.closeMaterialFormModal()"
              class="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-bold"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="px-5 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              ${this.editingMaterialId ? 'Simpan Perubahan' : 'Tambah Bahan'}
            </button>
          </div>
        </form>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  closeMaterialFormModal() {
    const modal = document.getElementById('material-form-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  submitMaterialForm(e) {
    e.preventDefault();
    const name = document.getElementById('mat-form-name').value.trim();
    const category = document.getElementById('mat-form-category').value;
    const unit = document.getElementById('mat-form-unit').value;
    const stock = parseInt(document.getElementById('mat-form-stock').value, 10) || 0;
    const minStock = parseInt(document.getElementById('mat-form-min').value, 10) || 0;
    const costPerUnit = parseInt(document.getElementById('mat-form-cost').value, 10) || 0;

    if (!name) return;

    const materials = DataService.getMaterials();

    if (this.editingMaterialId) {
      const idx = materials.findIndex(m => m.id === this.editingMaterialId);
      if (idx > -1) {
        materials[idx] = { ...materials[idx], name, category, unit, stock, minStock, costPerUnit };
        Utils.showToast(`Bahan baku ${name} berhasil diperbarui`, 'success');
      }
    } else {
      const newId = 'mat-' + (materials.length + 1) + '-' + Date.now().toString().slice(-4);
      materials.push({
        id: newId,
        name,
        category,
        unit,
        stock,
        minStock,
        costPerUnit
      });
      Utils.showToast(`Bahan baku ${name} berhasil ditambahkan!`, 'success');
    }

    DataService.saveMaterials(materials);
    SoundEffects.success();
    this.closeMaterialFormModal();
    this.renderCategoryFilter();
    this.renderMaterialsTable();
    if (window.DashboardModule) DashboardModule.refresh();
  },

  deleteMaterial(materialId) {
    const materials = DataService.getMaterials();
    const mat = materials.find(m => m.id === materialId);
    if (!mat) return;

    if (confirm(`Yakin ingin menghapus bahan baku "${mat.name}"? Pastikan tidak ada resep yang masih menggunakannya.`)) {
      const updated = materials.filter(m => m.id !== materialId);
      DataService.saveMaterials(updated);
      SoundEffects.click();
      Utils.showToast(`Bahan baku ${mat.name} dihapus.`, 'info');
      this.renderMaterialsTable();
      if (window.DashboardModule) DashboardModule.refresh();
    }
  }
};
