/**
 * Checkout & Payment Module - Screen 4
 * Includes multi-payment options, real-time change calculation, 
 * and automatic inventory stock deduction via Bill of Materials (BOM).
 */

const CheckoutModule = {
  activeMethod: 'Tunai',
  cashReceived: 0,
  lastCompletedTransaction: null,

  openModal() {
    if (POSModule.cart.length === 0) {
      Utils.showToast('Keranjang masih kosong!', 'error');
      return;
    }

    const { total } = POSModule.calculateTotals();
    this.cashReceived = total; // Default to exact cash
    this.activeMethod = 'Tunai';

    const modal = document.getElementById('checkout-modal');
    if (!modal) return;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    SoundEffects.click();

    this.renderPaymentMethodView();
    this.updateBillHeader();
  },

  closeModal() {
    const modal = document.getElementById('checkout-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  setPaymentMethod(method) {
    this.activeMethod = method;
    SoundEffects.click();

    const buttons = document.querySelectorAll('.payment-tab-btn');
    buttons.forEach(btn => {
      const isSelected = btn.dataset.method === method;
      btn.className = `payment-tab-btn p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs font-bold ${
        isSelected
          ? 'bg-amber-900 border-amber-900 text-white shadow-md'
          : 'bg-white border-stone-200 text-stone-700 hover:border-amber-700/50'
      }`;
    });

    this.renderPaymentMethodView();
  },

  updateBillHeader() {
    const { total } = POSModule.calculateTotals();
    const tagihanEl = document.getElementById('checkout-total-bill');
    if (tagihanEl) {
      tagihanEl.textContent = Utils.formatIDR(total);
    }
  },

  renderPaymentMethodView() {
    const container = document.getElementById('payment-detail-container');
    if (!container) return;

    const { total } = POSModule.calculateTotals();

    if (this.activeMethod === 'Tunai') {
      // Suggest cash shortcuts
      const shortcuts = [
        { label: 'Uang Pas', amount: total },
        { label: 'Rp 50.000', amount: 50000 },
        { label: 'Rp 100.000', amount: 100000 },
        { label: 'Rp 200.000', amount: 200000 }
      ].filter(s => s.amount >= total || s.label === 'Uang Pas');

      const change = Math.max(0, this.cashReceived - total);
      const isSufficient = this.cashReceived >= total;

      container.innerHTML = `
        <div class="space-y-4">
          <!-- Quick Cash Chips -->
          <div>
            <label class="block text-xs font-bold text-stone-600 uppercase tracking-wider mb-2">Pilihan Cepat Nominal Uang</label>
            <div class="grid grid-cols-4 gap-2">
              ${shortcuts.map(s => `
                <button 
                  type="button" 
                  onclick="CheckoutModule.setCashReceived(${s.amount})"
                  class="py-2.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                    this.cashReceived === s.amount 
                      ? 'bg-amber-100 border-amber-800 text-amber-950 font-black ring-2 ring-amber-800/20' 
                      : 'bg-warm-50 border-stone-200 text-stone-800 hover:border-amber-600'
                  }"
                >
                  ${s.label}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Cash Input -->
          <div>
            <label class="block text-xs font-bold text-stone-600 uppercase tracking-wider mb-1.5">Jumlah Uang Diterima</label>
            <div class="relative">
              <span class="absolute left-3.5 top-3 text-stone-400 font-bold text-sm">Rp</span>
              <input 
                type="number" 
                id="cash-received-input" 
                value="${this.cashReceived}" 
                oninput="CheckoutModule.onCashInputChange(this.value)"
                class="w-full pl-11 pr-4 py-2.5 bg-white border border-stone-300 rounded-xl font-bold text-lg text-stone-900 focus:outline-none focus:border-amber-800 focus:ring-1 focus:ring-amber-800"
                placeholder="0"
              />
            </div>
          </div>

          <!-- Change Calculation Display -->
          <div class="p-4 rounded-xl border ${isSufficient ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200'} transition-all">
            <div class="flex items-center justify-between">
              <div>
                <span class="text-xs font-bold ${isSufficient ? 'text-emerald-800' : 'text-rose-800'} uppercase tracking-wide block">
                  ${isSufficient ? 'Uang Kembalian' : 'Uang Pembayaran Kurang'}
                </span>
                <span class="text-2xl font-black ${isSufficient ? 'text-emerald-700' : 'text-rose-600'}">
                  ${isSufficient ? Utils.formatIDR(change) : Utils.formatIDR(total - this.cashReceived)}
                </span>
              </div>
              <div class="w-10 h-10 rounded-full flex items-center justify-center ${isSufficient ? 'bg-emerald-200/60 text-emerald-800' : 'bg-rose-200/60 text-rose-800'}">
                ${isSufficient ? `
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
                ` : `
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                `}
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (this.activeMethod === 'QRIS') {
      const trxId = 'QRIS-' + Date.now().toString().slice(-6);
      container.innerHTML = `
        <div class="text-center py-2 space-y-3">
          <div class="bg-white p-4 rounded-2xl border border-stone-200 inline-block shadow-xs">
            <!-- Simulated QRIS Graphic -->
            <div class="relative w-44 h-44 bg-stone-900 rounded-xl p-2 mx-auto flex flex-col justify-between items-center text-white">
              <div class="text-[9px] font-bold tracking-widest uppercase bg-stone-800 w-full py-0.5 rounded text-center">QRIS • STANDAR PEMBAYARAN</div>
              <div class="bg-white p-2 rounded-lg">
                <svg class="w-24 h-24 text-stone-950" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm8-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm11-2h2v2h-2v-2zm3 0h2v2h-2v-2zm-3 3h2v2h-2v-2zm3 0h2v2h-2v-2zm-3 3h2v2h-2v-2zm3 0h2v2h-2v-2zm-6-6h2v5h-2v-5zm6-5h2v2h-2V7z"/>
                </svg>
              </div>
              <div class="text-[10px] font-black text-amber-300">KEDAI RUMBUR ARTISANAL</div>
            </div>
          </div>
          <div>
            <p class="text-xs font-bold text-stone-700">Scan QR Code menggunakan GoPay, OVO, BCA, atau m-Banking</p>
            <p class="text-[11px] text-stone-400 mt-0.5">Ref: ${trxId} • Nominal: <strong class="text-stone-900">${Utils.formatIDR(total)}</strong></p>
          </div>
          <button 
            type="button" 
            onclick="CheckoutModule.simulateQRISSuccess()"
            class="px-4 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold rounded-lg transition-colors border border-emerald-300"
          >
            ⚡ Simulasikan Pembayaran QRIS Sukses
          </button>
        </div>
      `;
    } else if (this.activeMethod === 'Transfer Bank') {
      container.innerHTML = `
        <div class="space-y-3 py-1">
          <p class="text-xs text-stone-600 font-medium">Pilih Bank Rekening Virtual Account Kedai Rumbur:</p>
          <div class="space-y-2">
            <div class="p-3 rounded-xl border border-amber-800/40 bg-amber-50/50 flex items-center justify-between">
              <div>
                <span class="text-xs font-extrabold text-stone-900 block">BCA Virtual Account</span>
                <span class="text-sm font-mono font-bold text-amber-950 tracking-wider">8277 0812 3991 002</span>
              </div>
              <button onclick="Utils.showToast('Nomor VA berhasil disalin', 'info')" class="text-xs font-bold text-amber-900 hover:underline">Salin</button>
            </div>
            <div class="p-3 rounded-xl border border-stone-200 bg-white flex items-center justify-between">
              <div>
                <span class="text-xs font-bold text-stone-800 block">Mandiri VA</span>
                <span class="text-sm font-mono font-bold text-stone-600 tracking-wider">8901 0812 3991 002</span>
              </div>
              <button onclick="Utils.showToast('Nomor VA berhasil disalin', 'info')" class="text-xs font-bold text-stone-500 hover:underline">Salin</button>
            </div>
          </div>
          <p class="text-[11px] text-stone-400">Total tagihan: <strong>${Utils.formatIDR(total)}</strong>. Sistem akan otomatis memverifikasi mutasi bank.</p>
        </div>
      `;
    } else if (this.activeMethod === 'E-Wallet') {
      container.innerHTML = `
        <div class="space-y-3 py-2">
          <label class="block text-xs font-bold text-stone-600 uppercase tracking-wide">Pilih Penyedia Dompet Digital</label>
          <div class="grid grid-cols-4 gap-2">
            <button type="button" class="p-2 border rounded-xl text-center hover:border-amber-800 bg-white">
              <span class="text-xs font-bold text-sky-600 block">GoPay</span>
            </button>
            <button type="button" class="p-2 border rounded-xl text-center hover:border-amber-800 bg-white">
              <span class="text-xs font-bold text-purple-600 block">OVO</span>
            </button>
            <button type="button" class="p-2 border rounded-xl text-center hover:border-amber-800 bg-white">
              <span class="text-xs font-bold text-blue-500 block">DANA</span>
            </button>
            <button type="button" class="p-2 border rounded-xl text-center hover:border-amber-800 bg-white">
              <span class="text-xs font-bold text-orange-600 block">Shopee</span>
            </button>
          </div>
          <div>
            <label class="block text-xs font-bold text-stone-600 mb-1">Nomor Handphone Pelanggan</label>
            <input type="text" placeholder="08xxxxxxxxxx" class="w-full px-3 py-2 border rounded-xl text-sm focus:border-amber-800 focus:outline-none" />
          </div>
        </div>
      `;
    }
  },

  setCashReceived(amount) {
    this.cashReceived = amount;
    SoundEffects.click();
    this.renderPaymentMethodView();
  },

  onCashInputChange(val) {
    this.cashReceived = parseInt(val, 10) || 0;
    this.renderPaymentMethodView();
  },

  simulateQRISSuccess() {
    const { total } = POSModule.calculateTotals();
    this.cashReceived = total;
    Utils.showToast('Pembayaran QRIS Berhasil Diverifikasi!', 'success');
    this.processPayment();
  },

  // Process transaction & deduct inventory based on BOM
  processPayment() {
    const { subtotal, tax, total } = POSModule.calculateTotals();

    if (this.activeMethod === 'Tunai' && this.cashReceived < total) {
      SoundEffects.error();
      Utils.showToast('Nomor uang tunai kurang dari total tagihan!', 'error');
      return;
    }

    const change = this.activeMethod === 'Tunai' ? Math.max(0, this.cashReceived - total) : 0;
    const currentShift = DataService.getShift();
    const activeUser = App.currentUser || { name: 'Kasir (Barista)' };

    // Create Transaction Record
    const transactions = DataService.getTransactions();
    const newOrderNumber = '#' + String(transactions.length + 1).padStart(2, '0');
    const newTransaction = {
      id: 'TRX-' + (1000 + transactions.length + 1),
      orderNumber: newOrderNumber,
      timestamp: new Date().toISOString(),
      cashierName: activeUser.name,
      orderType: POSModule.orderType === 'Dine-In' ? `Dine-In (Meja ${POSModule.tableNumber})` : POSModule.orderType,
      customerName: POSModule.customerName || 'Pelanggan',
      items: JSON.parse(JSON.stringify(POSModule.cart)),
      subtotal,
      tax,
      total,
      paymentMethod: this.activeMethod,
      cashReceived: this.activeMethod === 'Tunai' ? this.cashReceived : total,
      change,
      status: 'COMPLETED'
    };

    // 1. AUTOMATIC INVENTORY DEDUCTION (BOM)
    const deductionLogs = DataService.deductInventoryForOrder(POSModule.cart);

    // 2. Save Transaction
    transactions.unshift(newTransaction);
    DataService.saveTransactions(transactions);

    // 3. Audio & Haptics
    SoundEffects.success();

    this.lastCompletedTransaction = {
      transaction: newTransaction,
      deductions: deductionLogs
    };

    // 4. Close Checkout Modal
    this.closeModal();

    // 5. Open Success & Receipt Dialog
    this.openReceiptModal(newTransaction, deductionLogs);

    // 6. Reset Cart & Refresh View
    POSModule.cart = [];
    POSModule.renderCart();

    // 7. Refresh background components
    if (window.InventoryModule) InventoryModule.renderMaterialsTable();
    if (window.DashboardModule) DashboardModule.refresh();
  },

  openReceiptModal(transaction, deductions = []) {
    const modal = document.getElementById('receipt-modal');
    const content = document.getElementById('receipt-modal-content');
    if (!modal || !content) return;

    content.innerHTML = ReceiptModule.generateReceiptHTML(transaction, deductions);

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  closeReceiptModal() {
    const modal = document.getElementById('receipt-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }
};
