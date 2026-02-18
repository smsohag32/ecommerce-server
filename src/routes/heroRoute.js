const express = require("express");
const router = express.Router();

const {
   getHeroContents,
   getAllHeroContents,
   createHeroContent,
   updateHeroContent,
   deleteHeroContent,
   reorderHeroContents,
   updateAllHeroLayouts,
} = require("../controllers/heroContentController");
const upload = require("../utils/upload");

/**
 * PUBLIC
 */
router.get("/hero-content", getHeroContents);

/**
 * ADMIN
 */
router.put("/admin/hero-content/layout", updateAllHeroLayouts);
// image field name must be "image"
router.get("/admin/hero-content", getAllHeroContents);

router.post("/admin/hero-content", upload("hero").single("image"), createHeroContent);

router.put("/admin/hero-content/:id", upload("hero").single("image"), updateHeroContent);

router.delete("/admin/hero-content/:id", deleteHeroContent);

router.patch("/admin/hero-content/reorder", reorderHeroContents);

module.exports = router;
