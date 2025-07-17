const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors({
  origin: ["http://localhost:5173", "https://food-project-75ea0.web.app"],
  credentials: true
}));  
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.1sak2hq.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).send({ message: 'Unauthorized access' });

  const token = authHeader.split(' ')[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).send({ message: 'Forbidden access' });
    req.decoded = decoded;
    next();
  });
}

async function run() {
  try {
    const recipeCollection = client.db("FoodDB").collection("Food");
    const requestCollection = client.db("FoodDB").collection("requests");

    // ✅ JWT token generation route
    app.post('/jwt', (req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.JWT_SECRET, {
        expiresIn: '2h'
      });
      res.send({ token });
    });

    // ✅ Get all food (public)
    app.get("/Food", async (req, res) => {
      const result = await recipeCollection.find().toArray();
      res.send(result);
    });

    // ✅ Top food
    app.get("/top-Food", async (req, res) => {
      const topFood = await recipeCollection.find({ status: "available" }).sort({ quantity: -1 }).limit(6).toArray();
      res.send(topFood);
    });

    // ✅ Get food by ID
    app.get("/Food/:id", async (req, res) => {
      const id = req.params.id;
      const result = await recipeCollection.findOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // ✅ Add new food (requires JWT)
    app.post("/Food", verifyToken, async (req, res) => {
      const newFood = req.body;
      newFood.status = "available";
      const result = await recipeCollection.insertOne(newFood);
      res.send(result);
    });

    // ✅ Update food (requires JWT)
    app.put("/Food/:id", verifyToken, async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      delete updatedData._id;

      const result = await recipeCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
      );
      res.send(result);
    });

    // ✅ Update status
    app.patch("/Food/:id", verifyToken, async (req, res) => {
      const id = req.params.id;
      const updatedStatus = req.body.status;

      const result = await recipeCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status: updatedStatus } }
      );
      res.send(result);
    });

    // ✅ Delete food (requires JWT)
    app.delete("/Food/:id", verifyToken, async (req, res) => {
      const id = req.params.id;
      const result = await recipeCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // ✅ Get foods by logged-in user (JWT protected)
    app.get("/my-Food", verifyToken, async (req, res) => {
      const decodedEmail = req.decoded.email;
      const email = req.query.email;

      if (decodedEmail !== email) {
        return res.status(403).send({ message: "Forbidden access" });
      }

      const result = await recipeCollection.find({ userEmail: email }).toArray();
      res.send(result);
    });

    // ✅ Submit food request
    app.post("/requests", verifyToken, async (req, res) => {
      const request = req.body;
      const result = await requestCollection.insertOne(request);
      res.send(result);
    });

    // ✅ Get user requests (JWT protected)
    app.get("/my-requests", verifyToken, async (req, res) => {
      const decodedEmail = req.decoded.email;
      const email = req.query.email;

      if (decodedEmail !== email) {
        return res.status(403).send({ message: "Forbidden access" });
      }

      const result = await requestCollection.find({ userEmail: email }).toArray();
      res.send(result);
    });

    console.log("✅ Connected to MongoDB!");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Server is running ✅");
});

app.listen(port, () => {
  console.log(`🚀 Server listening at http://localhost:${port}`);
});
