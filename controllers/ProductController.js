const db = require("../config/db");

const getAllProducts = async (req, res) => {
  try {
    const [rows] = await db.query(`
            SELECT p.*, c.name AS category_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.id DESC
        `);
    res.json(rows);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Products can't be fetched", details: error.message });
  }
};

const createProduct = async (req, res) => {
  const { category_id, name, description, price, stock } = req.body;

  const image_url = req.file ? `/uploads/${req.file.filename}` : "";

  if (!name || !price || !stock) {
    return res
      .status(400)
      .json({ error: "Name, Price and Stock of Product is required!" });
  }

  try {
    const [result] = await db.query(
      "INSERT INTO products (category_id, name, description, price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)",
      [category_id || null, name, description, price, stock, image_url],
    );
    res.status(201).json({
      message: "Product successfully added!",
      productId: result.insertId,
      image_url,
    });
  } catch (error) {
    res.status(500).json({
      error: "There was an error adding the product",
      details: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query("DELETE FROM products WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.status(200).json({ message: "Product deleted successfully!" });
  } catch (error) {
    res.status(500).json({
      error: "There was an error deleting the product",
      details: error.message,
    });
  }
};

module.exports = {
  getAllProducts,
  createProduct,
  deleteProduct,
};
