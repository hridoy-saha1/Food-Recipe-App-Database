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
    // await client.connect();
    const recipeCollection = client.db("recipeDB").collection("recipes");
    const userCollection = client.db("recipeDB").collection("user");

    app.get("/recipes", async (req, res) => {
      const result = await recipeCollection.find().toArray();
      res.send(result);
    });

    //user info
    app.post("/user", async (req, res) => {
      const newUser = req.body;

      const result = await userCollection.insertOne(newUser);
      res.send(result);
    });
    app.get("/recipes/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await recipeCollection.findOne(query);
      res.send(result);
    });

    app.patch("/recipes/:id/like", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };

      const updateDoc = {
        $inc: { likeCount: 1 },
      };

      const result = await recipeCollection.updateOne(query, updateDoc);
      res.send(result);
    });

    app.post("/recipes", async (req, res) => {
      const newRecipe = req.body;

      if (!newRecipe.userEmail) {
        return res.status(400).send({ message: "userEmail is required" });
      }

      newRecipe.likeCount = 0;
      const result = await recipeCollection.insertOne(newRecipe);
      res.send(result);
    });
    app.get("/top-recipes", async (req, res) => {
      try {
        const topRecipes = await recipeCollection
          .find()
          .sort({ likeCount: -1 }) // Sort by likeCount descending
          .limit(6)
          .toArray();
        res.send(topRecipes);
      } catch (err) {
        res.status(500).send({ error: "Failed to fetch top recipes" });
      }
    });
    app.put("/recipes/:id", async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;

      try {
        // Remove _id from body just in case
        delete updatedData._id;

        const result = await recipeCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedData }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({ message: "Recipe not found" });
        }

        res.send(result);
      } catch (err) {
        console.error("Update failed:", err.message);
        res.status(500).send({ message: "Update failed", error: err.message });
      }
    });

    app.delete("/recipes/:id", async (req, res) => {
      const id = req.params.id;
      const result = await recipeCollection.deleteOne({
        _id: new ObjectId(id),
      });
      res.send(result);
    });

    app.get("/my-recipes", async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ message: "Email is required" });

      const result = await recipeCollection
        .find({ userEmail: email })
        .toArray();
      res.send(result);
    });

    // await client.db("admin").command({ ping: 1 });
    console.log("Connected to MongoDB!");
  } catch (err) {
    console.error("MongoDB connection failed:", err);
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
