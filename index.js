require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();
// const jwt = require("jsonwebtoken")
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

// middleware
app.use(express.json());
app.use(cors());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.im0knfe.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();

    const artifactsCollection = client.db("artifactsDB").collection("artifact");

    // jwt token api
    // app.get("/jwt",async(req,res)=>{
    //   const {email}=req.body;

    //   const token = jwt.sign()
    // })

    // -----create artifact---------
    app.post("/artifact", async (req, res) => {
      const newArtifact = req.body;
      console.log(newArtifact);
      const result = await artifactsCollection.insertOne(newArtifact);
      res.send(result);
    });

    // --------get all data for all artifacts-------------
    app.get("/artifact", async (req, res) => {
      const result = await artifactsCollection.find().toArray();
      res.send(result);
    });

    // ---------get data for artifact detail by id--------
    app.get("/artifact/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await artifactsCollection.findOne(query);
      res.send(result);
    });

    // -------get data based on logged in user for my artifacts------
    app.get("/myArtifacts", async (req, res) => {
      const userEmail = req.query.email;
      const query = { adderEmail: userEmail };
      const result = await artifactsCollection.find(query).toArray();
      res.send(result);
    });

    // ------updateOne date-----
    app.put("/artifact/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const option = { upsert: true };
      const updateArtifact = req.body;
      const updateDoc = {
        $set: updateArtifact,
      };
      const result = await artifactsCollection.updateOne(
        filter,
        updateDoc,
        option
      );
      res.send(result);
    });

    // -----delete artifact------
    app.delete("/artifact/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await artifactsCollection.deleteOne(query);
      res.send(result);
    });

    // ----handle like toggle------
    app.patch("/artifact/:artifactId", async (req, res) => {
      const id = req.params.artifactId;
      const email = req.body.email;
      const filter = { _id: new ObjectId(id) };
      const artifact = await artifactsCollection.findOne(filter);

      // check the user has already liked the artifact or not
      const alreadyLiked = artifact?.likedBy.includes(email);
      const updateDoc = alreadyLiked
        ? {
            $pull: {
              //----dislike artifact (pop email from likedBy array)
              likedBy: email,
            },
          }
        : {
            $addToSet: {
              //----like artifact (posh email in likedBy array)
              likedBy: email,
            },
          };
      const result = await artifactsCollection.updateOne(filter, updateDoc);
      res.send({ liked: !alreadyLiked });
    });

    // -------Get all liked artifacts by user email---------
    app.get("/likedArtifacts/:email", async (req, res) => {
      const email = req.params.email;
      try {
        const likedArtifacts = await artifactsCollection
          .find({ likedBy: email })
          .toArray();
        res.send(likedArtifacts);
      } catch (error) {
        res.status(500).send({ error: "Find to fetch liked artifacts" });
      }
    });

    // -----get data based on like count------
    app.get("/featuredArtifacts", async (req, res) => {
      try {
        const result = await artifactsCollection
          .aggregate([
            {
              $addFields: {
                likeCount: { $size: { $ifNull: ["$likedBy", []] } },
              },
            },
            { $sort: { likeCount: -1 } },
            { $limit: 6 },
          ])
          .toArray();
        res.send(result);
      } catch (error) {
        console.error("Error fetching featured artifacts:", error);
        res.status(500).send({ error: "Failed to fetch featured artifacts" });
      }
    });

    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("artifact server is on");
});

app.listen(port, () => {
  console.log(`artifact server listening on port ${port}`);
});
