const express = require("express");
const router = express.Router();
const {
  getDiyShorts,
  getAllDiyShortsAdmin,
  createDiyShort,
  updateDiyShort,
  deleteDiyShort,
  getTutorials,
  getAllTutorialsAdmin,
  createTutorial,
  updateTutorial,
  deleteTutorial,
  getTestimonials,
  createTestimonial,
  deleteTestimonial,
  getServices,
  createService,
  deleteService,
} = require("../controllers/homeSectionController");

// DIY Shorts Routes
router.get("/diy-shorts", getDiyShorts);
router.get("/diy-shorts/admin", getAllDiyShortsAdmin);
router.post("/diy-shorts", createDiyShort);
router.put("/diy-shorts/:id", updateDiyShort);
router.delete("/diy-shorts/:id", deleteDiyShort);

// Tutorials Routes
router.get("/tutorials", getTutorials);
router.get("/tutorials/admin", getAllTutorialsAdmin);
router.post("/tutorials", createTutorial);
router.put("/tutorials/:id", updateTutorial);
router.delete("/tutorials/:id", deleteTutorial);

// Testimonials Routes
router.get("/testimonials", getTestimonials);
router.post("/testimonials", createTestimonial);
router.delete("/testimonials/:id", deleteTestimonial);

// Services Routes
router.get("/services", getServices);
router.post("/services", createService);
router.delete("/services/:id", deleteService);

module.exports = router;
