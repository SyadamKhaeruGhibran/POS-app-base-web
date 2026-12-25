/**
 * Reports & Analytics Module - Modul 3.4
 * Sales performance, payment breakdown, top-selling analytics, and export to CSV.
 */

const ReportsModule = {
  dateFilter: 'today',

  init() {
    this.refresh();
    this.bindEvents();
  },

  bindEvents() {
    const filterSelect = document.getElementById('report-date-filter');
    if (filterSelect) {
      filterSelect.addEventListener('change', (e) => {
        this.dateFilter = e.target.value;
        this.refresh();
      });
    }
  },

  refresh() {
    const transactions = this.getFilteredTransactions();

    const totalSales = transactions.reduce((sum, t) => sum + t.total, 0);
    const totalTrx = transactions.length;
    const aov = totalTrx > 0 ? Math.round(totalSales / totalTrx) : 0;

    const repSalesEl = document.getElementById('rep-total-sales');
    const repTrxEl = document.getElementById('rep-total-trx');
    const repAovEl = document.getElementById('rep-aov');

    if (repSalesEl) repSalesEl.textContent = Utils.formatIDR(totalSales);
    if (repTrxEl) repTrxEl.textContent = `${totalTrx} transaksi`;
    if (repAovEl) repAovEl.textContent = Utils.formatIDR(aov);

    this.renderPaymentMethodBreakdown(transactions);
    this.renderTransactionsTable(transactions);
  },

  getFilteredTransactions() {
    const all = DataService.getTransactions();
    const now = new Date();

    if (this.dateFilter === 'today') {
      const todayStr = now.toDateString();
      return all.filter(t => new Date(t.timestamp).toDateString() === todayStr);
    } else if (this.dateFilter === 'week') {
      const sevenDaysAgo = now.getTime() - 7 * 24 * 3600 * 1000;
      return all.filter(t => new Date(t.timestamp).getTime() >= sevenDaysAgo);
    } else if (this.dateFilter === 'month') {
      const thirtyDaysAgo = now.getTime() - 30 * 24 * 3600 * 1000;
      return all.filter(t => new Date(t.timestamp).getTime() >= thirtyDaysAgo);
    }
    return all;
  },

  renderPaymentMethodBreakdown(transactions) {
    const container = document.getElementById('rep-payment-breakdown');
    if (!container) return;

    const breakdown = {
      'Tunai': 0,
      'QRIS': 0,
      'Transfer Bank': 0,
      'E-Wallet': 0
    };

    transactions.forEach(t => {
      const m = t.paymentMethod || 'Tunai';
      breakdown[m] = (breakdown[m] || 0) + t.total;
    });

    const grandTotal = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;

    container.innerHTML = Object.entries(breakdown).map(([method, amount]) => {
      const pct = Math.round((amount / grandTotal) * 100);
      return `
        <div class="space-y-1">
          <div class="flex justify-between text-xs font-semibold">
            <span class="text-stone-700">${method}</span>
            <span class="font-bold text-stone-900">${Utils.formatIDR(amount)} (${pct}%)</span>
          </div>
          <div class="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
            <div class="h-full bg-amber-900 rounded-full" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  },

  renderTransactionsTable(transactions) {
    const tbody = document.getElementById('rep-trx-table-body');
    if (!tbody) return;

    if (transactions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="py-12 text-center text-stone-400 text-sm">
            Tidak ada transaksi pada periode yang dipilih
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = transactions.map(t => {
      const itemsDetail = (t.items || []).map(i => `${i.name} (${i.quantity}x)`).join(', ');

      return `
        <tr class="border-b border-stone-200/80 hover:bg-stone-50/70 text-xs transition-colors">
          <td class="py-3 px-4 font-mono font-bold text-stone-900">${t.id}</td>
          <td class="py-3 px-4 text-stone-600">${Utils.formatDateTime(t.timestamp)}</td>
          <td class="py-3 px-4">
            <div class="font-bold text-stone-900">${t.customerName}</div>
            <div class="text-[10px] text-stone-400">${t.orderType} • ${t.cashierName}</div>
          </td>
          <td class="py-3 px-4 max-w-xs truncate text-stone-700" title="${itemsDetail}">
            ${itemsDetail}
          </td>
          <td class="py-3 px-4">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
              t.paymentMethod === 'Tunai' ? 'bg-emerald-100 text-emerald-800' :
              t.paymentMethod === 'QRIS' ? 'bg-sky-100 text-sky-800' : 'bg-purple-100 text-purple-800'
            }">
              ${t.paymentMethod}
            </span>
          </td>
          <td class="py-3 px-4 text-right font-black text-stone-900">
            ${Utils.formatIDR(t.total)}
          </td>
        </tr>
      `;
    }).join('');
  },

  exportToCSV() {
    const transactions = this.getFilteredTransactions();
    if (transactions.length === 0) {
      Utils.showToast('Tidak ada transaksi untuk diekspor', 'error');
      return;
    }

    let csvContent = 'ID Transaksi,Waktu,Kasir,Pelanggan,Tipe Pesanan,Metode Bayar,Subtotal,Pajak,Total,Detail Pesanan\n';

    transactions.forEach(t => {
      const itemsClean = (t.items || []).map(i => `${i.name} (${i.quantity}x)`).join('; ');
      csvContent += `"${t.id}","${t.timestamp}","${t.cashierName}","${t.customerName}","${t.orderType}","${t.paymentMethod}",${t.subtotal},${t.tax},${t.total},"${itemsClean}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Laporan_Penjualan_Kopi_Lokal_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    SoundEffects.success();
    Utils.showToast('Laporan CSV berhasil diunduh!', 'success');
  }
};
