const express = require("express");
const router = express.Router();
const path = require("path");
const {
    showSearch
} = require("../controllers/speechRecognitionController");


// Route để hiển thị form tìm kiếm
router.get("/voice", showSearch);

module.exports = router;