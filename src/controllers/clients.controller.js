const db = require("../config/database");
const { classifyClient, usagePercentage, recommendationFor } = require("../utils/client.utils");

const allowedStatuses = ["ATIVO", "INATIVO"];

function validateClient(body, partial = false) {
  const errors = [];
  const required = ["name", "phone", "plan", "consumed_gb", "data_limit_gb", "balance_kz"];

  if (!partial) {
    for (const field of required) {
      if (body[field] === undefined || body[field] === null || body[field] === "") {
        errors.push(`O campo ${field} é obrigatório.`);
      }
    }
  }

  if (body.name !== undefined && (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 120)) {
    errors.push("O nome deve ter entre 2 e 120 caracteres.");
  }
  if (body.phone !== undefined && (typeof body.phone !== "string" || !/^[0-9+()\s-]{7,25}$/.test(body.phone.trim()))) {
    errors.push("Introduza um número de telefone válido.");
  }
  if (body.plan !== undefined && (typeof body.plan !== "string" || body.plan.trim().length < 2 || body.plan.trim().length > 80)) {
    errors.push("O pacote deve ter entre 2 e 80 caracteres.");
  }

  for (const field of ["consumed_gb", "data_limit_gb", "balance_kz"]) {
    if (body[field] !== undefined) {
      const value = Number(body[field]);
      if (!Number.isFinite(value) || value < 0) errors.push(`${field} deve ser um número igual ou superior a zero.`);
      if (field === "data_limit_gb" && value <= 0) errors.push("O limite de dados deve ser superior a zero.");
    }
  }

  if (body.status !== undefined && !allowedStatuses.includes(body.status)) {
    errors.push("O estado deve ser ATIVO ou INATIVO.");
  }

  return errors;
}

function enrich(client) {
  return {
    ...client,
    consumed_gb: Number(client.consumed_gb),
    data_limit_gb: Number(client.data_limit_gb),
    balance_kz: Number(client.balance_kz),
    usage_percentage: usagePercentage(client),
    classification: classifyClient(client),
    recommendation: recommendationFor(client)
  };
}

async function listClients(req, res, next) {
  try {
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim().toUpperCase();
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("(name LIKE ? OR phone LIKE ? OR plan LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status && allowedStatuses.includes(status)) {
      conditions.push("status = ?");
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await db.query(
      `SELECT id, name, phone, plan, consumed_gb, data_limit_gb, balance_kz, status, created_at, updated_at
       FROM clients ${where} ORDER BY created_at DESC`,
      params
    );

    res.json({ success: true, data: rows.map(enrich) });
  } catch (error) {
    next(error);
  }
}

async function getClient(req, res, next) {
  try {
    const [rows] = await db.query("SELECT * FROM clients WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Cliente não encontrado." });
    res.json({ success: true, data: enrich(rows[0]) });
  } catch (error) {
    next(error);
  }
}

async function createClient(req, res, next) {
  try {
    const errors = validateClient(req.body);
    if (errors.length) return res.status(400).json({ success: false, message: "Verifique os dados enviados.", errors });

    const { name, phone, plan, consumed_gb, data_limit_gb, balance_kz, status = "ATIVO" } = req.body;
    const [result] = await db.query(
      `INSERT INTO clients (name, phone, plan, consumed_gb, data_limit_gb, balance_kz, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), phone.trim(), plan.trim(), Number(consumed_gb), Number(data_limit_gb), Number(balance_kz), status]
    );

    const [rows] = await db.query("SELECT * FROM clients WHERE id = ?", [result.insertId]);
    res.status(201).json({ success: true, message: "Cliente registado com sucesso.", data: enrich(rows[0]) });
  } catch (error) {
    next(error);
  }
}

async function updateClient(req, res, next) {
  try {
    const errors = validateClient(req.body, true);
    if (errors.length) return res.status(400).json({ success: false, message: "Verifique os dados enviados.", errors });

    const fields = ["name", "phone", "plan", "consumed_gb", "data_limit_gb", "balance_kz", "status"];
    const updates = [];
    const values = [];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(["consumed_gb", "data_limit_gb", "balance_kz"].includes(field) ? Number(req.body[field]) : req.body[field]);
      }
    }

    if (!updates.length) return res.status(400).json({ success: false, message: "Nenhum campo foi enviado para actualização." });

    values.push(req.params.id);
    const [result] = await db.query(`UPDATE clients SET ${updates.join(", ")} WHERE id = ?`, values);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Cliente não encontrado." });

    const [rows] = await db.query("SELECT * FROM clients WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "Cliente actualizado com sucesso.", data: enrich(rows[0]) });
  } catch (error) {
    next(error);
  }
}

async function deleteClient(req, res, next) {
  try {
    const [result] = await db.query("DELETE FROM clients WHERE id = ?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Cliente não encontrado." });
    res.json({ success: true, message: "Cliente eliminado com sucesso." });
  } catch (error) {
    next(error);
  }
}

async function updateUsage(req, res, next) {
  try {
    const amount = Number(req.body.consumed_gb);
    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({ success: false, message: "consumed_gb deve ser um número igual ou superior a zero." });
    }

    const [result] = await db.query(
      "UPDATE clients SET consumed_gb = ? WHERE id = ?",
      [amount, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Cliente não encontrado." });

    const [rows] = await db.query("SELECT * FROM clients WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "Consumo actualizado com sucesso.", data: enrich(rows[0]) });
  } catch (error) {
    next(error);
  }
}

async function getAlerts(_req, res, next) {
  try {
    const [rows] = await db.query("SELECT * FROM clients WHERE status = 'ATIVO' ORDER BY name ASC");
    const alerts = rows.map(enrich).filter(client =>
      ["ATINGIU_LIMITE", "PROXIMO_LIMITE"].includes(client.classification) || client.balance_kz < 500
    );
    res.json({ success: true, data: alerts });
  } catch (error) {
    next(error);
  }
}

async function getRecommendations(_req, res, next) {
  try {
    const [rows] = await db.query("SELECT * FROM clients WHERE status = 'ATIVO' ORDER BY name ASC");
    const data = rows.map(enrich).filter(client =>
      client.classification !== "NORMAL" || client.balance_kz < 500
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listClients, getClient, createClient, updateClient, deleteClient,
  updateUsage, getAlerts, getRecommendations
};
