
const express = require("express");
const router = express.Router();

const { askMatch } = require("../controllers/askController");

router.post("/:id/ask", askMatch);

module.exports = router;
