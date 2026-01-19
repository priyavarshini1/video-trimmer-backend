const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const ffmpeg = require('fluent-ffmpeg');

if (process.env.FFMPEG_PATH) {
  ffmpeg.setFfmpegPath(process.env.FFMPEG_PATH);
}


const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, 'uploads');
const clipDir = path.join(__dirname, 'clips');


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });


app.get('/', (req, res) => {
  res.send('✅ Backend running');
});


app.post('/upload', upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    
    if (!fs.existsSync(clipDir)) {
      fs.mkdirSync(clipDir, { recursive: true });
    }

    const { start, end } = req.body;
    const originalPath = req.file.path;

    console.log('VIDEO SAVED AT:', originalPath);

    const clippedName = 'clip-' + path.basename(originalPath);
    const clippedPath = path.join(clipDir, clippedName);

    ffmpeg(originalPath)
      .setStartTime(Number(start))
      .setDuration(Number(end) - Number(start))
      .output(clippedPath)
      .on('end', () => {
        res.json({
          message: 'Clip saved successfully',
          clip: `/clips/${clippedName}`
        });
      })
      .on('error', err => {
        console.error('FFMPEG ERROR:', err);
        res.status(500).json({ error: err.message });
      })
      .run();

  } catch (err) {
    console.error('SERVER ERROR:', err);
    res.status(500).json({ error: err.message });
  }
});

app.use('/clips', express.static(clipDir));

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
