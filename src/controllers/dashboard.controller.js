const db = require("../config/database");
const { classifyClient } = require("../utils/client.utils");

async function getDashboard(_req, res, next) {
  try {
    const [[totals]] = await db.query(`
      SELECT
        COUNT(*) AS total_clients,
        COALESCE(SUM(CASE WHEN status = 'ATIVO' THEN 1 ELSE 0 END), 0) AS active_clients,
        COALESCE(SUM(CASE WHEN status = 'INATIVO' THEN 1 ELSE 0 END), 0) AS inactive_clients,
        COALESCE(SUM(CASE WHEN balance_kz < 500 THEN 1 ELSE 0 END), 0) AS low_balance_clients,
        COALESCE(SUM(consumed_gb), 0) AS total_consumption_gb
      FROM clients
    `);

    const [clients] = await db.query(
      "SELECT consumed_gb, data_limit_gb FROM clients WHERE status = 'ATIVO'"
    );

    const counts = { reached_limit: 0, near_limit: 0, normal: 0 };
    clients.forEach(client => {
      const classification = classifyClient(client);
      if (classification === "ATINGIU_LIMITE") counts.reached_limit++;
      else if (classification === "PROXIMO_LIMITE") counts.near_limit++;
      else counts.normal++;
    });

    res.json({
      success: true,
      data: {
        ...totals,
        ...counts,
        total_consumption_gb: Number(Number(totals.total_consumption_gb).toFixed(2))
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboard };
