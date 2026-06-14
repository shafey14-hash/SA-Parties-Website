const db = require("../config/db");

const placeOrder = async (req, res) => {
  const { name, email, phone, address, items, total_amount } = req.body;

  if (!name || !phone || !address || !items || items.length === 0) {
    return res.status(400).json({ error: "Complete the details." });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [customerResult] = await connection.query(
      "INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)",
      [name, email, phone, address],
    );
    const customerId = customerResult.insertId;

    const [orderResult] = await connection.query(
      "INSERT INTO orders (customer_id, total_amount, status) VALUES (?, ?, ?)",
      [customerId, total_amount, "Pending"],
    );
    const orderId = orderResult.insertId;

    for (let item of items) {
      await connection.query(
        "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
        [orderId, item.product_id, item.quantity, item.price],
      );
      await connection.query(
        "UPDATE products SET stock = stock - ? WHERE id = ?",
        [item.quantity, item.product_id],
      );
    }

    await connection.commit();
    res.status(201).json({ message: "Order confirmed!", orderId });
  } catch (error) {
    await connection.rollback();
    res
      .status(500)
      .json({ error: "Order process failed!.", details: error.message });
  } finally {
    connection.release();
  }
};
const getAllOrders = async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.id, o.total_amount, o.status, c.name AS customer_name, c.phone, c.address,
             GROUP_CONCAT(p.name, ' (x', oi.quantity, ')') as items_list
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      GROUP BY o.id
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

module.exports = { placeOrder, getAllOrders, updateOrderStatus };
