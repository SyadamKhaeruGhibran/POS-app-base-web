/**
 * Shift & Cash Drawer Reconciliation Module
 * Handles opening cash drawer float, closing shift, cash audit, and discrepancy reports.
 */

const ShiftModule = {
  openShiftModal() {
    const shift = DataService.getShift();
    const modal = document.getElementById('shift-modal');
    const content = document.getElementById('shift-modal-content');
    if (!modal || !content) return;

    if (shift && shift.isOpen) {
      this.renderCloseShiftView(shift, content);
    } else {
      this.renderOpenShiftView(content);
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    SoundEffects.click();
  },

  closeShiftModal() {
    const modal = document.getElementById('shift-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  renderOpenShiftView(content) {
    const activeUser = App.currentUser || { name: 'Kasir (Barista)' };
    content.innerHTML = `
      <div class="p-6">
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div>
            <span class="text-xs font-bold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded">Manajemen Kasir</span>
            <h3 class="text-lg font-black text-stone-900 mt-1">Buka Shift Kasir Baru</h3>
            <p class="text-xs text-stone-500">Masukkan modal uang tunai awal di laci kasir (Cash Float)</p>
          </div>
          <button onclick="ShiftModule.closeShiftModal()" class="text-stone-400 hover:text-stone-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <form onsubmit="ShiftModule.submitOpenShift(event)" class="space-y-4 py-4">
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Nama Kasir Bertugas</label>
            <input type="text" value="${activeUser.name}" readonly class="w-full px-3.5 py-2.5 bg-stone-100 border border-stone-200 rounded-xl text-sm font-semibold text-stone-700" />
          </div>

          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Modal Awal Laci Kasir (Rp)</label>
            <input 
              type="number" 
              id="shift-starting-cash" 
              required 
              min="0" 
              step="1000"
              value="250000"
              class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-base font-black text-stone-900 focus:border-amber-800 focus:outline-none"
              placeholder="250000"
              autofocus
            />
            <p class="text-[11px] text-stone-400 mt-1">Uang pecahan kecil untuk kembalian pelanggan (rekomendasi: Rp 200.000 - Rp 300.000)</p>
          </div>

          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Catatan Shift</label>
            <input 
              type="text" 
              id="shift-notes" 
              placeholder="Contoh: Pecahan 20k x 5, 10k x 10, 5k x 10" 
              class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:border-amber-800 focus:outline-none"
            />
          </div>

          <div class="pt-4 flex items-center justify-end gap-2 border-t border-stone-200">
            <button 
              type="button" 
              onclick="ShiftModule.closeShiftModal()"
              class="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-bold"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              Buka Shift & Aktifkan Laci
            </button>
          </div>
        </form>
      </div>
    `;
  },

  submitOpenShift(e) {
    e.preventDefault();
    const cash = parseInt(document.getElementById('shift-starting-cash').value, 10) || 0;
    const notes = document.getElementById('shift-notes').value.trim();
    const activeUser = App.currentUser || { name: 'Kasir (Barista)' };

    const newShift = {
      isOpen: true,
      openedAt: new Date().toISOString(),
      openedBy: activeUser.name,
      startingCash: cash,
      notes: notes
    };

    DataService.saveShift(newShift);
    SoundEffects.success();
    Utils.showToast(`Shift kasir dibuka oleh ${activeUser.name} dengan modal ${Utils.formatIDR(cash)}`, 'success');
    this.closeShiftModal();
    this.updateHeaderBadge();
  },

  renderCloseShiftView(shift, content) {
    const transactions = DataService.getTransactions();
    const shiftStart = new Date(shift.openedAt).getTime();
    
    // Transactions during this shift
    const shiftTrx = transactions.filter(t => new Date(t.timestamp).getTime() >= shiftStart);

    const cashSales = shiftTrx.filter(t => t.paymentMethod === 'Tunai').reduce((sum, t) => sum + t.total, 0);
    const nonCashSales = shiftTrx.filter(t => t.paymentMethod !== 'Tunai').reduce((sum, t) => sum + t.total, 0);
    const totalSales = cashSales + nonCashSales;
    const expectedCashInDrawer = shift.startingCash + cashSales;

    content.innerHTML = `
      <div class="p-6">
        <div class="flex items-start justify-between pb-4 border-b border-stone-200">
          <div>
            <span class="text-xs font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded">Tutup Shift & Rekonsiliasi Kas</span>
            <h3 class="text-lg font-black text-stone-900 mt-1">Laporan Kasir Akhir Shift</h3>
            <p class="text-xs text-stone-500">Dibuka sejak: ${Utils.formatDateTime(shift.openedAt)} oleh ${shift.openedBy}</p>
          </div>
          <button onclick="ShiftModule.closeShiftModal()" class="text-stone-400 hover:text-stone-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <div class="py-4 space-y-4">
          <!-- Summary Cards -->
          <div class="grid grid-cols-3 gap-2.5 text-xs">
            <div class="p-3 bg-stone-50 rounded-xl border border-stone-200">
              <span class="text-stone-400 block font-bold text-[10px] uppercase">Modal Awal</span>
              <span class="text-sm font-black text-stone-800">${Utils.formatIDR(shift.startingCash)}</span>
            </div>
            <div class="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
              <span class="text-emerald-700 block font-bold text-[10px] uppercase">Penjualan Tunai</span>
              <span class="text-sm font-black text-emerald-800">${Utils.formatIDR(cashSales)}</span>
            </div>
            <div class="p-3 bg-sky-50/70 rounded-xl border border-sky-200">
              <span class="text-sky-700 block font-bold text-[10px] uppercase">Non-Tunai (QRIS/Bank)</span>
              <span class="text-sm font-black text-sky-800">${Utils.formatIDR(nonCashSales)}</span>
            </div>
          </div>

          <div class="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200 flex items-center justify-between text-xs">
            <div>
              <span class="text-stone-600 block">Total Uang Fisik Seharusnya di Laci (Modal + Tunai):</span>
              <span class="text-base font-black text-amber-950">${Utils.formatIDR(expectedCashInDrawer)}</span>
            </div>
            <span class="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">${shiftTrx.length} Pesanan</span>
          </div>

          <!-- Cash Audit Input -->
          <div>
            <label class="block text-xs font-bold text-stone-700 uppercase mb-1">Hitungan Uang Fisik Nyata di Laci (Actual Cash)</label>
            <input 
              type="number" 
              id="shift-actual-cash" 
              value="${expectedCashInDrawer}" 
              oninput="ShiftModule.calculateDiscrepancy(${expectedCashInDrawer}, this.value)"
              class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-base font-black text-stone-900 focus:border-amber-800 focus:outline-none"
            />
          </div>

          <!-- Discrepancy indicator -->
          <div id="shift-discrepancy-box" class="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>Status Selisih Kas:</span>
            <span id="shift-discrepancy-val" class="font-black text-sm">Rp 0 (Sesuai / Pass)</span>
          </div>
        </div>

        <div class="pt-4 flex items-center justify-between border-t border-stone-200">
          <button 
            type="button" 
            onclick="window.print()"
            class="px-3.5 py-2 border border-stone-300 hover:bg-stone-50 rounded-xl text-xs font-bold text-stone-700 flex items-center gap-1.5"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
            <span>Cetak Rekap Shift</span>
          </button>

          <div class="flex items-center gap-2">
            <button 
              type="button" 
              onclick="ShiftModule.closeShiftModal()"
              class="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-xl text-xs font-bold"
            >
              Kembali
            </button>
            <button 
              type="button" 
              onclick="ShiftModule.confirmCloseShift(${expectedCashInDrawer})"
              class="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              Konfirmasi Tutup Shift
            </button>
          </div>
        </div>
      </div>
    `;
  },

  calculateDiscrepancy(expected, actualStr) {
    const actual = parseInt(actualStr, 10) || 0;
    const diff = actual - expected;
    const box = document.getElementById('shift-discrepancy-box');
    const val = document.getElementById('shift-discrepancy-val');
    if (!box || !val) return;

    if (diff === 0) {
      box.className = 'p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between';
      val.textContent = 'Rp 0 (Sesuai / Pass)';
    } else if (diff > 0) {
      box.className = 'p-3 bg-sky-50 rounded-xl border border-sky-200 text-xs font-bold text-sky-800 flex items-center justify-between';
      val.textContent = `+${Utils.formatIDR(diff)} (Kelebihan Kas)`;
    } else {
      box.className = 'p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs font-bold text-rose-800 flex items-center justify-between';
      val.textContent = `${Utils.formatIDR(diff)} (Kekurangan Kas)`;
    }
  },

  confirmCloseShift(expected) {
    const actualEl = document.getElementById('shift-actual-cash');
    const actual = actualEl ? (parseInt(actualEl.value, 10) || 0) : expected;
    const diff = actual - expected;

    if (confirm(`Yakin ingin menutup shift kasir ini? Total uang fisik dilaporkan: ${Utils.formatIDR(actual)}`)) {
      const shift = DataService.getShift();
      shift.isOpen = false;
      shift.closedAt = new Date().toISOString();
      shift.actualCash = actual;
      shift.discrepancy = diff;
      DataService.saveShift(shift);

      SoundEffects.success();
      Utils.showToast('Shift kasir berhasil ditutup dan laporan telah direkap', 'success');
      this.closeShiftModal();
      this.updateHeaderBadge();
    }
  },

  updateHeaderBadge() {
    const shift = DataService.getShift();
    const badge = document.getElementById('header-shift-badge');
    if (!badge) return;

    if (shift && shift.isOpen) {
      badge.innerHTML = `
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Shift Aktif (${shift.openedBy})</span>
      `;
      badge.className = 'text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center gap-1.5 cursor-pointer hover:bg-emerald-200 transition-colors';
    } else {
      badge.innerHTML = `
        <span class="w-2 h-2 rounded-full bg-rose-500"></span>
        <span>Shift Ditutup</span>
      `;
      badge.className = 'text-xs font-bold px-3 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-200 flex items-center gap-1.5 cursor-pointer hover:bg-rose-200 transition-colors';
    }
  }
};
