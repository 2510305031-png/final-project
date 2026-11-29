const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: (origin, callback) => {
    const allowed = (process.env.FRONTEND_URL || "http://localhost:5173")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    if (!origin || allowed.includes(origin) || process.env.NODE_ENV !== "production") {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed"));
  }
}));
app.use(express.json({ limit: "1mb" }));

const products = [
  { id: "01", name: "Noir Éternel", line: "SCENTORA SIGNATURE", category: "Woody", price: 8900, size: "100 ml", notes: "Black amber · Cedarwood · Vetiver", tag: "BESTSELLER", image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85" },
  { id: "02", name: "Santal Lumière", line: "THE PRIVATE EDITION", category: "Woody", price: 7600, size: "75 ml", notes: "Sandalwood · Fig · Musk", tag: "NEW ARRIVAL", image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85" },
  { id: "03", name: "Rose de Minuit", line: "SCENTORA SIGNATURE", category: "Floral", price: 9800, size: "100 ml", notes: "Velvet rose · Saffron · Patchouli", tag: "LIMITED", image: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85" },
  { id: "04", name: "Citrus No. 04", line: "THE ATELIER COLLECTION", category: "Fresh", price: 6200, size: "75 ml", notes: "Bergamot · Neroli · White tea", tag: "EVERYDAY ICON", image: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=900&q=85" },
  { id: "05", name: "Velvet Oud", line: "THE PRIVATE EDITION", category: "Oriental", price: 12500, size: "100 ml", notes: "Oud · Incense · Tonka bean", tag: "PRIVATE EDITION", image: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85" },
  { id: "06", name: "Peau Blanche", line: "THE ATELIER COLLECTION", category: "Fresh", price: 7100, size: "75 ml", notes: "White musk · Pear · Cashmere woods", tag: "QUIET LUXURY", image: "https://images.unsplash.com/photo-1590736969955-71cc94901144?auto=format&fit=crop&w=900&q=85" }
];

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true, index: true },
  customer: {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true }
  },
  items: [{
    productId: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    unitPrice: { type: Number, required: true }
  }],
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["received", "processing", "shipped", "cancelled"], default: "received" }
}, { timestamps: true });

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
const memoryOrders = [];

app.get("/", (req, res) => res.json({ name: "SCENTORA API", status: "operational" }));

app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.json({
    status: "ok",
    service: "scentora-api",
    database: connected ? "connected" : "memory-fallback"
  });
});

app.get("/api/products", (req, res) => {
  let list = [...products];
  const { category, search, sort } = req.query;

  if (category && category !== "All") list = list.filter((product) => product.category === category);
  if (search) {
    const query = String(search).toLowerCase();
    list = list.filter((product) =>
      [product.name, product.line, product.category, product.notes].join(" ").toLowerCase().includes(query)
    );
  }
  if (sort === "price-low") list.sort((a, b) => a.price - b.price);
  if (sort === "price-high") list.sort((a, b) => b.price - a.price);

  res.json({ products: list, total: list.length });
});

app.get("/api/products/:id", (req, res) => {
  const product = products.find((item) => item.id === req.params.id);
  if (!product) return res.status(404).json({ message: "Fragrance not found" });
  return res.json({ product });
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const { customer, items } = req.body || {};
    const email = String(customer?.email || "").trim();
    const name = String(customer?.name || "").trim();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: "Valid customer details and order items are required." });
    }

    const lines = items.map((item) => {
      const product = products.find((entry) => entry.id === String(item.productId));
      if (!product) return null;
      const quantity = Math.max(1, Math.min(10, Math.floor(Number(item.quantity) || 1)));
      return { productId: product.id, name: product.name, quantity, unitPrice: product.price };
    });

    if (lines.some((line) => !line)) {
      return res.status(400).json({ message: "A selected product is unavailable." });
    }

    const order = {
      orderId: "SC-" + Date.now().toString(36).toUpperCase(),
      customer: { name, email },
      items: lines,
      total: lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0),
      status: "received"
    };

    let savedOrder;
    if (mongoose.connection.readyState === 1) {
      savedOrder = await Order.create(order);
    } else {
      savedOrder = { ...order, createdAt: new Date().toISOString() };
      memoryOrders.push(savedOrder);
      console.warn("MongoDB is not connected: order stored in temporary memory only.");
    }

    return res.status(201).json({
      message: "Order request received.",
      order: {
        id: savedOrder.orderId,
        customer: savedOrder.customer,
        items: savedOrder.items,
        total: savedOrder.total,
        status: savedOrder.status,
        createdAt: savedOrder.createdAt
      }
    });
  } catch (error) {
    return next(error);
  }
});

app.use((error, req, res, next) => {
  console.error(error.message);
  if (error.message === "Origin not allowed") {
    return res.status(403).json({ message: "This website is not allowed to access the API." });
  }
  return res.status(500).json({ message: "Internal server error" });
});

async function startServer() {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    console.log("SCENTORA connected to MongoDB");
  } else {
    console.warn("MONGODB_URI is missing. Orders will use temporary memory until MongoDB is configured.");
  }

  app.listen(PORT, () => console.log("SCENTORA API listening on " + PORT));
}

startServer().catch((error) => {
  console.error("Unable to start SCENTORA API:", error.message);
  process.exit(1);
});
