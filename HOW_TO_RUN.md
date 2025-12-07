# 🚀 How to Run the Loan Platform on Localhost

## Option 1: Using Live Server (Recommended - Easiest)

If you're using **VS Code** or **Cursor**:

1. **Install Live Server extension:**
   - Open Extensions (Cmd+Shift+X on Mac, Ctrl+Shift+X on Windows)
   - Search for "Live Server" by Ritwick Dey
   - Click Install

2. **Run the project:**
   - Right-click on `index.html`
   - Select "Open with Live Server"
   - Your browser will open automatically at `http://127.0.0.1:5500` (or similar port)

3. **That's it!** The server will auto-reload when you make changes.

---

## Option 2: Using Python (Built-in)

If you have Python installed:

```bash
# Python 3
python3 -m http.server 8000

# Or Python 2
python -m SimpleHTTPServer 8000
```

Then open: `http://localhost:8000`

---

## Option 3: Using Node.js (http-server)

If you have Node.js installed:

```bash
# Install http-server globally (one time)
npm install -g http-server

# Run the server
http-server -p 8000

# Or with CORS enabled (if you have issues)
http-server -p 8000 --cors
```

Then open: `http://localhost:8000`

---

## Option 4: Using PHP (Built-in)

If you have PHP installed:

```bash
php -S localhost:8000
```

Then open: `http://localhost:8000`

---

## Option 5: Using npx (No Installation)

If you have Node.js but don't want to install anything:

```bash
npx http-server -p 8000
```

---

## 🧪 Testing the Application

Once the server is running:

1. **Open the login page** (usually `http://localhost:8000` or `http://127.0.0.1:5500`)

2. **Test with existing accounts:**
   - Customer: `user@mail.com` / `123456`
   - Admin: `admin@mail.com` / `admin`

3. **Or register a new account** and test the full flow:
   - Register → Login → Apply for Loan → View Dashboard

4. **Run integration tests:**
   - Open browser console (F12)
   - Type: `window.runIntegrationTests()`
   - Press Enter

---

## ⚠️ Important Notes

- **Don't open `index.html` directly** (double-click) - it won't work due to CORS restrictions with `fetch()`
- **Always use a local server** - any of the options above will work
- **Port numbers may vary** - check the terminal output for the actual port

---

## 🐛 Troubleshooting

**Issue: "Failed to fetch" or CORS error**
- Solution: Make sure you're using a local server (not opening file directly)

**Issue: "Cannot find module" or server won't start**
- Solution: Make sure you're in the project root directory (`loan-demo`)

**Issue: Port already in use**
- Solution: Use a different port (e.g., `-p 8001` instead of `-p 8000`)

---

## 📝 Quick Start (Recommended)

**For Cursor/VS Code users:**
1. Install Live Server extension
2. Right-click `index.html` → "Open with Live Server"
3. Done! ✅

