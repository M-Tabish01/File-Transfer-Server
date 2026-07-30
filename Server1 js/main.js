const express = require('express');
const multer  = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

// Configure storage (saves to an 'uploads' folder)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});

const upload = multer({ storage: storage });

// Simple UI for the phone browser
app.get('/', (req, res) => {
  res.send(`
    <h2>Fast File Transfer</h2>
    <input type="file" id="fileInput" multiple>
    <button onclick="uploadFiles()">Upload to Laptop</button>
    <p id="status"></p>
    <script>
      async function uploadFiles() {
        const input = document.getElementById('fileInput');
        const status = document.getElementById('status');
        const formData = new FormData();
        for (const file of input.files) { formData.append('files', file); }
        
        status.innerText = 'Uploading...';
        const res = await fetch('/upload', { method: 'POST', body: formData });
        status.innerText = res.ok ? 'Transfer Complete!' : 'Error occurred.';
      }
    </script>
  `);
});

app.post('/upload', upload.array('files'), (req, res) => {
  console.log(`Received ${req.files.length} files.`);
  res.sendStatus(200);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running!`);
  console.log(`On your phone, go to: http://YOUR_LAPTOP_IP:${port}`);
});