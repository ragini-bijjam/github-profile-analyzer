const express = require("express");
const router = express.Router();

const {
  analyzeGithubProfile,
  getAllProfiles,
  getSingleProfile,
} = require("../controllers/githubController");

// Analyze + store GitHub profile
router.get("/analyze/:username", analyzeGithubProfile);

// Get all stored profiles
router.get("/", getAllProfiles);

// Get single stored profile
router.get("/:username", getSingleProfile);

module.exports = router;