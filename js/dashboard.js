/**
 * Owner Dashboard Module - Screen 2
 * Visual analytics, real-time sales metrics, low stock shortcuts,
 * and top-selling product bar chart.
 */

const DashboardModule = {
  init() {
    this.refresh();
  },

  refresh() {
    this.renderMetrics();
    this.renderTopSellingChart();
    this.renderRecentTransactions();
  },

  calculateStats() {
    const transactions = DataService.getTransactions();
    const materials = DataService.getMaterials();

    // Transactions today
    const today = new Date().toDateString();
    const todayTrx = transactions.filter(t => new Date(t.timestamp).toDateString() === today);

    const revenueToday = todayTrx.reduce((sum, t) => sum + t.total, 0);
    const countToday = todayTrx.length;
    const aov = countToday > 0 ? Math.round(revenueToday / countToday) : 0;
    const lowStockCount = materials.filter(m => m.stock <= m.minStock).length;

    return {
      revenueToday,
      countToday,
      aov,
      lowStockCount,
      todayTrx
    };
  },

  renderMetrics() {
    const stats = this.calculateStats();

    const revEl = document.getElementById('dash-revenue');
    const trxCountEl = document.getElementById('dash-trx-count');
    const aovEl = document.getElementById('dash-aov');
    const lowStockCountEl = document.getElementById('dash-lowstock-count');
    const lowStockCard = document.getElementById('dash-lowstock-card');

    if (revEl) revEl.textContent = Utils.formatIDR(stats.revenueToday);
    if (trxCountEl) trxCountEl.textContent = `${stats.countToday} pesanan`;
    if (aovEl) aovEl.textContent = Utils.formatIDR(stats.aov);
    if (lowStockCountEl) lowStockCountEl.textContent = `${stats.lowStockCount} bahan baku`;

    // Click on low stock card -> navigate to inventory with filter
    if (lowStockCard) {
      lowStockCard.onclick = () => {
        App.navigateTo('inventory');
        if (window.InventoryModule) {
          InventoryModule.toggleLowStockFilter(true);
        }
      };
    }
  },

  renderTopSellingChart() {
    const container = document.getElementById('dash-top-products-chart');
    if (!container) return;

    const transactions = DataService.getTransactions();
    const productCounts = {};

    transactions.forEach(trx => {
      (trx.items || []).forEach(item => {
        productCounts[item.name] = (productCounts[item.name] || 0) + item.quantity;
      });
    });

    // Default top fallback if fresh
    const defaults = {
      'Kopi Susu Gula Aren': 48,
      'Caffè Latte': 35,
      'Americano': 24,
      'Caramel Macchiato': 18,
      'Matcha Uji Latte': 14
    };

    const combined = { ...defaults, ...productCounts };
    const sorted = Object.entries(combined)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const maxCount = Math.max(...sorted.map(s => s[1]), 1);

    container.innerHTML = sorted.map(([name, count], index) => {
      const percentage = Math.round((count / maxCount) * 100);
      const colors = [
        'bg-amber-900',
        'bg-amber-800',
        'bg-amber-700',
        'bg-amber-600',
        'bg-stone-500'
      ];
      const barColor = colors[index] || 'bg-amber-900';

      return `
        <div class="space-y-1">
          <div class="flex items-center justify-between text-xs font-semibold text-stone-800">
            <span class="flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-warm-200 text-stone-700 flex items-center justify-center text-[10px] font-black">${index + 1}</span>
              <span class="truncate max-w-[180px]">${name}</span>
            </span>
            <span class="font-bold text-amber-950">${count} terjual</span>
          </div>
          <div class="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
            <div 
              class="h-full rounded-full ${barColor} transition-all duration-500" 
              style="width: ${percentage}%"
            ></div>
          </div>
        </div>
      `;
    }).join('');
  },

  renderRecentTransactions() {
    const tbody = document.getElementById('dash-recent-trx-body');
    if (!tbody) return;

    const transactions = DataService.getTransactions().slice(0, 5);

    if (transactions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="py-6 text-center text-stone-400 text-xs">Belum ada transaksi hari ini</td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = transactions.map(t => {
      const itemCount = (t.items || []).reduce((sum, i) => sum + i.quantity, 0);
      const itemsSummary = (t.items || []).map(i => `${i.name} (${i.quantity}x)`).join(', ');

      return `
        <tr class="border-b border-stone-100 hover:bg-stone-50/60 transition-colors text-xs">
          <td class="py-3 px-3 font-bold text-stone-900">${t.id}</td>
          <td class="py-3 px-3">
            <div class="font-medium text-stone-800">${t.customerName}</div>
            <div class="text-[10px] text-stone-400">${t.orderType}</div>
          </td>
          <td class="py-3 px-3 max-w-[150px] truncate text-stone-600" title="${itemsSummary}">
            ${itemsSummary}
          </td>
          <td class="py-3 px-3">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
              t.paymentMethod === 'Tunai' ? 'bg-emerald-100 text-emerald-800' :
              t.paymentMethod === 'QRIS' ? 'bg-sky-100 text-sky-800' : 'bg-purple-100 text-purple-800'
            }">
              ${t.paymentMethod}
            </span>
          </td>
          <td class="py-3 px-3 font-extrabold text-stone-900 text-right">
            ${Utils.formatIDR(t.total)}
          </td>
        </tr>
      `;
    }).join('');
  }
};
