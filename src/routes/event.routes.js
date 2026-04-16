import express from "express";
import prisma from "../../config/db.js";

const router = express.Router();

// CREATE event
router.post("/", async (req, res) => {
  try {
    const { title, description, eventDate } = req.body;

    if (!title || !eventDate) {
      return res.status(400).json({
        error: "Title and eventDate are required",
      });
    }

    const event = await prisma.event.create({
      data: {
        title,
        description: description || null,
        eventDate: new Date(eventDate),
      },
    });

    res.status(201).json(event);
  } catch (error) {
    console.error("EVENT CREATE ERROR:", error);
    res.status(500).json({
      error: "Failed to create event",
      details: error.message,
    });
  }
});

// GET all events
router.get("/", async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { eventDate: "asc" },
    });

    res.json(events);
  } catch (error) {
    console.error("EVENT FETCH ERROR:", error);
    res.status(500).json({
      error: "Failed to fetch events",
      details: error.message,
    });
  }
});

// GET one event
router.get("/:id", async (req, res) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    res.json(event);
  } catch (error) {
    console.error("EVENT GET BY ID ERROR:", error);
    res.status(500).json({
      error: "Failed to fetch event",
      details: error.message,
    });
  }
});

// UPDATE event
router.put("/:id", async (req, res) => {
  try {
    const { title, description, eventDate } = req.body;

    const event = await prisma.event.update({
      where: { id: Number(req.params.id) },
      data: {
        title,
        description: description || null,
        eventDate: eventDate ? new Date(eventDate) : undefined,
      },
    });

    res.json(event);
  } catch (error) {
    console.error("EVENT UPDATE ERROR:", error);
    res.status(500).json({
      error: "Failed to update event",
      details: error.message,
    });
  }
});

// DELETE event
router.delete("/:id", async (req, res) => {
  try {
    await prisma.event.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    console.error("EVENT DELETE ERROR:", error);
    res.status(500).json({
      error: "Failed to delete event",
      details: error.message,
    });
  }
});

export default router;