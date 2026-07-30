const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

// 1. Ensure upload directory exists safely
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// 2. Configure high-speed, direct-to-disk storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Keeps original name but adds a timestamp to prevent overwriting files with the same name
        cb(null, Date.now() + '-' + file.originalname);
    }
});

// 3. Set a massive file size limit (e.g., 50GB) for uncompromising quality
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 * 1024 } 
});

// 4. The Decent, Modern UI
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>LocalDrop | Fast & Lossless</title>
        <style>
            * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Roboto, Helvetica, sans-serif; }
            body { background-color: #f4f7f6; display: flex; justify-content: center; align-items: center; height: 100vh; color: #333; }
            .container { background: white; padding: 40px; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.08); width: 100%; max-width: 450px; text-align: center; }
            h2 { margin-bottom: 10px; color: #111; }
            p.subtitle { color: #666; font-size: 14px; margin-bottom: 30px; }
            
            .drop-zone { border: 2px dashed #007bff; border-radius: 12px; padding: 40px 20px; background: #f8fbff; cursor: pointer; transition: 0.3s; margin-bottom: 20px; }
            .drop-zone:hover, .drop-zone.dragover { background: #e6f0ff; }
            .drop-zone input { display: none; }
            .drop-zone label { cursor: pointer; color: #007bff; font-weight: 600; font-size: 16px; }

            .btn { background: #007bff; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; width: 100%; transition: 0.2s; }
            .btn:hover { background: #0056b3; }
            .btn:disabled { background: #ccc; cursor: not-allowed; }

            .progress-wrapper { margin-top: 25px; display: none; text-align: left; }
            .progress-bar-bg { background: #e0e0e0; height: 8px; border-radius: 10px; overflow: hidden; margin-bottom: 10px; }
            .progress-bar-fill { background: #007bff; width: 0%; height: 100%; transition: width 0.1s linear; }
            
            .stats { display: flex; justify-content: space-between; font-size: 13px; color: #555; }
            .status-msg { margin-top: 15px; font-weight: 600; font-size: 14px; }
        </style>
    </head>
    <body>

    <div class="container">
        <h2>LocalDrop</h2>
        <p class="subtitle">Lossless, high-speed network transfer</p>

        <div class="drop-zone" id="dropZone" onclick="document.getElementById('fileInput').click()">
            <label>Tap to select files</label>
            <p style="font-size: 12px; color: #888; margin-top: 8px;">or drag and drop here</p>
            <input type="file" id="fileInput" multiple onchange="updateFileCount()">
        </div>
        <p id="fileCount" style="margin-bottom: 15px; font-size: 14px; color: #333; font-weight: 500;"></p>

        <button class="btn" id="uploadBtn" onclick="uploadFiles()">Start Transfer</button>

        <div class="progress-wrapper" id="progressWrapper">
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" id="progressBar"></div>
            </div>
            <div class="stats">
                <span id="percentage">0%</span>
                <span id="speed">0 MB/s</span>
            </div>
            <div class="status-msg" id="statusMsg">Preparing...</div>
        </div>
    </div>

    <script>
        let selectedFiles = [];

        function updateFileCount() {
            const input = document.getElementById('fileInput');
            selectedFiles = input.files;
            document.getElementById('fileCount').innerText = selectedFiles.length > 0 
                ? selectedFiles.length + " file(s) selected." 
                : "";
        }

        async function uploadFiles() {
            if (selectedFiles.length === 0) return alert("Please select files first!");

            const btn = document.getElementById('uploadBtn');
            const wrapper = document.getElementById('progressWrapper');
            const bar = document.getElementById('progressBar');
            const percentText = document.getElementById('percentage');
            const speedText = document.getElementById('speed');
            const statusMsg = document.getElementById('statusMsg');

            btn.disabled = true;
            wrapper.style.display = 'block';

            // Calculate the total size of all 140 videos combined
            let totalBytes = 0;
            for (let file of selectedFiles) totalBytes += file.size;
            
            let overallUploaded = 0;
            let startTime = Date.now();

            // The Queue System: Uploads files one-by-one automatically
            for (let i = 0; i < selectedFiles.length; i++) {
                let file = selectedFiles[i];
                statusMsg.innerText = \`Uploading video \${i + 1} of \${selectedFiles.length}...\`;
                statusMsg.style.color = "#007bff";
                
                await new Promise((resolve, reject) => {
                    const xhr = new XMLHttpRequest();
                    const formData = new FormData();
                    formData.append('files', file);

                    let previousLoaded = 0;

                    xhr.upload.onprogress = (event) => {
                        if (event.lengthComputable) {
                            // Track chunk sizes to update the OVERALL progress
                            let chunkLoaded = event.loaded - previousLoaded;
                            previousLoaded = event.loaded;
                            overallUploaded += chunkLoaded;

                            const percent = (overallUploaded / totalBytes) * 100;
                            bar.style.width = percent + '%';
                            percentText.innerText = Math.floor(percent) + '%';

                            const timeElapsed = (Date.now() - startTime) / 1000; 
                            if (timeElapsed > 0) {
                                const speed = (overallUploaded / timeElapsed) / (1024 * 1024);
                                speedText.innerText = speed.toFixed(2) + ' MB/s';
                            }
                        }
                    };

                    xhr.onload = () => {
                        if (xhr.status === 200) resolve();
                        else reject();
                    };
                    
                    xhr.onerror = () => reject();
                    xhr.open('POST', '/upload');
                    xhr.send(formData);
                });
            }

            statusMsg.innerText = "✅ All videos transferred successfully!";
            statusMsg.style.color = "#28a745";
            speedText.innerText = "Done";
            btn.disabled = false;
        }
    </script>
    </body>
    </html>
    `);
});

app.post('/upload', upload.array('files'), (req, res) => {
    res.sendStatus(200);
});

app.listen(port, '0.0.0.0', () => {
    console.log('\\n🚀 Premium Local Server Running!');
    console.log('-----------------------------------');
    console.log(`1. Ensure phone and laptop are on the SAME Wi-Fi.`);
    console.log(`2. Open your phone browser and enter this exact URL:`);
    console.log(`   http://YOUR_LAPTOP_IP:${port}`);
    console.log('-----------------------------------\\n');
});