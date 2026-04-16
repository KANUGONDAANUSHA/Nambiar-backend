import express from "express";
import prisma from "../../config/db.js";

const router = express.Router();

// CREATE template
router.post("/", async (req, res) => {
  try {
    const { name, subject, body, type } = req.body;

    if (!name || !subject || !body || !type) {
      return res.status(400).json({
        error: "Name, subject, body, and type are required",
      });
    }

    const template = await prisma.template.create({
      data: {
        name,
        subject,
        body,
        type,
      },
    });

    res.status(201).json(template);
  } catch (error) {
    console.error("TEMPLATE CREATE ERROR:", error);
    res.status(500).json({
      error: "Failed to create template",
      details: error.message,
    });
  }
});

// GET all templates
router.get("/", async (req, res) => {
  try {
    const templates = await prisma.template.findMany({
      orderBy: { id: "desc" },
    });

    res.json(templates);
  } catch (error) {
    console.error("TEMPLATE FETCH ERROR:", error);
    res.status(500).json({
      error: "Failed to fetch templates",
      details: error.message,
    });
  }
});

// GET one template
router.get("/:id", async (req, res) => {
  try {
    const template = await prisma.template.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!template) {
      return res.status(404).json({ error: "Template not found" });
    }

    res.json(template);
  } catch (error) {
    console.error("TEMPLATE GET BY ID ERROR:", error);
    res.status(500).json({
      error: "Failed to fetch template",
      details: error.message,
    });
  }
});

// UPDATE template
router.put("/:id", async (req, res) => {
  try {
    const { name, subject, body, type } = req.body;

    const template = await prisma.template.update({
      where: { id: Number(req.params.id) },
      data: {
        name,
        subject,
        body,
        type,
      },
    });

    res.json(template);
  } catch (error) {
    console.error("TEMPLATE UPDATE ERROR:", error);
    res.status(500).json({
      error: "Failed to update template",
      details: error.message,
    });
  }
});

// DELETE template
router.delete("/:id", async (req, res) => {
  try {
    await prisma.template.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ message: "Template deleted successfully" });
  } catch (error) {
    console.error("TEMPLATE DELETE ERROR:", error);
    res.status(500).json({
      error: "Failed to delete template",
      details: error.message,
    });
  }
});

export default router;