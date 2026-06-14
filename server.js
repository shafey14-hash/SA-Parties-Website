const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
require("dotenv").config();


const db = require("./config/db"); 

const orderController = require("./controllers/OrderController");

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static Folder
app.use(express.static("public"));

// Routes Imports
const productRoutes = require("./routes/ProductRoutes");
const orderRoutes = require("./routes/OrderRoutes");
const adminRoutes = require("./routes/AdminRoutes");

app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);


app.delete('/api/orders/:id', async (req, res) => {
    const { id } = req.params;
    try {
   
        await db.query("DELETE FROM order_items WHERE order_id = ?", [id]);
        
        await db.query("DELETE FROM orders WHERE id = ?", [id]);
        res.status(200).send({ message: "Order and items deleted" });
    } catch (err) {
        console.error("Delete Error:", err);
        res.status(500).send("Database error");
    }
});

// Base Route
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

// Server Listen
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});