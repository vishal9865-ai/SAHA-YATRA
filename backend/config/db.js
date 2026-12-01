const mongoose = require("mongoose");

const connectDB = async () => {

    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
        throw new Error("MONGO_URI is missing in .env");
    }

    await mongoose.connect(mongoURI);

    console.log("MongoDB Connected Successfully");
};

module.exports = connectDB;