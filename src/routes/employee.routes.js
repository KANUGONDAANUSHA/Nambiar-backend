import express from "express";
import prisma from "../../config/db.js";

const router = express.Router();

function normalizeKey(key) {
  return String(key || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[_-]/g, "");
}

function mapEmployeeRow(row = {}) {
  const normalized = {};

  for (const [key, value] of Object.entries(row)) {
    normalized[normalizeKey(key)] =
      typeof value === "string" ? value.trim() : value;
  }

  const get = (...keys) => {
    for (const key of keys) {
      const value = normalized[normalizeKey(key)];
      if (value !== undefined && value !== null && value !== "") {
        return value;
      }
    }
    return "";
  };

  return {
    employeeId: get("employeeId", "employee id", "emp id", "empid"),
    name: get("name", "employee name", "fullname", "full name"),
    email: get("email", "mail", "e-mail"),
    department: get("department", "dept"),
    designation: get("designation", "role", "job title"),
    dateOfBirth: get("dateOfBirth", "date of birth", "dob"),
    joiningDate: get("joiningDate", "joining date", "date of joining", "doj"),
    workAnniversary: get(
      "workAnniversary",
      "work anniversary",
      "anniversary"
    ),
  };
}

function excelSerialToDate(serial) {
  const excelEpoch = new Date(Date.UTC(1899, 11, 30));
  const days = Number(serial);
  if (Number.isNaN(days)) return null;

  const result = new Date(excelEpoch.getTime() + days * 86400000);
  return Number.isNaN(result.getTime()) ? null : result;
}

function parseDateValue(value) {
  if (!value && value !== 0) return null;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "number") {
    return excelSerialToDate(value);
  }

  const trimmed = String(value).trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return excelSerialToDate(Number(trimmed));
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed;
}

// CREATE single employee
router.post("/", async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      department,
      designation,
      dateOfBirth,
      joiningDate,
      workAnniversary,
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        error: "Name and email are required",
      });
    }

    const employee = await prisma.employee.create({
      data: {
        employeeId: employeeId || null,
        name: String(name).trim(),
        email: String(email).trim().toLowerCase(),
        department: department ? String(department).trim() : null,
        designation: designation ? String(designation).trim() : null,
        dateOfBirth: parseDateValue(dateOfBirth),
        joiningDate: parseDateValue(joiningDate),
        workAnniversary: parseDateValue(workAnniversary),
      },
    });

    res.status(201).json(employee);
  } catch (error) {
    console.error("EMPLOYEE CREATE ERROR:", error);
    res.status(500).json({
      error: "Failed to create employee",
      details: error.message,
    });
  }
});

// IMPORT multiple employees
router.post("/bulk-import", async (req, res) => {
  try {
    const { employees } = req.body;

    if (!Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({
        error: "Employees array is required",
      });
    }

    const results = {
      added: 0,
      skipped: 0,
      errors: [],
    };

    for (let index = 0; index < employees.length; index += 1) {
      const rawRow = employees[index];

      try {
        const row = mapEmployeeRow(rawRow);

        const employeeId = row.employeeId ? String(row.employeeId).trim() : "";
        const name = row.name ? String(row.name).trim() : "";
        const email = row.email ? String(row.email).trim().toLowerCase() : "";

        if (!name || !email) {
          results.skipped += 1;
          results.errors.push({
            rowNumber: index + 2,
            row: rawRow,
            reason: "Missing required fields: Name or Email",
          });
          continue;
        }

        const duplicateConditions = [{ email }];
        if (employeeId) {
          duplicateConditions.push({ employeeId });
        }

        const existing = await prisma.employee.findFirst({
          where: {
            OR: duplicateConditions,
          },
        });

        if (existing) {
          results.skipped += 1;
          results.errors.push({
            rowNumber: index + 2,
            row: rawRow,
            reason: "Duplicate employee email or employee ID",
          });
          continue;
        }

        const employee = await prisma.employee.create({
          data: {
            employeeId: employeeId || null,
            name,
            email,
            department: row.department ? String(row.department).trim() : null,
            designation: row.designation
              ? String(row.designation).trim()
              : null,
            dateOfBirth: parseDateValue(row.dateOfBirth),
            joiningDate: parseDateValue(row.joiningDate),
            workAnniversary: parseDateValue(row.workAnniversary),
          },
        });

        if (!employee) {
          throw new Error("Create returned no employee");
        }

        results.added += 1;
      } catch (err) {
        results.skipped += 1;
        results.errors.push({
          rowNumber: index + 2,
          row: rawRow,
          reason: err.message,
        });
      }
    }

    return res.json({
      message: "Bulk import completed",
      added: results.added,
      skipped: results.skipped,
      errors: results.errors,
    });
  } catch (error) {
    console.error("EMPLOYEE BULK IMPORT ERROR:", error);
    res.status(500).json({
      error: "Failed to import employees",
      details: error.message,
    });
  }
});

// GET all employees
router.get("/", async (req, res) => {
  try {
    const employees = await prisma.employee.findMany({
      orderBy: { id: "desc" },
    });

    res.json(employees);
  } catch (error) {
    console.error("EMPLOYEE FETCH ERROR:", error);
    res.status(500).json({
      error: "Failed to fetch employees",
      details: error.message,
    });
  }
});

// GET one employee
router.get("/:id", async (req, res) => {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    res.json(employee);
  } catch (error) {
    console.error("EMPLOYEE GET BY ID ERROR:", error);
    res.status(500).json({
      error: "Failed to fetch employee",
      details: error.message,
    });
  }
});

// UPDATE employee
router.put("/:id", async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      department,
      designation,
      dateOfBirth,
      joiningDate,
      workAnniversary,
    } = req.body;

    const employee = await prisma.employee.update({
      where: { id: Number(req.params.id) },
      data: {
        employeeId: employeeId || null,
        name: name ? String(name).trim() : null,
        email: email ? String(email).trim().toLowerCase() : null,
        department: department ? String(department).trim() : null,
        designation: designation ? String(designation).trim() : null,
        dateOfBirth: parseDateValue(dateOfBirth),
        joiningDate: parseDateValue(joiningDate),
        workAnniversary: parseDateValue(workAnniversary),
      },
    });

    res.json(employee);
  } catch (error) {
    console.error("EMPLOYEE UPDATE ERROR:", error);
    res.status(500).json({
      error: "Failed to update employee",
      details: error.message,
    });
  }
});

// DELETE employee
router.delete("/:id", async (req, res) => {
  try {
    await prisma.employee.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("EMPLOYEE DELETE ERROR:", error);
    res.status(500).json({
      error: "Failed to delete employee",
      details: error.message,
    });
  }
});

export default router;