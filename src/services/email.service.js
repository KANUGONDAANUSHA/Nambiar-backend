import dotenv from "dotenv";
import prisma from "../../config/db.js";
import transporter from "../../config/mail.js";
import {
  applyTemplate,
  defaultAnniversaryTemplate,
  defaultBirthdayTemplate,
  defaultEventTemplate,
  defaultWelcomeTemplate,
} from "../utils/template.js";

dotenv.config();

async function getTemplateByType(type) {
  return prisma.template.findUnique({
    where: { type },
  });
}

async function createEmailLog({
  type,
  recipient,
  subject,
  body,
  status,
  error = null,
  sentAt = null,
  employeeId = null,
  eventId = null,
  templateId = null,
}) {
  return prisma.emailLog.create({
    data: {
      type,
      recipient,
      subject,
      body,
      status,
      error,
      sentAt,
      employeeId,
      eventId,
      templateId,
    },
  });
}

export async function sendEmail({
  to,
  subject,
  html,
  type = "manual",
  employeeId = null,
  eventId = null,
  templateId = null,
}) {
  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      html,
    });

    await createEmailLog({
      type,
      recipient: to,
      subject,
      body: html,
      status: "sent",
      sentAt: new Date(),
      employeeId,
      eventId,
      templateId,
    });

    return {
      success: true,
      messageId: info.messageId,
      response: info.response,
    };
  } catch (error) {
    await createEmailLog({
      type,
      recipient: to,
      subject,
      body: html,
      status: "failed",
      error: error.message,
      employeeId,
      eventId,
      templateId,
    });

    return {
      success: false,
      error: error.message,
    };
  }
}

function sameMonthDay(dateValue, today = new Date()) {
  if (!dateValue) return false;
  const date = new Date(dateValue);
  return (
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

export async function sendBirthdayEmails() {
  const today = new Date();

  const employees = await prisma.employee.findMany();
  const todaysBirthdays = employees.filter((emp) =>
    sameMonthDay(emp.dateOfBirth, today)
  );

  const template = await getTemplateByType("birthday");

  const results = [];
  for (const emp of todaysBirthdays) {
    const subject =
      template?.subject
        ? applyTemplate(template.subject, { name: emp.name })
        : `Happy Birthday ${emp.name}!`;

    const html =
      template?.body
        ? applyTemplate(template.body, {
            name: emp.name,
            email: emp.email,
            department: emp.department || "",
            designation: emp.designation || "",
          })
        : defaultBirthdayTemplate(emp.name);

    const result = await sendEmail({
      to: emp.email,
      subject,
      html,
      type: "birthday",
      employeeId: emp.id,
      templateId: template?.id || null,
    });

    results.push({ employee: emp.email, ...result });
  }

  return results;
}

export async function sendAnniversaryEmails() {
  const today = new Date();

  const employees = await prisma.employee.findMany();
  const todaysAnniversaries = employees.filter((emp) =>
    sameMonthDay(emp.workAnniversary || emp.joiningDate, today)
  );

  const template = await getTemplateByType("anniversary");

  const results = [];
  for (const emp of todaysAnniversaries) {
    const subject =
      template?.subject
        ? applyTemplate(template.subject, { name: emp.name })
        : `Happy Work Anniversary ${emp.name}!`;

    const html =
      template?.body
        ? applyTemplate(template.body, {
            name: emp.name,
            email: emp.email,
            department: emp.department || "",
            designation: emp.designation || "",
          })
        : defaultAnniversaryTemplate(emp.name);

    const result = await sendEmail({
      to: emp.email,
      subject,
      html,
      type: "anniversary",
      employeeId: emp.id,
      templateId: template?.id || null,
    });

    results.push({ employee: emp.email, ...result });
  }

  return results;
}

export async function sendEventEmails() {
  const today = new Date();

  const events = await prisma.event.findMany();
  const todaysEvents = events.filter((event) =>
    sameMonthDay(event.eventDate, today)
  );

  const employees = await prisma.employee.findMany();
  const recipients = employees.map((emp) => emp.email).filter(Boolean);

  const template = await getTemplateByType("event");

  const results = [];

  for (const event of todaysEvents) {
    for (const recipient of recipients) {
      const subject =
        template?.subject
          ? applyTemplate(template.subject, { title: event.title })
          : `${event.title} - Best Wishes`;

      const html =
        template?.body
          ? applyTemplate(template.body, {
              title: event.title,
              description: event.description || "",
            })
          : defaultEventTemplate(event.title, event.description);

      const result = await sendEmail({
        to: recipient,
        subject,
        html,
        type: "event",
        eventId: event.id,
        templateId: template?.id || null,
      });

      results.push({ recipient, event: event.title, ...result });
    }
  }

  return results;
}

export async function sendWelcomeEmailsManually() {
  const recentEmployees = await prisma.employee.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const template = await getTemplateByType("welcome");
  const results = [];

  for (const emp of recentEmployees) {
    const subject =
      template?.subject
        ? applyTemplate(template.subject, { name: emp.name })
        : `Welcome ${emp.name}!`;

    const html =
      template?.body
        ? applyTemplate(template.body, {
            name: emp.name,
            email: emp.email,
          })
        : defaultWelcomeTemplate(emp.name);

    const result = await sendEmail({
      to: emp.email,
      subject,
      html,
      type: "welcome",
      employeeId: emp.id,
      templateId: template?.id || null,
    });

    results.push({ employee: emp.email, ...result });
  }

  return results;
}