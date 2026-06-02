const axios = require("axios");
const db = require("../config/db");

const analyzeGithubProfile = async (req, res) => {
  try {
    const { username } = req.params;

    // Fetch profile
    const profileResponse = await axios.get(
      `https://api.github.com/users/${username}`
    );

    const profile = profileResponse.data;

    // Fetch repositories
    const repoResponse = await axios.get(
      `https://api.github.com/users/${username}/repos`
    );

    const repos = repoResponse.data;

    let totalStars = 0;
    let totalForks = 0;
    let totalSize = 0;

    const languageCount = {};

    let topRepository = "";

    repos.forEach((repo) => {
      totalStars += repo.stargazers_count;
      totalForks += repo.forks_count;
      totalSize += repo.size;

      if (repo.language) {
        languageCount[repo.language] =
          (languageCount[repo.language] || 0) + 1;
      }
    });

    // Most used language
    let mostUsedLanguage = "Unknown";
    let maxLanguageCount = 0;

    for (const language in languageCount) {
      if (languageCount[language] > maxLanguageCount) {
        maxLanguageCount = languageCount[language];
        mostUsedLanguage = language;
      }
    }

    // Top repo
    if (repos.length > 0) {
      topRepository = repos.sort(
        (a, b) => b.stargazers_count - a.stargazers_count
      )[0].name;
    }

    const averageRepoSize =
      repos.length > 0 ? totalSize / repos.length : 0;

    const profileScore =
      profile.followers +
      profile.public_repos +
      totalStars;

    // Save to DB
    const sql = `
      INSERT INTO github_profiles (
        username,
        name,
        bio,
        followers,
        following,
        public_repos,
        public_gists,
        company,
        location,
        avatar_url,
        total_stars,
        total_forks,
        most_used_language,
        top_repository,
        average_repo_size,
        profile_score
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
      name = VALUES(name),
      bio = VALUES(bio),
      followers = VALUES(followers),
      following = VALUES(following),
      public_repos = VALUES(public_repos),
      public_gists = VALUES(public_gists),
      company = VALUES(company),
      location = VALUES(location),
      avatar_url = VALUES(avatar_url),
      total_stars = VALUES(total_stars),
      total_forks = VALUES(total_forks),
      most_used_language = VALUES(most_used_language),
      top_repository = VALUES(top_repository),
      average_repo_size = VALUES(average_repo_size),
      profile_score = VALUES(profile_score)
    `;

    db.query(
      sql,
      [
        profile.login,
        profile.name,
        profile.bio,
        profile.followers,
        profile.following,
        profile.public_repos,
        profile.public_gists,
        profile.company,
        profile.location,
        profile.avatar_url,
        totalStars,
        totalForks,
        mostUsedLanguage,
        topRepository,
        averageRepoSize,
        profileScore,
      ],
      (err) => {
        if (err) {
          return res.status(500).json({
            message: "Database Error",
            error: err,
          });
        }

        res.json({
          success: true,
          profile,
          insights: {
            totalStars,
            totalForks,
            mostUsedLanguage,
            topRepository,
            averageRepoSize,
            profileScore,
          },
        });
      }
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "GitHub user not found",
    });
  }
};
const getAllProfiles = (req, res) => {
  const sql = "SELECT * FROM github_profiles";

  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Database Error",
      });
    }

    res.json({
      success: true,
      total: results.length,
      data: results,
    });
  });
};

const getSingleProfile = (req, res) => {
  const { username } = req.params;

  const sql =
    "SELECT * FROM github_profiles WHERE username = ?";

  db.query(sql, [username], (err, results) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Database Error",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    res.json({
      success: true,
      data: results[0],
    });
  });
};

module.exports = {
  analyzeGithubProfile,
  getAllProfiles,
  getSingleProfile,
};