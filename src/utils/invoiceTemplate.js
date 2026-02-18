const fs = require("fs");
const path = require("path");

const formatCurrency = (amount) => `BDT ${parseFloat(amount).toFixed(2)}`;

const generateInvoiceHtml = (order, store) => {
   const {
      orderNumber,
      items,
      subtotal,
      shipping,
      total,
      paidAmount,
      dueAmount,
      shippingAddress,
      paymentMethod,
      createdAt,
   } = order;

   const storeName = store?.name || "ZBazar BD";
   const storeEmail = store?.email || "info@zbazarbd.com";
   const storePhone = store?.phone || "+8801300000000";
   const storeAddress = store?.address || "Dhaka, Bangladesh";
   const storeSocials = store?.socials || {};

   // Prepare Logo Attachment
   let attachments = [];
   const logoPathPng = path.join(__dirname, "logo.png");
   const logoPathWebp = path.join(__dirname, "logo.webp");

   if (fs.existsSync(logoPathPng)) {
      attachments.push({
         filename: "logo.png",
         path: logoPathPng,
         cid: "logo",
      });
   } else if (fs.existsSync(logoPathWebp)) {
      attachments.push({
         filename: "logo.webp",
         path: logoPathWebp,
         cid: "logo",
      });
   }

   const date = new Date(createdAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
   });

   const itemsHtml = items
      .map(
         (item) => `
      <tr>
         <td style="padding: 15px 12px; border-bottom: 1px solid #f0f0f0;">
            <div style="font-weight: 600; color: #1a1a1a; font-size: 14px;">${item.product?.title || "-"
            }</div>
            <div style="font-size: 11px; color: #777; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
               ${item.size ? `Size: ${item.size}` : ""} ${item.color ? ` | Color: ${item.color}` : ""
            }
            </div>
         </td>
         <td style="padding: 15px 12px; border-bottom: 1px solid #f0f0f0; text-align: center; color: #444;">${item.quantity
            }</td>
         <td style="padding: 15px 12px; border-bottom: 1px solid #f0f0f0; text-align: right; color: #444;">${formatCurrency(
               item.price
            )}</td>
         <td style="padding: 15px 12px; border-bottom: 1px solid #f0f0f0; text-align: right; font-weight: 600; color: #1a1a1a;">${formatCurrency(
               item.price * item.quantity
            )}</td>
      </tr>
   `
      )
      .join("");

   const html = `
<!DOCTYPE html>
<html lang="en">
<head>
   <meta charset="utf-8">
   <meta name="viewport" content="width=device-width, initial-scale=1.0">
   <style>
      body { 
         font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; 
         line-height: 1.5; 
         color: #1a1a1a; 
         margin: 0; 
         padding: 0;
         background-color: #f4f7f9;
      }
      .container { 
         max-width: 700px; 
         margin: 40px auto; 
         background: #ffffff;
         box-shadow: 0 10px 25px rgba(0,0,0,0.05);
         border-radius: 12px;
         overflow: hidden;
      }
      .header { 
         padding: 30px 40px;
         border-bottom: 1px solid #f0f0f0;
         background-color: #ffffff;
      }
      .header-table {
         width: 100%;
         border-collapse: collapse;
      }
      .logo-section {
         text-align: left;
         background-color: #ffffff;
      }
      .logo-section img {
         
         max-width: 220px;
         width: auto;
         display: block;
         background-color: transparent !important;
         border: none !important;
      }
      .invoice-meta {
         text-align: right;
         vertical-align: middle;
      }
       .invoice-label {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          color: #94a3b8;
          margin-bottom: 2px;
          font-weight: 600;
       }
       .invoice-number {
          font-size: 18px;
          font-weight: 700;
          color: #1e293b;
       }
      .content { 
         padding: 40px;
      }
      .grid {
         width: 100%;
         margin-bottom: 40px;
         border-collapse: collapse;
      }
      .section-title {
         font-size: 11px;
         font-weight: 700;
         color: #94a3b8;
         text-transform: uppercase;
         letter-spacing: 1.2px;
         margin-bottom: 10px;
         display: block;
      }
      .address-box {
         font-size: 14px;
         color: #475569;
         line-height: 1.6;
      }
      .address-box strong {
         color: #1e293b;
         font-size: 16px;
      }
      .order-info p {
         margin: 2px 0;
         font-size: 13px;
         color: #64748b;
      }
      .order-info strong {
         color: #1e293b;
      }
      .items-table { 
         width: 100%; 
         border-collapse: collapse; 
         margin-bottom: 30px; 
      }
      .items-table th { 
         background-color: #f8fafc; 
         padding: 12px; 
         text-align: left; 
         font-size: 11px; 
         text-transform: uppercase; 
         color: #64748b; 
         font-weight: 700;
         border-bottom: 2px solid #e2e8f0;
         letter-spacing: 0.5px;
      }
      .summary-table { 
         width: 100%;
         border-collapse: collapse;
         margin-top: 20px;
      }
      .summary-table td {
         padding: 8px 0;
         font-size: 14px;
         color: #64748b;
      }
      .summary-label {
         text-align: right;
         padding-right: 20px !important;
         width: 80%;
      }
      .summary-value {
         text-align: right;
         font-weight: 600;
         color: #1e293b;
         width: 20%;
      }
      .summary-row-total td {
         border-top: 2px solid #f1f5f9;
         padding-top: 15px !important;
         font-weight: 700 !important;
         font-size: 18px !important;
         color: #1e293b !important;
      }
      .summary-row-paid td {
         color: #16a34a !important;
         font-weight: 600;
      }
      .summary-row-due td {
         color: #dc2626 !important;
         font-weight: 700;
         border-top: 1px dashed #e2e8f0;
         margin-top: 5px;
         padding-top: 10px !important;
      }
      .payment-status {
         display: inline-block;
         padding: 4px 12px;
         border-radius: 4px;
         font-size: 11px;
         font-weight: 700;
         text-transform: uppercase;
         letter-spacing: 0.5px;
      }
      .status-paid { background-color: #dcfce7; color: #166534; }
      .status-due { background-color: #fee2e2; color: #991b1b; }
      
      .footer { 
         background-color: #f8fafc; 
         padding: 40px; 
         text-align: center; 
         border-top: 1px solid #e2e8f0;
      }
      .footer-info {
         font-size: 12px;
         color: #94a3b8;
         margin-bottom: 15px;
      }
      .social-links {
         margin-bottom: 15px;
      }
      .social-links a {
         display: inline-block;
         margin: 0 8px;
         text-decoration: none;
         color: #64748b;
         font-size: 11px;
         font-weight: 600;
      }
      .help-box {
         font-size: 12px;
         color: #94a3b8;
         margin-top: 20px;
      }
      
      @media only screen and (max-width: 600px) {
         .container { width: 100% !important; border-radius: 0 !important; box-shadow: none !important; margin: 0 !important; max-width: 100% !important; }
         .header { padding: 20px !important; }
         .logo-section img { max-width: 200px !important; height: auto !important; margin: 0 auto; }
         .header-table td { display: block; width: 100%; text-align: center !important; }
         .invoice-meta { text-align: center !important; margin-top: 15px; }
         .content { padding: 20px !important; }
         .grid td { display: block; width: 100% !important; padding-bottom: 20px; text-align: left !important; }
         .items-table th, .items-table td { font-size: 11px !important; padding: 8px 4px !important; }
         .summary-label { width: 60% !important; }
         .summary-value { width: 40% !important; }
         .footer { padding: 30px 20px !important; }
      }
   </style>
</head>
<body>
   <div class="container">
      <div class="header">
         <table class="header-table">
            <tr>
               <td class="logo-section">
                  <img src="cid:logo" alt="${storeName}">
               </td>
               <td class="invoice-meta">
                  <div class="invoice-label">Invoice</div>
                  <div class="invoice-number">#${orderNumber}</div>
               </td>
            </tr>
         </table>
      </div>
      
      <div class="content">
         <table class="grid">
            <tr>
               <td width="55%" style="vertical-align: top;">
                  <span class="section-title">Shipping Information</span>
                  <div class="address-box">
                     <strong>${shippingAddress.firstName} ${shippingAddress.lastName}</strong><br>
                     ${shippingAddress.address1}<br>
                     ${shippingAddress.city}, ${shippingAddress.country}<br>
                     Phone: ${shippingAddress.phone}
                  </div>
               </td>
               <td width="45%" style="vertical-align: top; text-align: right;">
                  <span class="section-title">Order Summary</span>
                  <div class="order-info">
                     <p><strong>Date:</strong> ${date}</p>
                     <p><strong>Payment:</strong> ${paymentMethod}</p>
                     <p><strong>Payment Status:</strong> ${dueAmount > 0 ? "Due" : "Fully Paid"}</p>
                  </div>
               </td>
            </tr>
         </table>

         <table class="items-table">
            <thead>
               <tr>
                  <th>Product Details</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Price</th>
                  <th style="text-align: right;">Total</th>
               </tr>
            </thead>
            <tbody>
               ${itemsHtml}
            </tbody>
         </table>

         <table class="summary-table">
            <tr>
               <td class="summary-label">Subtotal</td>
               <td class="summary-value">${formatCurrency(subtotal)}</td>
            </tr>
            <tr>
               <td class="summary-label">Shipping Fee</td>
               <td class="summary-value">${formatCurrency(shipping)}</td>
            </tr>
            <tr class="summary-row-total">
               <td class="summary-label">Grand Total</td>
               <td class="summary-value">${formatCurrency(total)}</td>
            </tr>
            <tr class="summary-row-paid">
               <td class="summary-label">Amount Paid</td>
               <td class="summary-value">${formatCurrency(paidAmount)}</td>
            </tr>
            ${dueAmount > 0
         ? `
               <tr class="summary-row-due">
                  <td class="summary-label">Balance Due</td>
                  <td class="summary-value">${formatCurrency(dueAmount)}</td>
               </tr>
               `
         : `
               <tr>
                  <td colspan="2" style="text-align: right; padding-top: 10px;">
                     <span class="payment-status status-paid">Fully Paid</span>
                  </td>
               </tr>
               `
      }
         </table>

         <div style="margin-top: 50px; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 30px;">
            <div style="font-size: 16px; font-weight: 700; color: #1e293b; margin-bottom: 5px;">Thank you for shopping with us!</div>
            <p style="color: #64748b; font-size: 13px; margin: 0;">We appreciate your business. If you have any questions about this invoice, please contact our support team.</p>
         </div>
      </div>
   </div>
</body>
</html>
   `;

   return { html, attachments };
};

module.exports = generateInvoiceHtml;
