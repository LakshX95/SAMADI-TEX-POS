// Reports Module
const Reports = {
  init() {
    document
      .getElementById("generateReportBtn")
      .addEventListener("click", () => this.generate());

    document
      .getElementById("printReportBtn")
      .addEventListener("click", () => this.print());
  },

  generate() {
    const reportContent = document.getElementById("reportContent");
    const printArea = document.getElementById("printArea");

    // ✅ Clear previous report & print content
    reportContent.innerHTML = "";
    printArea.innerHTML = "";

    const date = document.getElementById("reportDate").value;
    if (!date) {
      App.toast("Please select a date", "warning");
      return;
    }

    const sales = App.sales.filter((s) => s.date.slice(0, 10) === date);

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalItems = sales.reduce(
      (sum, s) => sum + s.items.reduce((iSum, i) => iSum + i.qty, 0),
      0
    );
    const totalDiscount = sales.reduce((sum, s) => sum + s.discount, 0);
    const totalTax = sales.reduce((sum, s) => sum + s.tax, 0);

    const paymentBreakdown = { cash: 0, card: 0, online: 0 };
    sales.forEach((s) => {
      paymentBreakdown[s.paymentMethod] =
        (paymentBreakdown[s.paymentMethod] || 0) + s.total;
    });

    const formattedDate = new Date(date).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const salesHtml =
      sales
        .map(
          (s) => `
            <tr>
                <td>${s.id}</td>
                <td>${new Date(s.date).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}</td>
                <td>${s.items.length}</td>
                <td>${s.paymentMethod}</td>
                <td class="text-right">${App.formatCurrency(s.total)}</td>
            </tr>
        `
        )
        .join("") ||
      `
            <tr>
                <td colspan="5" style="text-align:center">No sales on this date</td>
            </tr>
        `;

    reportContent.innerHTML = `
            <div class="receipt">
                <div class="receipt-header">
                    <h2>${App.storeName}</h2>
                    <p>Daily Sales Report</p>
                    <p style="margin-top:10px">${formattedDate}</p>
                </div>

                <div class="receipt-totals">
                    <div class="row"><span>Total Transactions</span><span>${
                      sales.length
                    }</span></div>
                    <div class="row"><span>Items Sold</span><span>${totalItems}</span></div>
                    <div class="row"><span>Total Discount</span><span>- ${App.formatCurrency(
                      totalDiscount
                    )}</span></div>
                    <div class="row"><span>Total Tax</span><span>${App.formatCurrency(
                      totalTax
                    )}</span></div>
                    <div class="row total"><span>TOTAL SALES</span><span>${App.formatCurrency(
                      totalSales
                    )}</span></div>
                </div>

                <div class="receipt-items">
                    <table>
                        <thead>
                            <tr>
                                <th>Invoice</th>
                                <th>Time</th>
                                <th>Items</th>
                                <th>Payment</th>
                                <th class="text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody>${salesHtml}</tbody>
                    </table>
                </div>

                <div class="receipt-footer">
                    <p>Generated on ${new Date().toLocaleString()}</p>
                </div>
            </div>
        `;

    document.getElementById("reportPreview").style.display = "block";
    App.toast("Report generated successfully");
  },

  print() {
    const printArea = document.getElementById("printArea");
    const reportContent = document.getElementById("reportContent");

    if (!reportContent.innerHTML.trim()) {
      App.toast("No report to print", "warning");
      return;
    }

    // ✅ Clear & inject only once
    printArea.innerHTML = reportContent.innerHTML;

    window.print();

    // ✅ Cleanup after print
    window.onafterprint = () => {
      printArea.innerHTML = "";
    };
  },
};
