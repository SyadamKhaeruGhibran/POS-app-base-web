/**
 * Receipt & Thermal Printing Module
 */

const ReceiptModule = {
  generateReceiptHTML(trx, deductions = []) {
    return `
      <div class="p-6 max-h-[85vh] overflow-y-auto">
        <!-- Success Alert Header -->
        <div class="text-center pb-4 mb-4 border-b border-stone-200">
          <div class="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm">
            <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h3 class="text-lg font-black text-stone-900">Transaksi Berhasil!</h3>
          <p class="text-xs text-stone-500">Struk siap dicetak & stok bahan baku telah otomatis terpotong</p>
        </div>

        <!-- BOM Auto Deduction Badge Alert -->
        ${deductions.length > 0 ? `
          <div class="mb-4 p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1.5">
            <div class="flex items-center gap-1.5 font-bold text-amber-950">
              <svg class="w-4 h-4 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <span>Otomatisasi Stok Bahan Baku (BOM Deduksi):</span>
            </div>
            <div class="grid grid-cols-2 gap-x-2 gap-y-1 text-stone-600 pl-5">
              ${deductions.map(d => `
                <div>• <span class="font-medium text-stone-900">${d.materialName}</span>: <span class="text-rose-700 font-bold">-${d.amount} ${d.unit}</span> (Sisa: ${d.remaining} ${d.unit})</div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Thermal Receipt Paper Preview -->
        <div id="printable-thermal-receipt" class="receipt-paper mx-auto bg-white border border-stone-300 p-5 rounded-lg shadow-inner max-w-xs font-mono text-[11px] text-stone-800 leading-tight">
          <div class="text-center pb-3 border-b border-dashed border-stone-400">
            <h2 class="text-base font-black tracking-wider text-stone-950">KEDAI RUMBUR</h2>
            <p class="text-[10px] text-stone-600">Artisanal Coffee & Roastery</p>
            <p class="text-[9px] text-stone-500">Jl. Senopati No. 42, Jakarta Selatan</p>
            <p class="text-[9px] text-stone-500">Telp: 0812-8899-2345</p>
          </div>

          <div class="py-2 border-b border-dashed border-stone-400 text-[10px] space-y-0.5">
            <div class="flex justify-between">
              <span>No. Nota:</span>
              <span class="font-bold">${trx.id} (${trx.orderNumber})</span>
            </div>
            <div class="flex justify-between">
              <span>Waktu:</span>
              <span>${Utils.formatDateTime(trx.timestamp)}</span>
            </div>
            <div class="flex justify-between">
              <span>Kasir:</span>
              <span>${trx.cashierName}</span>
            </div>
            <div class="flex justify-between">
              <span>Pelanggan:</span>
              <span>${trx.customerName} (${trx.orderType})</span>
            </div>
          </div>

          <!-- Items list -->
          <div class="py-2.5 border-b border-dashed border-stone-400 space-y-2">
            ${trx.items.map(item => `
              <div>
                <div class="flex justify-between font-bold">
                  <span class="truncate max-w-[170px]">${item.name}</span>
                  <span>${Utils.formatIDR(item.subtotal)}</span>
                </div>
                <div class="text-[9px] text-stone-500 flex justify-between">
                  <span>${item.quantity} x ${Utils.formatIDR(item.unitPrice)}</span>
                  ${item.modifiers?.size ? `<span>${item.modifiers.size}</span>` : ''}
                </div>
                ${item.modifiers?.notes ? `
                  <div class="text-[8px] italic text-stone-500">Note: ${item.modifiers.notes}</div>
                ` : ''}
              </div>
            `).join('')}
          </div>

          <!-- Totals -->
          <div class="py-2 border-b border-dashed border-stone-400 space-y-1">
            <div class="flex justify-between">
              <span>Subtotal:</span>
              <span>${Utils.formatIDR(trx.subtotal)}</span>
            </div>
            <div class="flex justify-between">
              <span>PB1 / Pajak (10%):</span>
              <span>${Utils.formatIDR(trx.tax)}</span>
            </div>
            <div class="flex justify-between text-sm font-black pt-1 border-t border-stone-300">
              <span>TOTAL:</span>
              <span>${Utils.formatIDR(trx.total)}</span>
            </div>
          </div>

          <!-- Payment Breakdown -->
          <div class="py-2 border-b border-dashed border-stone-400 space-y-0.5 text-[10px]">
            <div class="flex justify-between">
              <span>Metode:</span>
              <span class="font-bold">${trx.paymentMethod}</span>
            </div>
            <div class="flex justify-between">
              <span>Bayar:</span>
              <span>${Utils.formatIDR(trx.cashReceived)}</span>
            </div>
            <div class="flex justify-between">
              <span>Kembalian:</span>
              <span>${Utils.formatIDR(trx.change)}</span>
            </div>
          </div>

          <div class="text-center pt-3 text-[9px] text-stone-500 space-y-0.5">
            <p class="font-bold text-stone-700">Terima Kasih atas Kunjungan Anda!</p>
            <p>Follow Instagram: @kopilokal.id</p>
            <p>WiFi: KopiLokal_Free (Pass: nikmatkopi)</p>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="pt-5 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <button 
              type="button" 
              onclick="ReceiptModule.printThermal()"
              class="px-4 py-2.5 bg-stone-900 hover:bg-black text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
              <span>Cetak Struk Thermal</span>
            </button>
            <button 
              type="button" 
              onclick="ReceiptModule.sendWhatsAppReceipt('${trx.id}')"
              class="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
            >
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
              <span>Kirim WA</span>
            </button>
          </div>

          <button 
            type="button" 
            onclick="CheckoutModule.closeReceiptModal()"
            class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold rounded-xl text-xs transition-colors"
          >
            Selesai / Transaksi Baru →
          </button>
        </div>
      </div>
    `;
  },

  printThermal() {
    SoundEffects.click();
    window.print();
  },

  sendWhatsAppReceipt(trxId) {
    const trx = DataService.getTransactions().find(t => t.id === trxId);
    if (!trx) return;

    const phone = prompt('Masukkan Nomor WhatsApp Pelanggan (contoh: 08123456789):', '081234567890');
    if (phone) {
      const itemsText = trx.items.map(i => `- ${i.name} (${i.quantity}x) = ${Utils.formatIDR(i.subtotal)}`).join('%0A');
      const text = `*STRUK DIGITAL KEDAI RUMBUR*%0ANo: ${trx.id} (${trx.orderNumber})%0AWaktu: ${Utils.formatDateTime(trx.timestamp)}%0APelanggan: ${trx.customerName}%0A----------------------------%0A${itemsText}%0A----------------------------%0A*Total: ${Utils.formatIDR(trx.total)}*%0APembayaran: ${trx.paymentMethod}%0A%0ATerima kasih atas kunjungan Anda di Kedai Rumbur!`;
      
      Utils.showToast(`Struk digital berhasil disiapkan untuk WA ${phone}!`, 'success');
      window.open(`https://api.whatsapp.com/send?phone=${phone.replace(/[^0-9]/g, '')}&text=${text}`, '_blank');
    }
  }
};
