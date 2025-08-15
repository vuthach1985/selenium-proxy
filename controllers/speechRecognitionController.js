const path = require("path"); // Dùng để xử lý đường dẫn file

// Hiển thị form HTML upload ảnh
const showSearch = (req, res) => {
  // res.sendFile(path.join(__dirname, "../views/index.html"));
  res.sendFile(path.join(__dirname, "../public/voicesearch.html"));
};
module.exports = { showSearch };