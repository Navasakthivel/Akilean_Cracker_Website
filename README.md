# Akilen Cracker - E-Commerce Frontend

This is the frontend application for Akilen Cracker Wholesale & Retails.

## Features
- **Vanilla JavaScript, HTML5, CSS3** (No external frameworks)
- **80% Dynamic Discount Calculation**
- **Responsive Design** (Mobile, Tablet, Desktop)
- **Local Storage Cart**
- **PDF Invoice Generation** (using jsPDF & html2canvas)
- **WhatsApp Click-to-Chat Integration**

## Setup
Since this is a vanilla static site, you can just open `index.html` in your browser. 
However, for the PDF generation (CORS with external libraries) and optimal local storage behavior, it is highly recommended to serve the folder using a local web server (e.g., VS Code Live Server, or Python's `python -m http.server`).

## Assets Note
Please place your actual product images in the `assets/products/` directory and update `js/products.js` with the correct image paths and full product data (S.No 1 - 126).
