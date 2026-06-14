const db = require("../config/db");

// ============================================================
// 1. Admin Login Function (Yahi missing tha jis se error aa raha tha)
// ============================================================
const adminLogin = async (req, res) => {
  const { username, password } = req.body;

  try {
    // Apne hisab se check krein, agar database se check karna hai toh query chalayein.
    // Abhi ke liye standard validation check:
    if (username === "admin" && password === "admin123") {
      // Aap apna password yahan rakh sakte hain
      return res.status(200).json({
        message: "Login successful",
        token: "mock-admin-jwt-token", // Frontend localstorage mein save karne ke liye
      });
    } else {
      return res.status(401).json({ error: "Invalid username or password." });
    }
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Server login endpoint crashed.",
        details: error.message,
      });
  }
};

// ============================================================
// 2. Order Placing (Customer Side)
// ============================================================
const placeOrder = async (req, res) => {
  const { name, email, phone, address, items, total_amount } = req.body;

  if (!name || !phone || !address || !items || items.length === 0) {
    return res.status(400).json({
      error:
        "Sir/Madam, Enter all important details (Name, Phone, Address, Items)!",
    });
  }

  try {
    const [customerResult] = await db.query(
      "INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)",
      [name, email, phone, address],
    );
    const customerId = customerResult.insertId;

    const [orderResult] = await db.query(
      "INSERT INTO orders (customer_id, total_amount, status) VALUES (?, ?, ?)",
      [customerId, total_amount, "Pending"],
    );
    const orderId = orderResult.insertId;

    for (let item of items) {
      await db.query(
        "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
        [orderId, item.product_id, item.quantity, item.price],
      );

      await db.query("UPDATE products SET stock = stock - ? WHERE id = ?", [
        item.quantity,
        item.product_id,
      ]);
    }

    res.status(201).json({
      message: "Order has been confirmed by SA Parties",
      orderId: orderId,
    });
  } catch (error) {
    res.status(500).json({
      error: "There's an issue in placing order.",
      details: error.message,
    });
  }
};

// ============================================================
// 3. Fetch All Orders (Admin Dashboard Side)
// ============================================================
const getAllOrders = async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.id, o.total_amount, o.status, c.name AS customer_name, c.phone, c.address 
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      ORDER BY o.id DESC
    `);

    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({
      error: "There's an issue in fetching orders.",
      details: error.message,
    });
  }
};

// ============================================================
// 4. Update Order Status (Pending -> Shipped -> Delivered)
// ============================================================
const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    await db.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
    res
      .status(200)
      .json({ message: `Order status successfully updated to ${status}` });
  } catch (error) {
    res.status(500).json({
      error: "There's an issue in updating order status.",
      details: error.message,
    });
  }
};

module.exports = {
  adminLogin,
  placeOrder,
  getAllOrders,
  updateOrderStatus,
};
