import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Generate JWT token helper
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "super_secret_jwt_key_123_ai_interview_app", {
    expiresIn: "30d",
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
router.post("/register", async (req, res, next) => {
  const { username, email, password } = req.body;
  console.log("Register endpoint called. Body:", { username, email, password: password ? 'provided' : 'missing' });

  try {
    if (!username || !email || !password) {
      console.log("Missing fields in register request");
      return res.status(400).json({ error: "Please add all fields" });
    }

    console.log("Checking if user exists in DB...");
    // Check if user exists
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    console.log("User exists check result:", userExists ? "exists" : "does not exist");
    if (userExists) {
      return res.status(400).json({ error: "User already exists with this email or username" });
    }

    console.log("Creating user in DB...");
    // Create user
    const user = await User.create({
      username,
      email,
      password,
    });
    console.log("User created successfully:", user._id);

    if (user) {
      res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      console.log("User creation failed, returned null/undefined");
      res.status(400).json({ error: "Invalid user data" });
    }
  } catch (error) {
    next(error);
  }
});

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
router.post("/login", async (req, res, next) => {
  const { emailOrUsername, password } = req.body;

  try {
    if (!emailOrUsername || !password) {
      return res.status(400).json({ error: "Please provide credentials" });
    }

    // Find by email or username
    const user = await User.findOne({
      $or: [{ email: emailOrUsername.toLowerCase() }, { username: emailOrUsername }],
    });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  } catch (error) {
    next(error);
  }
});

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
router.get("/me", protect, async (req, res, next) => {
  try {
    res.json(req.user);
  } catch (error) {
    next(error);
  }
});

export default router;
