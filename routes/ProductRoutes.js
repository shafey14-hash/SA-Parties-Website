const express = require("express");
const router = express.Router();
const {
  getAllProducts,
  createProduct,
  deleteProduct,
} = require("../controllers/ProductController");
const upload = require("../config/upload");

router.get("/", getAllProducts);

router.post("/", upload.single("image"), createProduct);

router.delete("/:id", deleteProduct);

module.exports = router;
