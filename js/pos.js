/**
 * POS Terminal Module - High-speed order entry & cart management
 */

const POSModule = {
  cart: [],
  selectedCategory: 'Semua',
  searchQuery: '',
  orderType: 'Dine-In',
  tableNumber: '01',
  customerName: 'Pelanggan',
  activeCustomizingProduct: null,

  init() {
    this.renderCategories();
    this.renderProducts();
    this.renderCart();
    this.bindEvents();
  },

  bindEvents() {
    // Search input
    const searchInput = document.getElementById('pos-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        this.renderProducts();
      });
    }

    // Order Type selector
    const orderTypeSelect = document.getElementById('order-type-select');
    if (orderTypeSelect) {
      orderTypeSelect.addEventListener('change', (e) => {
        this.orderType = e.target.value;
        const tableContainer = document.getElementById('table-number-container');
        if (tableContainer) {
          tableContainer.style.display = this.orderType === 'Dine-In' ? 'block' : 'none';
        }
      });
    }

    const tableInput = document.getElementById('table-number-input');
    if (tableInput) {
      tableInput.addEventListener('input', (e) => {
        this.tableNumber = e.target.value;
      });
    }

    const customerInput = document.getElementById('customer-name-input');
    if (customerInput) {
      customerInput.addEventListener('input', (e) => {
        this.customerName = e.target.value || 'Pelanggan';
      });
    }
  },

  getCategories() {
    const products = DataService.getProducts();
    const categories = ['Semua', ...new Set(products.map(p => p.category))];
    return categories;
  },

  renderCategories() {
    const container = document.getElementById('pos-category-tabs');
    if (!container) return;

    const categories = this.getCategories();
    container.innerHTML = categories.map(cat => `
      <button 
        type="button" 
        onclick="POSModule.setCategory('${cat}')"
        class="category-tab px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-150 whitespace-nowrap flex items-center gap-2 ${
          this.selectedCategory === cat 
            ? 'bg-amber-900 text-white shadow-md shadow-amber-900/20 active-scale' 
            : 'bg-warm-100 hover:bg-warm-200 text-stone-700'
        }"
      >
        <span>${cat}</span>
        ${cat === 'Semua' ? '' : `<span class="text-xs px-1.5 py-0.5 rounded-full ${this.selectedCategory === cat ? 'bg-amber-800 text-amber-100' : 'bg-warm-200 text-stone-600'}">${DataService.getProducts().filter(p => p.category === cat).length}</span>`}
      </button>
    `).join('');
  },

  setCategory(category) {
    this.selectedCategory = category;
    SoundEffects.click();
    this.renderCategories();
    this.renderProducts();
  },

  renderProducts() {
    const container = document.getElementById('pos-products-grid');
    if (!container) return;

    let products = DataService.getProducts();

    // Filter by category
    if (this.selectedCategory !== 'Semua') {
      products = products.filter(p => p.category === this.selectedCategory);
    }

    // Filter by search
    if (this.searchQuery) {
      products = products.filter(p => 
        p.name.toLowerCase().includes(this.searchQuery) ||
        p.category.toLowerCase().includes(this.searchQuery)
      );
    }

    if (products.length === 0) {
      container.innerHTML = `
        <div class="col-span-full py-16 text-center text-stone-400">
          <svg class="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <p class="text-base font-medium">Menu tidak ditemukan</p>
          <p class="text-xs text-stone-400 mt-1">Coba kata kunci lain atau pilih kategori Semua</p>
        </div>
      `;
      return;
    }

    container.innerHTML = products.map(product => {
      const isPastry = product.category === 'Snacks / Pastry';
      return `
        <div 
          onclick="${product.available ? `POSModule.openModifierModal('${product.id}')` : ''}"
          class="product-card group relative bg-white border border-stone-200/80 rounded-2xl p-3.5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200 ${
            product.available ? 'cursor-pointer hover:border-amber-700/60' : 'opacity-60 cursor-not-allowed bg-stone-50'
          }"
        >
          <div>
            <div class="relative w-full h-32 rounded-xl overflow-hidden mb-3 bg-stone-100">
              <img 
                src="${product.image}" 
                alt="${product.name}" 
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onerror="this.src='https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=500&auto=format&fit=crop&q=80'"
              />
              <span class="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full backdrop-blur-md bg-stone-900/70 text-stone-100">
                ${product.category}
              </span>
              ${!product.available ? `
                <div class="absolute inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center">
                  <span class="bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">HABIS</span>
                </div>
              ` : ''}
            </div>

            <h3 class="font-bold text-stone-800 text-sm leading-tight group-hover:text-amber-900 transition-colors line-clamp-2">
              ${product.name}
            </h3>
            <p class="text-xs text-stone-500 line-clamp-1 mt-1">${product.description || ''}</p>
          </div>

          <div class="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between">
            <span class="font-extrabold text-amber-950 text-sm">
              ${Utils.formatIDR(product.price)}
            </span>
            ${product.available ? `
              <button 
                type="button" 
                class="w-8 h-8 rounded-full bg-amber-100 text-amber-900 group-hover:bg-amber-900 group-hover:text-white flex items-center justify-center transition-colors shadow-xs"
                title="Kustomisasi & Tambah"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  },

  // Open the Modifier Modal for custom variants
  openModifierModal(productId) {
    const products = DataService.getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    this.activeCustomizingProduct = product;
    SoundEffects.click();

    const isBeverage = product.category.includes('Espresso') || product.category.includes('Brew') || product.category.includes('Non-Coffee');
    const isCoffee = product.category.includes('Espresso') || product.category.includes('Brew');

    const modal = document.getElementById('modifier-modal');
    const content = document.getElementById('modifier-modal-content');
    if (!modal || !content) return;

    content.innerHTML = `
      <div class="p-6">
        <!-- Header -->
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div class="flex items-center gap-3">
            <img src="${product.image}" class="w-14 h-14 rounded-xl object-cover shadow-xs border border-stone-200" />
            <div>
              <span class="text-xs uppercase font-semibold tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">${product.category}</span>
              <h3 class="text-lg font-bold text-stone-900 mt-0.5">${product.name}</h3>
              <p class="text-sm font-semibold text-amber-950" id="mod-base-price">${Utils.formatIDR(product.price)}</p>
            </div>
          </div>
          <button onclick="POSModule.closeModifierModal()" class="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg hover:bg-stone-100">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <!-- Modifiers Form -->
        <form id="modifier-form" class="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-1">
          <!-- Size / Ukuran Cup -->
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Ukuran Cup</label>
            <!-- Hidden radios for FormData -->
            <input type="radio" name="size" value="Regular" checked class="hidden" />
            <input type="radio" name="size" value="Large" class="hidden" />

            <div class="grid grid-cols-2 gap-2">
              <div 
                data-card-group="size" 
                data-val="Regular" 
                onclick="POSModule.selectCardModifier('size', 'Regular')"
                class="flex items-center justify-between p-2.5 rounded-xl border-2 border-amber-900 bg-amber-50/80 cursor-pointer transition-all shadow-xs"
              >
                <div class="flex items-center gap-2">
                  <div class="radio-dot w-4 h-4 rounded-full border-4 border-amber-900 bg-white flex items-center justify-center flex-shrink-0 transition-all"></div>
                  <span class="card-label text-sm font-bold text-stone-900">Regular (12oz)</span>
                </div>
                <span class="text-xs text-stone-500 font-medium">+Rp 0</span>
              </div>
              <div 
                data-card-group="size" 
                data-val="Large" 
                onclick="POSModule.selectCardModifier('size', 'Large')"
                class="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
              >
                <div class="flex items-center gap-2">
                  <div class="radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all"></div>
                  <span class="card-label text-sm font-medium text-stone-700">Large (16oz)</span>
                </div>
                <span class="text-xs font-bold text-amber-900">+Rp 5.000</span>
              </div>
            </div>
          </div>

          ${isBeverage ? `
            <!-- Milk Choice -->
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Pilihan Susu (Dairy / Plant-based)</label>
              <!-- Hidden radios for FormData -->
              <input type="radio" name="milk" value="Fresh Milk" checked class="hidden" />
              <input type="radio" name="milk" value="Oat Milk" class="hidden" />

              <div class="grid grid-cols-2 gap-2">
                <div 
                  data-card-group="milk" 
                  data-val="Fresh Milk" 
                  onclick="POSModule.selectCardModifier('milk', 'Fresh Milk')"
                  class="flex items-center justify-between p-2.5 rounded-xl border-2 border-amber-900 bg-amber-50/80 cursor-pointer transition-all shadow-xs"
                >
                  <div class="flex items-center gap-2">
                    <div class="radio-dot w-4 h-4 rounded-full border-4 border-amber-900 bg-white flex items-center justify-center flex-shrink-0 transition-all"></div>
                    <span class="card-label text-sm font-bold text-stone-900">Fresh Milk</span>
                  </div>
                  <span class="text-xs text-stone-500 font-medium">+Rp 0</span>
                </div>
                <div 
                  data-card-group="milk" 
                  data-val="Oat Milk" 
                  onclick="POSModule.selectCardModifier('milk', 'Oat Milk')"
                  class="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
                >
                  <div class="flex items-center gap-2">
                    <div class="radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all"></div>
                    <span class="card-label text-sm font-medium text-stone-700">Oat Milk (Oatly)</span>
                  </div>
                  <span class="text-xs font-bold text-amber-900">+Rp 6.000</span>
                </div>
              </div>
            </div>

            <!-- Sugar Level -->
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Tingkat Manis (Sugar Level)</label>
              <!-- Hidden radios for FormData -->
              <input type="radio" name="sugar" value="Normal" checked class="hidden" />
              <input type="radio" name="sugar" value="Less Sugar" class="hidden" />
              <input type="radio" name="sugar" value="No Sugar" class="hidden" />

              <div class="grid grid-cols-3 gap-2">
                <!-- Normal (100%) -->
                <div 
                  data-card-group="sugar" 
                  data-val="Normal" 
                  onclick="POSModule.selectCardModifier('sugar', 'Normal')" 
                  class="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border-2 border-amber-900 bg-amber-50/80 cursor-pointer transition-all shadow-xs"
                >
                  <div class="radio-dot w-4 h-4 rounded-full border-4 border-amber-900 bg-white flex items-center justify-center flex-shrink-0 transition-all"></div>
                  <span class="card-label text-xs font-bold text-stone-900 leading-tight">Normal (100%)</span>
                </div>

                <!-- Less Sugar (50%) -->
                <div 
                  data-card-group="sugar" 
                  data-val="Less Sugar" 
                  onclick="POSModule.selectCardModifier('sugar', 'Less Sugar')" 
                  class="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
                >
                  <div class="radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all"></div>
                  <span class="card-label text-xs font-medium text-stone-700 leading-tight">Less Sugar (50%)</span>
                </div>

                <!-- No Sugar (0%) -->
                <div 
                  data-card-group="sugar" 
                  data-val="No Sugar" 
                  onclick="POSModule.selectCardModifier('sugar', 'No Sugar')" 
                  class="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
                >
                  <div class="radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all"></div>
                  <span class="card-label text-xs font-medium text-stone-700 leading-tight">No Sugar (0%)</span>
                </div>
              </div>
            </div>

            <!-- Ice Level -->
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Tingkat Es (Ice Level)</label>
              <!-- Hidden radios for FormData -->
              <input type="radio" name="ice" value="Normal Ice" checked class="hidden" />
              <input type="radio" name="ice" value="Less Ice" class="hidden" />
              <input type="radio" name="ice" value="Hot" class="hidden" />

              <div class="grid grid-cols-3 gap-2">
                <!-- Normal Ice -->
                <div 
                  data-card-group="ice" 
                  data-val="Normal Ice" 
                  onclick="POSModule.selectCardModifier('ice', 'Normal Ice')" 
                  class="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border-2 border-amber-900 bg-amber-50/80 cursor-pointer transition-all shadow-xs"
                >
                  <div class="radio-dot w-4 h-4 rounded-full border-4 border-amber-900 bg-white flex items-center justify-center flex-shrink-0 transition-all"></div>
                  <span class="card-label text-xs font-bold text-stone-900 leading-tight">Normal Ice</span>
                </div>

                <!-- Less Ice -->
                <div 
                  data-card-group="ice" 
                  data-val="Less Ice" 
                  onclick="POSModule.selectCardModifier('ice', 'Less Ice')" 
                  class="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
                >
                  <div class="radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all"></div>
                  <span class="card-label text-xs font-medium text-stone-700 leading-tight">Less Ice</span>
                </div>

                <!-- Panas (Hot) -->
                <div 
                  data-card-group="ice" 
                  data-val="Hot" 
                  onclick="POSModule.selectCardModifier('ice', 'Hot')" 
                  class="flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
                >
                  <div class="radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all"></div>
                  <span class="card-label text-xs font-medium text-stone-700 leading-tight">Panas (Hot)</span>
                </div>
              </div>
            </div>
          ` : ''}

          ${isCoffee ? `
            <!-- Extra Shot -->
            <div>
              <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Tambahan Espresso Shot</label>
              <input type="checkbox" name="extraShot" id="mod-extra-shot" class="hidden" />
              <div 
                id="mod-extra-shot-card"
                onclick="POSModule.toggleExtraShot()" 
                class="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all"
              >
                <div class="flex items-center gap-2.5">
                  <div id="mod-extra-shot-indicator" class="w-5 h-5 rounded-md border border-stone-300 bg-white flex items-center justify-center transition-all"></div>
                  <span class="text-sm font-bold text-stone-900">+1 Extra Espresso Shot</span>
                </div>
                <span class="text-xs font-bold text-amber-900">+Rp 7.000</span>
              </div>
            </div>
          ` : ''}

          <!-- Special Notes -->
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1">Catatan Khusus (Notes)</label>
            <input 
              type="text" 
              id="mod-notes" 
              placeholder="Contoh: Pisahkan es, jangan terlalu manis..." 
              class="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-amber-800"
            />
          </div>
        </form>

        <!-- Footer / Action -->
        <div class="pt-4 border-t border-stone-200 flex items-center justify-between">
          <div>
            <span class="text-xs text-stone-500 block">Total Item</span>
            <span class="text-xl font-black text-amber-950" id="mod-calculated-price">${Utils.formatIDR(product.price)}</span>
          </div>
          <button 
            type="button" 
            onclick="POSModule.submitModifierModal()"
            class="px-6 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
            <span>Tambah ke Keranjang</span>
          </button>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    this.updateModalTotal();
  },

  closeModifierModal() {
    const modal = document.getElementById('modifier-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
    this.activeCustomizingProduct = null;
  },

  // Interactive modifier button pill selector (Sugar Level & Ice Level)
  selectModifier(group, value) {
    // 1. Update hidden radio input value for FormData
    const input = document.querySelector(`input[name="${group}"][value="${value}"]`);
    if (input) {
      input.checked = true;
    }

    // 2. Visually update buttons in this group
    const buttons = document.querySelectorAll(`[data-group="${group}"]`);
    buttons.forEach(btn => {
      const isSelected = btn.dataset.val === value;
      const checkIcon = btn.querySelector('.check-indicator');
      if (isSelected) {
        btn.className = 'mod-btn py-2.5 px-1.5 rounded-xl border-2 border-amber-950 bg-amber-900 text-white font-extrabold shadow-sm transition-all text-xs flex items-center justify-center gap-1.5 active-scale ring-2 ring-amber-900/20 cursor-pointer';
        if (checkIcon) checkIcon.classList.remove('hidden');
      } else {
        btn.className = 'mod-btn py-2.5 px-1.5 rounded-xl border border-stone-200 bg-white hover:bg-amber-50/40 text-stone-700 font-semibold hover:border-amber-700/60 transition-all text-xs flex items-center justify-center gap-1.5 active-scale cursor-pointer';
        if (checkIcon) checkIcon.classList.add('hidden');
      }
    });

    SoundEffects.click();
    this.updateModalTotal();
  },

  // Interactive card selector with circular radio dot (Cup Size, Milk Choice, Sugar Level, Ice Level)
  selectCardModifier(group, value) {
    const input = document.querySelector(`input[name="${group}"][value="${value}"]`);
    if (input) {
      input.checked = true;
    }

    const cards = document.querySelectorAll(`[data-card-group="${group}"]`);
    cards.forEach(card => {
      const isSelected = card.dataset.val === value;
      const radioDot = card.querySelector('.radio-dot');
      const textEl = card.querySelector('.card-label');

      if (isSelected) {
        card.classList.add('border-2', 'border-amber-900', 'bg-amber-50/80', 'shadow-xs');
        card.classList.remove('border-stone-200', 'bg-white');
        if (radioDot) {
          radioDot.className = 'radio-dot w-4 h-4 rounded-full border-4 border-amber-900 bg-white flex items-center justify-center flex-shrink-0 transition-all';
        }
        if (textEl) {
          textEl.classList.add('font-bold', 'text-stone-900');
          textEl.classList.remove('font-medium', 'text-stone-700');
        }
      } else {
        card.classList.remove('border-2', 'border-amber-900', 'bg-amber-50/80', 'shadow-xs');
        card.classList.add('border', 'border-stone-200', 'bg-white');
        if (radioDot) {
          radioDot.className = 'radio-dot w-4 h-4 rounded-full border border-stone-300 bg-white flex-shrink-0 transition-all';
        }
        if (textEl) {
          textEl.classList.remove('font-bold', 'text-stone-900');
          textEl.classList.add('font-medium', 'text-stone-700');
        }
      }
    });

    SoundEffects.click();
    this.updateModalTotal();
  },

  // Toggle Extra Espresso Shot Checkbox
  toggleExtraShot() {
    const checkbox = document.getElementById('mod-extra-shot');
    const card = document.getElementById('mod-extra-shot-card');
    const checkIcon = document.getElementById('mod-extra-shot-indicator');
    if (!checkbox) return;

    checkbox.checked = !checkbox.checked;

    if (card) {
      if (checkbox.checked) {
        card.className = 'flex items-center justify-between p-2.5 rounded-xl border-2 border-amber-900 bg-amber-50/80 cursor-pointer transition-all shadow-xs';
        if (checkIcon) {
          checkIcon.className = 'w-5 h-5 rounded-md bg-amber-900 text-white flex items-center justify-center transition-all';
          checkIcon.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>`;
        }
      } else {
        card.className = 'flex items-center justify-between p-2.5 rounded-xl border border-stone-200 bg-white hover:border-amber-600 hover:bg-stone-50 cursor-pointer transition-all';
        if (checkIcon) {
          checkIcon.className = 'w-5 h-5 rounded-md border border-stone-300 bg-white flex items-center justify-center transition-all';
          checkIcon.innerHTML = '';
        }
      }
    }

    SoundEffects.click();
    this.updateModalTotal();
  },

  getModalModifiers() {
    const form = document.getElementById('modifier-form');
    if (!form || !this.activeCustomizingProduct) return null;

    const formData = new FormData(form);
    const size = formData.get('size') || 'Regular';
    const milk = formData.get('milk') || 'Fresh Milk';
    const sugar = formData.get('sugar') || 'Normal';
    const ice = formData.get('ice') || 'Normal Ice';
    const extraShot = form.querySelector('#mod-extra-shot') ? form.querySelector('#mod-extra-shot').checked : false;
    const notes = document.getElementById('mod-notes') ? document.getElementById('mod-notes').value.trim() : '';

    let extraCost = 0;
    if (size === 'Large') extraCost += 5000;
    if (milk === 'Oat Milk') extraCost += 6000;
    if (extraShot) extraCost += 7000;

    return {
      size,
      milk,
      sugar,
      ice,
      extraShot,
      notes,
      extraCost,
      unitPrice: this.activeCustomizingProduct.price + extraCost
    };
  },

  updateModalTotal() {
    const mods = this.getModalModifiers();
    const priceEl = document.getElementById('mod-calculated-price');
    if (mods && priceEl) {
      priceEl.textContent = Utils.formatIDR(mods.unitPrice);
    }
  },

  submitModifierModal() {
    if (!this.activeCustomizingProduct) return;
    const mods = this.getModalModifiers();
    if (!mods) return;

    this.addToCart(this.activeCustomizingProduct, mods);
    this.closeModifierModal();
  },

  // Add item with modifiers to cart
  addToCart(product, modifiers = null) {
    if (!modifiers) {
      modifiers = {
        size: 'Regular',
        milk: 'Fresh Milk',
        sugar: 'Normal',
        ice: 'Normal Ice',
        extraShot: false,
        notes: '',
        extraCost: 0,
        unitPrice: product.price
      };
    }

    // Generate unique key based on id and modifiers configuration
    const modifierSignature = `${product.id}_${modifiers.size}_${modifiers.milk}_${modifiers.sugar}_${modifiers.ice}_${modifiers.extraShot}_${modifiers.notes}`;
    
    const existingIndex = this.cart.findIndex(item => item.signature === modifierSignature);

    if (existingIndex > -1) {
      this.cart[existingIndex].quantity += 1;
      this.cart[existingIndex].subtotal = this.cart[existingIndex].quantity * this.cart[existingIndex].unitPrice;
    } else {
      this.cart.push({
        id: product.id,
        name: product.name,
        category: product.category,
        image: product.image,
        unitPrice: modifiers.unitPrice,
        basePrice: product.price,
        quantity: 1,
        subtotal: modifiers.unitPrice,
        modifiers: modifiers,
        signature: modifierSignature
      });
    }

    SoundEffects.beep();
    this.renderCart();
  },

  updateQuantity(signature, delta) {
    const itemIndex = this.cart.findIndex(i => i.signature === signature);
    if (itemIndex === -1) return;

    const newQty = this.cart[itemIndex].quantity + delta;
    if (newQty <= 0) {
      this.cart.splice(itemIndex, 1);
    } else {
      this.cart[itemIndex].quantity = newQty;
      this.cart[itemIndex].subtotal = newQty * this.cart[itemIndex].unitPrice;
    }

    SoundEffects.click();
    this.renderCart();
  },

  removeItem(signature) {
    this.cart = this.cart.filter(i => i.signature !== signature);
    SoundEffects.click();
    this.renderCart();
  },

  clearCart() {
    if (this.cart.length === 0) return;
    if (confirm('Kosongkan semua pesanan di keranjang?')) {
      this.cart = [];
      SoundEffects.click();
      this.renderCart();
    }
  },

  calculateTotals() {
    const subtotal = this.cart.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = Math.round(subtotal * 0.10); // PB1 10%
    const total = subtotal + tax;
    return { subtotal, tax, total };
  },

  renderCart() {
    const cartItemsEl = document.getElementById('cart-items-list');
    const subtotalEl = document.getElementById('cart-subtotal');
    const taxEl = document.getElementById('cart-tax');
    const totalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('cart-checkout-btn');
    const cartCountBadge = document.getElementById('cart-count-badge');

    const { subtotal, tax, total } = this.calculateTotals();
    const totalItems = this.cart.reduce((sum, i) => sum + i.quantity, 0);

    if (cartCountBadge) {
      cartCountBadge.textContent = totalItems;
    }

    if (subtotalEl) subtotalEl.textContent = Utils.formatIDR(subtotal);
    if (taxEl) taxEl.textContent = Utils.formatIDR(tax);
    if (totalEl) totalEl.textContent = Utils.formatIDR(total);

    if (checkoutBtn) {
      checkoutBtn.disabled = this.cart.length === 0;
      checkoutBtn.innerHTML = `
        <div class="flex items-center justify-between w-full">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl bg-amber-900/60 flex items-center justify-center text-amber-200">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
            </div>
            <span class="font-extrabold text-sm tracking-wide">Proses Pembayaran</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="bg-amber-900/70 border border-amber-800/80 px-2.5 py-1 rounded-xl text-amber-200 font-mono font-bold text-xs" id="cart-btn-price">
              ${Utils.formatIDR(total)}
            </span>
            <svg class="w-4 h-4 text-amber-300 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"></path></svg>
          </div>
        </div>
      `;
    }

    if (!cartItemsEl) return;

    if (this.cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400">
          <div class="w-16 h-16 rounded-full bg-warm-100 flex items-center justify-center text-stone-300 mb-3">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
          </div>
          <p class="font-bold text-stone-700 text-sm">Keranjang Pesanan Kosong</p>
          <p class="text-xs text-stone-400 mt-1 max-w-[200px]">Pilih menu di sebelah kiri untuk menambahkan pesanan baru</p>
        </div>
      `;
      return;
    }

    cartItemsEl.innerHTML = this.cart.map(item => {
      const isPastry = item.category === 'Snacks / Pastry';
      const modPills = [];
      if (!isPastry) {
        if (item.modifiers.size) modPills.push(item.modifiers.size);
        if (item.modifiers.milk && item.modifiers.milk !== 'Fresh Milk') modPills.push(item.modifiers.milk);
        if (item.modifiers.ice && item.modifiers.ice !== 'Normal Ice') modPills.push(item.modifiers.ice);
        if (item.modifiers.sugar && item.modifiers.sugar !== 'Normal') modPills.push(item.modifiers.sugar);
        if (item.modifiers.extraShot) modPills.push('+Extra Shot');
      }

      return `
        <div class="p-3.5 bg-white border border-stone-200/90 rounded-2xl space-y-2.5 shadow-2xs hover:border-amber-700/40 hover:shadow-xs transition-all">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h4 class="font-bold text-stone-900 text-sm leading-tight">${item.name}</h4>
              <p class="text-xs font-semibold text-amber-950 mt-0.5">${Utils.formatIDR(item.unitPrice)}</p>
            </div>
            <button 
              type="button" 
              onclick="POSModule.removeItem('${item.signature}')"
              class="text-stone-300 hover:text-rose-600 transition-colors p-1"
              title="Hapus Item"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>

          ${modPills.length > 0 ? `
            <div class="flex flex-wrap gap-1">
              ${modPills.map(p => `
                <span class="text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/60 px-2 py-0.5 rounded-md">
                  ${p}
                </span>
              `).join('')}
            </div>
          ` : ''}

          ${item.modifiers.notes ? `
            <p class="text-[11px] text-amber-800 italic bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200/60">
              "${item.modifiers.notes}"
            </p>
          ` : ''}

          <div class="flex items-center justify-between pt-1.5 border-t border-stone-100">
            <!-- Quantity adjusters -->
            <div class="flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-lg p-0.5">
              <button 
                type="button" 
                onclick="POSModule.updateQuantity('${item.signature}', -1)"
                class="w-6 h-6 rounded flex items-center justify-center text-stone-600 hover:bg-stone-200/80 font-bold text-sm transition-colors"
              >
                -
              </button>
              <span class="w-6 text-center text-xs font-bold text-stone-900">${item.quantity}</span>
              <button 
                type="button" 
                onclick="POSModule.updateQuantity('${item.signature}', 1)"
                class="w-6 h-6 rounded flex items-center justify-center text-stone-600 hover:bg-stone-200/80 font-bold text-sm transition-colors"
              >
                +
              </button>
            </div>

            <span class="font-extrabold text-stone-900 text-sm">
              ${Utils.formatIDR(item.subtotal)}
            </span>
          </div>
        </div>
      `;
    }).join('');
  }
};
