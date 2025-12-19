// Sales History Module
const Sales = {
  init() {
    document
      .getElementById("salesSearch")
      .addEventListener("input", () => this.filter());

    document
      .getElementById("filterSalesBtn")
      .addEventListener("click", () => this.filter());

    this.setupDetailModal();
    this.refresh();
  },

  setupDetailModal() {
    document.getElementById("saleDetailModal").innerHTML = `
            <div class="modal-overlay"></div>
            <div class="modal-content modal-lg">
                <div class="modal-header">
                    <h2>Sale Details</h2>
                    <div class="modal-actions">
                        <button class="btn-primary" id="reprintBillBtn">🖨️ Reprint</button>
                        <button class="btn-icon modal-close">✕</button>
                    </div>
                </div>
                <div class="modal-body">
                    <div class="receipt" id="saleDetailContent"></div>
                </div>
            </div>
        `;

    document
      .getElementById("reprintBillBtn")
      .addEventListener("click", () => this.reprintBill());

    document
      .querySelectorAll(
        "#saleDetailModal .modal-close, #saleDetailModal .modal-overlay"
      )
      .forEach((el) =>
        el.addEventListener("click", () => App.closeModal("saleDetailModal"))
      );
  },

  refresh() {
    this.render(App.sales);
  },

  filter() {
    let filtered = [...App.sales];
    const search = document.getElementById("salesSearch").value.toLowerCase();
    const from = document.getElementById("salesDateFrom").value;
    const to = document.getElementById("salesDateTo").value;

    if (search)
      filtered = filtered.filter((s) => s.id.toLowerCase().includes(search));
    if (from) filtered = filtered.filter((s) => s.date.slice(0, 10) >= from);
    if (to) filtered = filtered.filter((s) => s.date.slice(0, 10) <= to);

    this.render(filtered);
  },

  render(sales) {
    const tableBody = document.getElementById("salesTableBody");

    tableBody.innerHTML =
      sales
        .reverse()
        .map(
          (s) => `
            <tr>
                <td>${s.id}</td>
                <td>${new Date(s.date).toLocaleString()}</td>
                <td>${s.items.length}</td>
                <td>${s.paymentMethod}</td>
                <td>${App.formatCurrency(s.total)}</td>
                <td>
                    <button class="btn-secondary btn-sm"
                        onclick="Sales.viewDetails('${s.id}')">
                        View
                    </button>
                </td>
            </tr>
        `
        )
        .join("") ||
      `
            <tr class="empty-row">
                <td colspan="6">No sales found</td>
            </tr>
        `;

    // ✅ Mobile Cards
    let mobile = document.getElementById("salesMobileCards");
    if (!mobile) {
      mobile = document.createElement("div");
      mobile.id = "salesMobileCards";
      mobile.className = "sales-mobile-cards";
      document.getElementById("sales").appendChild(mobile);
    }

    mobile.innerHTML = sales
      .map(
        (s) => `
            <div class="sale-mobile-card" role="button"
                 onclick="Sales.viewDetails('${s.id}')">
                <div class="sale-mobile-header">
                    <span>${s.id}</span>
                    <strong>${App.formatCurrency(s.total)}</strong>
                </div>
                <div class="sale-mobile-details">
                    <span>${new Date(s.date).toLocaleDateString()}</span>
                    <span>${s.items.length} items</span>
                </div>
            </div>
        `
      )
      .join("");
  },

  viewDetails(id) {
    const sale = App.sales.find((s) => s.id === id);
    if (!sale) return;

    document.getElementById("saleDetailContent").innerHTML = `
            <div class="receipt-header">
                <h2>${App.storeName}</h2>
                <p>Receipt Copy</p>
            </div>
            <p><strong>Invoice:</strong> ${sale.id}</p>
            <p><strong>Date:</strong> ${new Date(
              sale.date
            ).toLocaleString()}</p>
            <p><strong>Payment:</strong> ${sale.paymentMethod}</p>
            <hr>
            ${sale.items
              .map(
                (i) => `
                <p>${i.name} × ${i.qty} — ${App.formatCurrency(
                  i.qty * i.price
                )}</p>
            `
              )
              .join("")}
            <hr>
            <h3>Total: ${App.formatCurrency(sale.total)}</h3>
        `;

    App.openModal("saleDetailModal");
  },

  reprintBill() {
    const printArea = document.getElementById("printArea");
    const content = document.getElementById("saleDetailContent");

    printArea.innerHTML = content.innerHTML;
    window.print();

    window.onafterprint = () => {
      printArea.innerHTML = "";
    };
  },
};
