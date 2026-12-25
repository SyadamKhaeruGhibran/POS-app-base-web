/**
 * Recipe Mapping / Bill of Materials (BOM) Module - Screen 6
 * Connects finished menu items to raw material deductions.
 * Calculates COGS (HPP) and gross margins.
 */

const BOMModule = {
  selectedProductId: null,
  searchQuery: '',

  init() {
    const products = DataService.getProducts();
    if (products.length > 0 && !this.selectedProductId) {
      this.selectedProductId = products[0].id;
    }
    this.bindEvents();
    this.renderProductList();
    this.renderRecipeDetail();
  },

  bindEvents() {
    const searchInput = document.getElementById('bom-search-product');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        this.renderProductList();
      });
    }
  },

  selectProduct(productId) {
    this.selectedProductId = productId;
    SoundEffects.click();
    this.renderProductList();
    this.renderRecipeDetail();
  },

  renderProductList() {
    const container = document.getElementById('bom-products-list');
    if (!container) return;

    let products = DataService.getProducts();
    const recipes = DataService.getRecipes();

    if (this.searchQuery) {
      products = products.filter(p => 
        p.name.toLowerCase().includes(this.searchQuery) ||
        p.category.toLowerCase().includes(this.searchQuery)
      );
    }

    container.innerHTML = products.map(p => {
      const isSelected = p.id === this.selectedProductId;
      const count = (recipes[p.id] || []).length;

      return `
        <button 
          type="button" 
          onclick="BOMModule.selectProduct('${p.id}')"
          class="w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
            isSelected 
              ? 'bg-amber-900 border-amber-900 text-white shadow-md' 
              : 'bg-white border-stone-200 hover:border-amber-700/50 text-stone-800'
          }"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <img src="${p.image}" class="w-10 h-10 rounded-lg object-cover flex-shrink-0" onerror="this.src='https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80'" />
            <div class="truncate">
              <div class="font-bold text-xs truncate ${isSelected ? 'text-white' : 'text-stone-900'}">${p.name}</div>
              <div class="text-[10px] ${isSelected ? 'text-amber-200' : 'text-stone-500'}">${p.category} • ${Utils.formatIDR(p.price)}</div>
            </div>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
            isSelected ? 'bg-amber-800 text-amber-100' : 'bg-warm-100 text-stone-600'
          }">
            ${count} Bahan
          </span>
        </button>
      `;
    }).join('');
  },

  renderRecipeDetail() {
    const container = document.getElementById('bom-detail-container');
    if (!container) return;

    const products = DataService.getProducts();
    const materials = DataService.getMaterials();
    const recipes = DataService.getRecipes();

    const product = products.find(p => p.id === this.selectedProductId);
    if (!product) {
      container.innerHTML = `
        <div class="py-16 text-center text-stone-400">
          <p class="text-sm">Pilih produk di panel sebelah kiri untuk mengatur resep</p>
        </div>
      `;
      return;
    }

    const currentIngredients = recipes[product.id] || [];

    // Calculate Estimated Cost of Goods Sold (HPP)
    let totalHPP = 0;
    const ingredientRows = currentIngredients.map((item, idx) => {
      const mat = materials.find(m => m.id === item.materialId);
      const matName = mat ? mat.name : 'Bahan Baku Tidak Ditemukan';
      const unit = mat ? mat.unit : '';
      const costPerUnit = mat ? (mat.costPerUnit || 0) : 0;
      const subCost = costPerUnit * item.quantity;
      totalHPP += subCost;

      return `
        <tr class="border-b border-stone-200/80 hover:bg-stone-50/70 transition-colors">
          <td class="py-3 px-4">
            <div class="font-bold text-stone-900 text-sm">${matName}</div>
            <div class="text-[11px] text-stone-400">Kategori: ${mat ? mat.category : '-'}</div>
          </td>
          <td class="py-3 px-4">
            <div class="flex items-center gap-1.5">
              <input 
                type="number" 
                min="0.1" 
                step="any"
                value="${item.quantity}" 
                onchange="BOMModule.updateIngredientQty('${product.id}', '${item.materialId}', this.value)"
                class="w-20 px-2.5 py-1 text-sm font-bold border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-amber-800"
              />
              <span class="text-xs font-semibold text-stone-600">${unit}</span>
            </div>
          </td>
          <td class="py-3 px-4 text-xs font-bold text-stone-700">
            ${Utils.formatIDR(subCost)}
            <span class="text-[10px] text-stone-400 block font-normal">(@ ${Utils.formatIDR(costPerUnit)})</span>
          </td>
          <td class="py-3 px-4 text-right">
            <button 
              type="button" 
              onclick="BOMModule.removeIngredientFromRecipe('${product.id}', '${item.materialId}')"
              class="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
              title="Hapus dari resep"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    const grossMargin = product.price > 0 ? Math.round(((product.price - totalHPP) / product.price) * 100) : 0;

    container.innerHTML = `
      <div class="space-y-5">
        <!-- Active Product Header -->
        <div class="bg-warm-50/70 p-4 rounded-2xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3.5">
            <img src="${product.image}" class="w-16 h-16 rounded-xl object-cover border border-stone-200 shadow-xs" onerror="this.src='https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80'" />
            <div>
              <span class="text-xs uppercase font-bold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-md">${product.category}</span>
              <h2 class="text-lg font-black text-stone-900 mt-1">${product.name}</h2>
              <p class="text-xs text-stone-500">Harga Jual Menu: <strong class="text-stone-900">${Utils.formatIDR(product.price)}</strong></p>
            </div>
          </div>

          <!-- COGS / HPP Analytics Card -->
          <div class="bg-white p-3 rounded-xl border border-stone-200 shadow-xs flex items-center gap-4 text-xs">
            <div>
              <span class="text-stone-400 block text-[10px] uppercase font-bold">Estimasi HPP (Modal)</span>
              <span class="text-sm font-black text-amber-950">${Utils.formatIDR(totalHPP)}</span>
            </div>
            <div class="border-l border-stone-200 pl-4">
              <span class="text-stone-400 block text-[10px] uppercase font-bold">Gross Margin</span>
              <span class="text-sm font-black ${grossMargin >= 65 ? 'text-emerald-700' : 'text-amber-700'}">${grossMargin}%</span>
            </div>
          </div>
        </div>

        <!-- Recipe BOM Composition Table -->
        <div class="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
          <div class="p-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
            <div>
              <h3 class="text-sm font-black text-stone-900">Komposisi Resep / Bill of Materials (BOM)</h3>
              <p class="text-xs text-stone-500">Bahan yang otomatis terpotong dari stok saat 1 unit menu ini terjual</p>
            </div>
            <button 
              type="button" 
              onclick="BOMModule.openAddIngredientModal('${product.id}')"
              class="px-3.5 py-1.5 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
              <span>+ Tambah Bahan Baku</span>
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left">
              <thead>
                <tr class="text-[11px] font-bold text-stone-400 uppercase bg-stone-50/50 border-b border-stone-200">
                  <th class="py-2.5 px-4">Nama Bahan Baku</th>
                  <th class="py-2.5 px-4">Takaran per Porsi</th>
                  <th class="py-2.5 px-4">Estimasi Biaya</th>
                  <th class="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${currentIngredients.length > 0 ? ingredientRows : `
                  <tr>
                    <td colspan="4" class="py-12 text-center text-stone-400">
                      <p class="text-sm font-medium">Belum ada bahan baku yang dihubungkan ke menu ini</p>
                      <button onclick="BOMModule.openAddIngredientModal('${product.id}')" class="text-xs text-amber-900 font-bold hover:underline mt-1.5 block mx-auto">+ Tambahkan Bahan Pertama</button>
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>

          <div class="p-4 bg-warm-50 border-t border-stone-200 flex items-center justify-between">
            <p class="text-xs text-stone-500">
              Setiap kali menu <strong>${product.name}</strong> dipesan di POS, sistem akan memotong jumlah bahan di atas secara otomatis.
            </p>
            <button 
              type="button" 
              onclick="BOMModule.saveRecipeChanges('${product.id}')"
              class="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md transition-colors flex items-center gap-1.5"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
              <span>Simpan Perubahan Resep</span>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  updateIngredientQty(productId, materialId, newQtyStr) {
    const newQty = parseFloat(newQtyStr);
    if (isNaN(newQty) || newQty <= 0) return;

    const recipes = DataService.getRecipes();
    const recipeList = recipes[productId] || [];
    const item = recipeList.find(i => i.materialId === materialId);
    if (item) {
      item.quantity = newQty;
      recipes[productId] = recipeList;
      DataService.saveRecipes(recipes);
      this.renderRecipeDetail();
    }
  },

  removeIngredientFromRecipe(productId, materialId) {
    const recipes = DataService.getRecipes();
    const recipeList = recipes[productId] || [];
    const updated = recipeList.filter(i => i.materialId !== materialId);
    recipes[productId] = updated;
    DataService.saveRecipes(recipes);

    SoundEffects.click();
    Utils.showToast('Bahan baku dihapus dari resep', 'info');
    this.renderProductList();
    this.renderRecipeDetail();
  },

  openAddIngredientModal(productId) {
    const modal = document.getElementById('bom-add-modal');
    const content = document.getElementById('bom-add-modal-content');
    if (!modal || !content) return;

    const materials = DataService.getMaterials();
    const recipes = DataService.getRecipes();
    const existingIds = (recipes[productId] || []).map(i => i.materialId);

    // Filter materials that are not yet in the recipe
    const availableMaterials = materials.filter(m => !existingIds.includes(m.id));

    content.innerHTML = `
      <div class="p-6">
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div>
            <h3 class="text-lg font-black text-stone-900">Tambah Bahan Baku ke Resep</h3>
            <p class="text-xs text-stone-500">Pilih bahan baku dan takaran yang dibutuhkan untuk 1 porsi</p>
          </div>
          <button onclick="BOMModule.closeAddIngredientModal()" class="text-stone-400 hover:text-stone-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        ${availableMaterials.length === 0 ? `
          <div class="py-8 text-center text-stone-400">
            <p class="text-sm font-medium">Semua bahan baku yang terdaftar sudah dimasukkan ke resep ini.</p>
          </div>
        ` : `
          <form onsubmit="BOMModule.submitAddIngredient(event, '${productId}')" class="space-y-4 py-4">
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Pilih Bahan Baku</label>
              <select id="bom-select-material" class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none bg-white">
                ${availableMaterials.map(m => `
                  <option value="${m.id}">${m.name} (${m.category}) - Stok: ${m.stock} ${m.unit}</option>
                `).join('')}
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Takaran per 1 Porsi</label>
              <input 
                type="number" 
                id="bom-input-quantity" 
                min="0.1" 
                step="any"
                required 
                class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm font-bold focus:border-amber-800 focus:outline-none"
                placeholder="Contoh: 18 (gram) atau 150 (ml) atau 1 (pcs)"
              />
            </div>

            <div class="pt-3 flex items-center justify-end gap-2 border-t border-stone-200">
              <button 
                type="button" 
                onclick="BOMModule.closeAddIngredientModal()"
                class="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-bold"
              >
                Batal
              </button>
              <button 
                type="submit" 
                class="px-5 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
              >
                Tambahkan Bahan
              </button>
            </div>
          </form>
        `}
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  closeAddIngredientModal() {
    const modal = document.getElementById('bom-add-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  submitAddIngredient(e, productId) {
    e.preventDefault();
    const select = document.getElementById('bom-select-material');
    const qtyInput = document.getElementById('bom-input-quantity');
    if (!select || !qtyInput) return;

    const materialId = select.value;
    const quantity = parseFloat(qtyInput.value);

    if (!materialId || isNaN(quantity) || quantity <= 0) return;

    const recipes = DataService.getRecipes();
    const recipeList = recipes[productId] || [];
    recipeList.push({ materialId, quantity });
    recipes[productId] = recipeList;
    DataService.saveRecipes(recipes);

    SoundEffects.success();
    Utils.showToast('Bahan baku berhasil ditambahkan ke resep!', 'success');

    this.closeAddIngredientModal();
    this.renderProductList();
    this.renderRecipeDetail();
  },

  saveRecipeChanges(productId) {
    SoundEffects.success();
    Utils.showToast('Resep Bill of Materials (BOM) berhasil disimpan!', 'success');
  }
};
