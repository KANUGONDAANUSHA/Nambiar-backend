import express from "express";
import prisma from "../../config/db.js";
import {
  sendAnniversaryEmails,
  sendBirthdayEmails,
  sendEventEmails,
  sendWelcomeEmailsManually,
  sendEmail,
} from "../services/email.service.js";

const router = express.Router();

router.post("/send-manual", async (req, res) => {
  try {
    const { to, subject, message } = req.body;

    if (!to || !subject || !message) {
      return res.status(400).json({
        error: "to, subject, and message are required",
      });
    }

    const result = await sendEmail({
      to,
      subject,
      html: `<div style="font-family: Arial, sans-serif;">${message}</div>`,
      type: "manual",
    });

    if (!result.success) {
      return res.status(500).json(result);
    }

    res.json({
      message: "Manual email sent successfully",
      result,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to send manual email",
      details: error.message,
    });
  }
});

router.post("/send-welcome", async (req, res) => {
  try {
    const results = await sendWelcomeEmailsManually();

    res.json({
      message: "Welcome emails processed",
      count: results.length,
      results,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to send welcome emails",
      details: error.message,
    });
  }
});

router.post("/run-birthdays", async (req, res) => {
  try {
    const results = await sendBirthdayEmails();
    res.json({
      message: "Birthday emails processed",
      count: results.length,
      results,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to send birthday emails",
      details: error.message,
    });
  }
});

router.post("/run-anniversaries", async (req, res) => {
  try {
    const results = await sendAnniversaryEmails();
    res.json({
      message: "Anniversary emails processed",
      count: results.length,
      results,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to send anniversary emails",
      details: error.message,
    });
  }
});

router.post("/run-events", async (req, res) => {
  try {
    const results = await sendEventEmails();
    res.json({
      message: "Event emails processed",
      count: results.length,
      results,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to send event emails",
      details: error.message,
    });
  }
});

router.get("/queue", async (req, res) => {
  try {
    const logs = await prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const counts = {
      scheduled: logs.filter((x) => x.status === "scheduled").length,
      sent: logs.filter((x) => x.status === "sent").length,
      failed: logs.filter((x) => x.status === "failed").length,
      delivered: logs.filter((x) => x.status === "delivered").length,
    };

    res.json({
      counts,
      logs,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch email queue",
      details: error.message,
    });
  }
});

export default router;