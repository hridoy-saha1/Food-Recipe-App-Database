const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cors = require("cors");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.1sak2hq.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const recipeCollection = client.db("FoodDB").collection("Food");
    // const userCollection = client.db("recipeDB").collection("user");
    const requestCollection = client.db("FoodDB").collection("requests");

    // ✅ Get all foods
    app.get("/Food", async (req, res) => {
      const result = await recipeCollection.find().toArray();
      res.send(result);
    });

    // ✅ Get top food sorted by quantity
    app.get("/top-Food", async (req, res) => {
      try {
        const topFood = await recipeCollection
          .find({ status: "available" }) // Optional: only available
          .sort({ quantity: -1 })
          .limit(6)
          .toArray();
        res.send(topFood);
      } catch (err) {
        res.status(500).send({ error: "Failed to fetch top Food" });
      }
    });

    // ✅ Get food by ID
    app.get("/Food/:id", async (req, res) => {
      const id = req.params.id;
      const result = await recipeCollection.findOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // ✅ Create new food
    app.post("/Food", async (req, res) => {
      const newFood = req.body;
      if (!newFood.userEmail) {
        return res.status(400).send({ message: "userEmail is required" });
      }

      newFood.status = "available"; // default status
      const result = await recipeCollection.insertOne(newFood);
      res.send(result);
    });

    // ✅ Update food (general)
    app.put("/Food/:id", async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      delete updatedData._id;

      const result = await recipeCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
      );

      if (result.matchedCount === 0) {
        return res.status(404).send({ message: "Recipe not found" });
      }

      res.send(result);
    });

    // ✅ Update food status to "requested"
    app.patch("/Food/:id", async (req, res) => {
      const id = req.params.id;
      const updatedStatus = req.body.status;

      const result = await recipeCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status: updatedStatus } }
      );
      res.send(result);
    });

    // ✅ Delete a food
    app.delete("/Food/:id", async (req, res) => {
      const id = req.params.id;
      const result = await recipeCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // ✅ Get foods by user
    app.get("/my-Food", async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ message: "Email is required" });

      const result = await recipeCollection.find({ userEmail: email }).toArray();
      res.send(result);
    });

    // ✅ Submit a request (new)
    app.post("/requests", async (req, res) => {
      const request = req.body;
      const result = await requestCollection.insertOne(request);
      res.send(result);
    });

    // ✅ Get requested recipes by user
    app.get("/my-requests", async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ message: "Email is required" });

      const result = await requestCollection.find({ userEmail: email }).toArray();
      res.send(result);
    });

    // ✅ Add user info
    app.post("/user", async (req, res) => {
      const newUser = req.body;
      const result = await userCollection.insertOne(newUser);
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
