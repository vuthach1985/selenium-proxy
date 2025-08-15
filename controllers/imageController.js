const fs = require("fs"); // Dùng để đọc/ghi file
const path = require("path"); // Dùng để xử lý đường dẫn file
const mime = require("mime-types"); // Dùng để lấy mime-type (vd: image/jpeg)

// Import model và cấu hình sinh ảnh từ Gemini API
const { model, generationConfig } = require("../models/geminiModel");

// Hiển thị form HTML upload ảnh
const showForm = (req, res) => {
  // res.sendFile(path.join(__dirname, "../views/index.html"));
  res.sendFile(path.join(__dirname, "../public/picture.html"));
};

// Xử lý upload ảnh
const uploadImage = (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded."); // Nếu không có file thì báo lỗi

    req.session.uploadedImage = req.file.filename; // Lưu tên file ảnh đã upload
    //console.log('zzz server:', req.session.uploadedImage); // In ra tên file ảnh đã upload

    // Trả về phản hồi JSON thay
    res.json({ uploadedImage: req.session.uploadedImage });
};

// Xử lý chỉnh sửa ảnh với prompt
const editImageWithPrompt = async (req, res) => {
  const { prompt, uploaded } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Missing prompt." });
  }

  try {
    const parts = [{ text: prompt }];
    let imagePath = "";
    if (uploaded) {
      imagePath = path.join(__dirname, "../upload", uploaded);
      const imageData = fs.readFileSync(imagePath, { encoding: "base64" });

      parts.push({
        inlineData: {
          mimeType: mime.lookup(imagePath),
          data: imageData
        }
      });
    }

    const chatSession = model.startChat({
      generationConfig,
      history: []
    });

    const result = await chatSession.sendMessage(parts);

    //console.log("Phản hồi từ Gemini API:", JSON.stringify(result.response.candidates, null, 2));
    const outputImages = [];

    for (let candidate of result.response.candidates) {
      for (let part of candidate.content.parts) {
        if (part.inlineData) {
          const ext = mime.extension(part.inlineData.mimeType || "image/png");
          const filename = `output_${Date.now()}.${ext}`;
          const filepath = path.join(__dirname, "../upload", filename);
          fs.writeFileSync(filepath, Buffer.from(part.inlineData.data, "base64"));
          outputImages.push(`/upload/${filename}`);
        }
      }
    }

    if (outputImages.length === 0) {
      return res.status(500).json({ error: "No image generated from Gemini." });
    }

    res.json({ images: outputImages });

  } catch (error) {
    console.error("Lỗi xử lý ảnh:", error);
    res.status(500).json({ error: "Failed to generate or edit image." });
  }
};

// Xuất các hàm ra ngoài để router sử dụng
module.exports = {
  showForm,
  uploadImage,
  editImageWithPrompt
};
