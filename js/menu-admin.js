/**
 * Menu & Product Management Module (Owner View)
 * Add, edit, delete finished coffee products and toggle availability (Tersedia / Habis).
 */

const MenuAdminModule = {
  selectedCategory: 'Semua',
  searchQuery: '',
  editingProductId: null,
  currentUploadedImage: '',

  init() {
    this.bindEvents();
    this.renderCategoryFilter();
    this.renderMenuTable();
  },

  // Helper to compress and convert file to lightweight base64 data URL
  compressImage(file, maxWidth = 640, quality = 0.85) {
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
  },

  // Handler for uploading image file
  async handleImageUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    try {
      const dataUrl = await this.compressImage(file);
      this.currentUploadedImage = dataUrl;
      SoundEffects.click();
      this.updateImagePreviewUI();
      Utils.showToast('Foto produk berhasil diunggah!', 'success');
    } catch (err) {
      SoundEffects.error();
      Utils.showToast(err.message || 'Gagal mengunggah foto', 'error');
    }
  },

  removeUploadedImage() {
    this.currentUploadedImage = '';
    SoundEffects.click();
    this.updateImagePreviewUI();
  },

  updateImagePreviewUI() {
    const container = document.getElementById('menu-image-upload-wrapper');
    if (!container) return;
    container.innerHTML = this.renderImageUploadHTML();
  },

  renderImageUploadHTML() {
    if (this.currentUploadedImage) {
      return `
        <div class="relative group rounded-2xl overflow-hidden border-2 border-amber-800/40 bg-warm-50 p-2.5 flex items-center gap-3">
          <img 
            src="${this.currentUploadedImage}" 
            alt="Preview Foto Menu" 
            class="w-16 h-16 rounded-xl object-cover border border-stone-200 shadow-xs flex-shrink-0"
            onerror="this.src='https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80'"
          />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
              <span>Media Siap Digunakan</span>
            </div>
            <p class="text-[11px] text-stone-500 truncate mt-0.5">Gambar tersimpan & siap tampil di POS</p>
            <div class="flex items-center gap-2 mt-1.5">
              <label for="menu-form-file" class="cursor-pointer text-[11px] font-bold text-amber-900 hover:text-amber-950 underline flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                <span>Ganti Foto</span>
              </label>
              <span class="text-stone-300">•</span>
              <button type="button" onclick="MenuAdminModule.removeUploadedImage()" class="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
        <input 
          type="file" 
          id="menu-form-file" 
          accept="image/*" 
          class="hidden" 
          onchange="MenuAdminModule.handleImageUpload(event)" 
        />
      `;
    }

    return `
      <label 
        for="menu-form-file" 
        class="border-2 border-dashed border-stone-300 hover:border-amber-800 bg-warm-50/60 hover:bg-amber-50/40 rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition-all group"
      >
        <div class="w-12 h-12 rounded-2xl bg-amber-100 group-hover:bg-amber-200 text-amber-900 flex items-center justify-center mb-2 transition-transform group-hover:scale-105 shadow-xs">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
        </div>
        <span class="text-xs font-bold text-stone-800 group-hover:text-amber-950">Klik untuk Upload Foto Produk</span>
        <span class="text-[11px] text-stone-400 mt-0.5 text-center">Format file: JPG, PNG, WEBP (Otomatis dioptimalkan)</span>
        <input 
          type="file" 
          id="menu-form-file" 
          accept="image/*" 
          class="hidden" 
          onchange="MenuAdminModule.handleImageUpload(event)" 
        />
      </label>
    `;
  },

  bindEvents() {
    const searchInput = document.getElementById('menu-admin-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        this.renderMenuTable();
      });
    }

    const catSelect = document.getElementById('menu-admin-category');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        this.selectedCategory = e.target.value;
        this.renderMenuTable();
      });
    }
  },

  renderCategoryFilter() {
    const select = document.getElementById('menu-admin-category');
    if (!select) return;

    const products = DataService.getProducts();
    const categories = ['Semua', ...new Set(products.map(p => p.category))];

    select.innerHTML = categories.map(c => `
      <option value="${c}">${c}</option>
    `).join('');
  },

  renderMenuTable() {
    const tbody = document.getElementById('menu-admin-table-body');
    const totalEl = document.getElementById('menu-admin-total');
    if (!tbody) return;

    let products = DataService.getProducts();
    if (totalEl) totalEl.textContent = products.length;

    if (this.selectedCategory !== 'Semua') {
      products = products.filter(p => p.category === this.selectedCategory);
    }

    if (this.searchQuery) {
      products = products.filter(p => 
        p.name.toLowerCase().includes(this.searchQuery) ||
        p.category.toLowerCase().includes(this.searchQuery)
      );
    }

    if (products.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="py-12 text-center text-stone-400">
            <p class="text-sm font-medium">Menu tidak ditemukan</p>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = products.map(prod => `
      <tr class="border-b border-stone-200/80 hover:bg-stone-50/60 transition-colors">
        <td class="py-3 px-4">
          <div class="flex items-center gap-3">
            <img src="${prod.image}" class="w-12 h-12 rounded-xl object-cover border border-stone-200" onerror="this.src='https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80'" />
            <div>
              <div class="font-bold text-stone-900 text-sm">${prod.name}</div>
              <div class="text-[11px] text-stone-400 line-clamp-1">${prod.description || '-'}</div>
            </div>
          </div>
        </td>
        <td class="py-3 px-4">
          <span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-warm-100 text-stone-700">
            ${prod.category}
          </span>
        </td>
        <td class="py-3 px-4 font-bold text-sm text-stone-900">
          ${Utils.formatIDR(prod.price)}
        </td>
        <td class="py-3 px-4">
          <button 
            type="button" 
            onclick="MenuAdminModule.toggleProductAvailability('${prod.id}')"
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
              prod.available 
                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
            }"
          >
            <span class="w-2 h-2 rounded-full ${prod.available ? 'bg-emerald-600' : 'bg-rose-600'}"></span>
            <span>${prod.available ? 'Tersedia' : 'Habis'}</span>
          </button>
        </td>
        <td class="py-3 px-4 text-right">
          <div class="flex items-center justify-end gap-1.5">
            <button 
              type="button" 
              onclick="MenuAdminModule.openEditModal('${prod.id}')"
              class="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-lg"
              title="Edit Menu"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
            </button>
            <button 
              type="button" 
              onclick="MenuAdminModule.deleteProduct('${prod.id}')"
              class="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
              title="Hapus Menu"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  toggleProductAvailability(productId) {
    const products = DataService.getProducts();
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    prod.available = !prod.available;
    DataService.saveProducts(products);

    SoundEffects.click();
    Utils.showToast(`Status menu ${prod.name} diubah menjadi: ${prod.available ? 'Tersedia' : 'Habis'}`, 'info');

    this.renderMenuTable();
    if (window.POSModule) POSModule.renderProducts();
  },

  openAddModal() {
    this.editingProductId = null;
    this.renderProductModal();
  },

  openEditModal(productId) {
    this.editingProductId = productId;
    this.renderProductModal();
  },

  renderProductModal() {
    const modal = document.getElementById('menu-form-modal');
    const content = document.getElementById('menu-form-modal-content');
    if (!modal || !content) return;

    let initial = {
      name: '',
      category: 'Espresso Based',
      price: 25000,
      image: '',
      description: ''
    };

    if (this.editingProductId) {
      const prod = DataService.getProducts().find(p => p.id === this.editingProductId);
      if (prod) initial = { ...prod };
    }

    this.currentUploadedImage = initial.image || '';

    content.innerHTML = `
      <div class="p-6">
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div>
            <h3 class="text-lg font-black text-stone-900">${this.editingProductId ? 'Edit Menu Kopi' : 'Tambah Menu Baru'}</h3>
            <p class="text-xs text-stone-500">Kelola katalog produk minuman & makanan kedai</p>
          </div>
          <button onclick="MenuAdminModule.closeModal()" class="text-stone-400 hover:text-stone-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <form onsubmit="MenuAdminModule.submitProduct(event)" class="space-y-3.5 py-4">
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Nama Produk Menu</label>
            <input 
              type="text" 
              id="menu-form-name" 
              value="${initial.name}" 
              required 
              class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none"
              placeholder="Contoh: Spanish Latte"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Kategori</label>
              <select id="menu-form-category" class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none bg-white">
                <option value="Espresso Based" ${initial.category === 'Espresso Based' ? 'selected' : ''}>Espresso Based</option>
                <option value="Manual Brew" ${initial.category === 'Manual Brew' ? 'selected' : ''}>Manual Brew</option>
                <option value="Non-Coffee" ${initial.category === 'Non-Coffee' ? 'selected' : ''}>Non-Coffee</option>
                <option value="Snacks / Pastry" ${initial.category === 'Snacks / Pastry' ? 'selected' : ''}>Snacks / Pastry</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Harga Jual (Rp)</label>
              <input 
                type="number" 
                id="menu-form-price" 
                value="${initial.price}" 
                required 
                min="0" 
                step="1000"
                class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm font-bold text-stone-900 focus:border-amber-800 focus:outline-none"
              />
            </div>
          </div>

          <!-- Upload Media Foto Produk (File Upload, Bukan URL) -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-xs font-bold text-stone-700 uppercase">Foto Produk Menu</label>
              <span class="text-[11px] text-stone-400">Media lokal (kamera / galeri)</span>
            </div>
            <div id="menu-image-upload-wrapper">
              ${this.renderImageUploadHTML()}
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Deskripsi Singkat</label>
            <textarea 
              id="menu-form-desc" 
              rows="2" 
              class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none"
              placeholder="Deskripsi cita rasa menu..."
            >${initial.description || ''}</textarea>
          </div>

          <div class="pt-4 flex items-center justify-end gap-2 border-t border-stone-200">
            <button 
              type="button" 
              onclick="MenuAdminModule.closeModal()"
              class="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-bold"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="px-5 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              ${this.editingProductId ? 'Simpan Perubahan' : 'Tambah Menu'}
            </button>
          </div>
        </form>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  closeModal() {
    const modal = document.getElementById('menu-form-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  submitProduct(e) {
    e.preventDefault();
    const name = document.getElementById('menu-form-name').value.trim();
    const category = document.getElementById('menu-form-category').value;
    const price = parseInt(document.getElementById('menu-form-price').value, 10) || 0;
    const image = this.currentUploadedImage || 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&auto=format&fit=crop&q=80';
    const description = document.getElementById('menu-form-desc').value.trim();

    if (!name) return;

    const products = DataService.getProducts();

    if (this.editingProductId) {
      const idx = products.findIndex(p => p.id === this.editingProductId);
      if (idx > -1) {
        products[idx] = { ...products[idx], name, category, price, image, description };
        Utils.showToast(`Menu ${name} berhasil diperbarui!`, 'success');
      }
    } else {
      const newId = 'prod-' + (products.length + 1);
      products.push({
        id: newId,
        name,
        category,
        price,
        image,
        description,
        available: true
      });
      Utils.showToast(`Menu ${name} berhasil ditambahkan!`, 'success');
    }

    DataService.saveProducts(products);
    SoundEffects.success();

    this.closeModal();
    this.renderCategoryFilter();
    this.renderMenuTable();
    if (window.POSModule) {
      POSModule.renderCategories();
      POSModule.renderProducts();
    }
    if (window.BOMModule) {
      BOMModule.renderProductList();
    }
  },

  deleteProduct(productId) {
    const products = DataService.getProducts();
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    if (confirm(`Hapus menu "${prod.name}" dari sistem?`)) {
      const updated = products.filter(p => p.id !== productId);
      DataService.saveProducts(updated);
      SoundEffects.click();
      Utils.showToast(`Menu ${prod.name} telah dihapus.`, 'info');

      this.renderMenuTable();
      if (window.POSModule) {
        POSModule.renderCategories();
        POSModule.renderProducts();
      }
      if (window.BOMModule) {
        BOMModule.renderProductList();
      }
    }
  }
};
