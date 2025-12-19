# Google Sheets Automatic Backup - Setup Guide

Follow these steps to enable automatic cloud backup for your Samadhi Tex POS.

---

## Step 1: Create a Google Sheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Click **+ Blank** to create a new spreadsheet
3. Name it "Samadhi Tex POS Backup" (or any name you like)
4. Keep this tab open

---

## Step 2: Create the Apps Script

1. In your Google Sheet, click **Extensions** → **Apps Script**
2. Delete any code you see in the editor
3. Copy and paste the following code:

```javascript
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Products Sheet
    var productsSheet = ss.getSheetByName("Products") || ss.insertSheet("Products");
    if (productsSheet.getLastRow() === 0) {
      productsSheet.appendRow(["ID", "Name", "SKU", "Category", "Price", "Stock", "Sizes", "Colors", "Last Updated"]);
    }
    productsSheet.getRange(2, 1, productsSheet.getLastRow(), 9).clearContent();
    data.products.forEach(function(p) {
      productsSheet.appendRow([p.id, p.name, p.sku, p.category, p.price, p.stock, (p.sizes||[]).join(","), (p.colors||[]).join(","), new Date().toISOString()]);
    });
    
    // Sales Sheet
    var salesSheet = ss.getSheetByName("Sales") || ss.insertSheet("Sales");
    if (salesSheet.getLastRow() === 0) {
      salesSheet.appendRow(["Invoice ID", "Date", "Items Count", "Subtotal", "Discount", "Tax", "Total", "Payment Method", "Last Updated"]);
    }
    salesSheet.getRange(2, 1, salesSheet.getLastRow(), 9).clearContent();
    data.sales.forEach(function(s) {
      salesSheet.appendRow([s.id, s.date, s.items.length, s.subtotal, s.discount, s.tax, s.total, s.paymentMethod, new Date().toISOString()]);
    });
    
    return ContentService.createTextOutput(JSON.stringify({success: true, message: "Backup successful", timestamp: new Date().toISOString()})).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({success: false, error: error.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({status: "OK", message: "Samadhi Tex POS Backup Service is running"})).setMimeType(ContentService.MimeType.JSON);
}
```

4. Click **Save** (Ctrl+S)
5. Name the project "POS Backup" when prompted

---

## Step 3: Deploy the Script

1. Click **Deploy** → **New deployment**
2. Click the gear icon ⚙️ next to "Select type" and choose **Web app**
3. Fill in:
   - Description: "POS Backup"
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**
5. Click **Authorize access** and follow the prompts:
   - Choose your Google account
   - Click "Advanced" → "Go to POS Backup (unsafe)" → "Allow"
6. **COPY the Web App URL** (looks like: `https://script.google.com/macros/s/ABC123.../exec`)

---

## Step 4: Add URL to POS App

1. Open Samadhi Tex POS
2. Go to **Backup** tab
3. Paste the URL in the "Google Sheets Backup URL" field
4. Click **Save & Test**
5. If successful, you'll see "✓ Connected"

---

## Done! 🎉

Your data will now automatically backup to Google Sheets:
- Every time you open the app
- Every 24 hours while the app is open
- Whenever you click "Backup Now"

You can view your data anytime at [Google Sheets](https://sheets.google.com).
