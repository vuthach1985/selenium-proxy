const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const {
    showForm,
    uploadImage,
    editImageWithPrompt
} = require("../controllers/imageController");

// Cấu hình Multer để lưu file upload vào thư mục 'upload/'
const storage = multer.diskStorage({
    destination: "upload/", // Thư mục lưu file
    filename: (_, file, cb) => {
      // Tạo tên file mới theo timestamp + phần mở rộng gốc (.jpg, .png...)
      cb(null, Date.now() + path.extname(file.originalname));
    }
  });
  
  // Tạo middleware 'upload' để xử lý upload file với cấu hình ở trên
  const upload = multer({ storage });


// Hiển thị form upload ảnh
router.get("/images", showForm);

// Xử lý khi người dùng upload ảnh
router.post("/upload", upload.single("image"), uploadImage);// 'upload.single("image")' xử lý 1 file với tên field là 'image'....<input type="file" name="image">

// Xử lý khi người dùng nhập prompt để chỉnh sửa ảnh
router.post("/edit", editImageWithPrompt);

module.exports = router;