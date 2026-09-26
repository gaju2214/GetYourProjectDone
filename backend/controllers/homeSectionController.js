const { DiyShort, Tutorial, Testimonial, CustomService } = require("../models");

// 1. Get DIY Shorts (Public)
const getDiyShorts = async (req, res) => {
  try {
    const shorts = await DiyShort.findAll({
      where: { isActive: true },
      order: [["id", "ASC"]],
    });
    return res.status(200).json(shorts);
  } catch (error) {
    console.error("Error fetching DIY shorts:", error);
    return res.status(500).json({ error: "Failed to fetch DIY shorts" });
  }
};

// Admin: Get all DIY Shorts
const getAllDiyShortsAdmin = async (req, res) => {
  try {
    const shorts = await DiyShort.findAll({ order: [["id", "DESC"]] });
    return res.status(200).json(shorts);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch shorts for admin" });
  }
};

// Admin: Create DIY Short
const createDiyShort = async (req, res) => {
  try {
    const { youtubeId, title, views, likes, isActive } = req.body;
    const short = await DiyShort.create({ youtubeId, title, views, likes, isActive: isActive !== false });
    return res.status(201).json(short);
  } catch (error) {
    return res.status(500).json({ error: "Failed to create DIY short" });
  }
};

// Admin: Update DIY Short
const updateDiyShort = async (req, res) => {
  try {
    const { id } = req.params;
    await DiyShort.update(req.body, { where: { id } });
    const updated = await DiyShort.findByPk(id);
    return res.status(200).json(updated);
  } catch (error) {
    return res.status(500).json({ error: "Failed to update DIY short" });
  }
};

// Admin: Delete DIY Short
const deleteDiyShort = async (req, res) => {
  try {
    const { id } = req.params;
    await DiyShort.destroy({ where: { id } });
    return res.status(200).json({ message: "Short deleted successfully" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete DIY short" });
  }
};

// 2. Get Learn & Build Tutorials (Public)
const getTutorials = async (req, res) => {
  try {
    const tutorials = await Tutorial.findAll({
      where: { isActive: true },
      order: [["id", "ASC"]],
    });
    return res.status(200).json(tutorials);
  } catch (error) {
    console.error("Error fetching tutorials:", error);
    return res.status(500).json({ error: "Failed to fetch tutorials" });
  }
};

// Admin: Get all Tutorials
const getAllTutorialsAdmin = async (req, res) => {
  try {
    const tutorials = await Tutorial.findAll({ order: [["id", "DESC"]] });
    return res.status(200).json(tutorials);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch tutorials for admin" });
  }
};

// Admin: Create Tutorial
const createTutorial = async (req, res) => {
  try {
    const { youtubeId, title, category, duration, views, isActive } = req.body;
    const tutorial = await Tutorial.create({ youtubeId, title, category, duration, views, isActive: isActive !== false });
    return res.status(201).json(tutorial);
  } catch (error) {
    return res.status(500).json({ error: "Failed to create tutorial" });
  }
};

// Admin: Update Tutorial
const updateTutorial = async (req, res) => {
  try {
    const { id } = req.params;
    await Tutorial.update(req.body, { where: { id } });
    const updated = await Tutorial.findByPk(id);
    return res.status(200).json(updated);
  } catch (error) {
    return res.status(500).json({ error: "Failed to update tutorial" });
  }
};

// Admin: Delete Tutorial
const deleteTutorial = async (req, res) => {
  try {
    const { id } = req.params;
    await Tutorial.destroy({ where: { id } });
    return res.status(200).json({ message: "Tutorial deleted successfully" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete tutorial" });
  }
};

// 3. Get Student Testimonials
const getTestimonials = async (req, res) => {
  try {
    const testimonials = await Testimonial.findAll({
      where: { isActive: true },
      order: [["id", "ASC"]],
    });
    return res.status(200).json(testimonials);
  } catch (error) {
    console.error("Error fetching testimonials:", error);
    return res.status(500).json({ error: "Failed to fetch testimonials" });
  }
};

// Admin: Create Testimonial
const createTestimonial = async (req, res) => {
  try {
    const testimonial = await Testimonial.create(req.body);
    return res.status(201).json(testimonial);
  } catch (error) {
    return res.status(500).json({ error: "Failed to create testimonial" });
  }
};

// Admin: Delete Testimonial
const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    await Testimonial.destroy({ where: { id } });
    return res.status(200).json({ message: "Testimonial deleted" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete testimonial" });
  }
};

// 4. Get Custom Engineering Services
const getServices = async (req, res) => {
  try {
    const services = await CustomService.findAll({
      where: { isActive: true },
      order: [["id", "ASC"]],
    });
    return res.status(200).json(services);
  } catch (error) {
    console.error("Error fetching custom services:", error);
    return res.status(500).json({ error: "Failed to fetch custom services" });
  }
};

// Admin: Create Custom Service
const createService = async (req, res) => {
  try {
    const service = await CustomService.create(req.body);
    return res.status(201).json(service);
  } catch (error) {
    return res.status(500).json({ error: "Failed to create service" });
  }
};

// Admin: Delete Custom Service
const deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    await CustomService.destroy({ where: { id } });
    return res.status(200).json({ message: "Service deleted" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete service" });
  }
};

module.exports = {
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
};
