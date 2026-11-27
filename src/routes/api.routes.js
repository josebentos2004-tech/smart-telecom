const router = require("express").Router();
const dashboard = require("../controllers/dashboard.controller");
const clients = require("../controllers/clients.controller");

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "Smart Telecom API operacional." });
});

router.get("/dashboard", dashboard.getDashboard);

router.get("/clients", clients.listClients);
router.post("/clients", clients.createClient);
router.get("/clients/:id", clients.getClient);
router.put("/clients/:id", clients.updateClient);
router.delete("/clients/:id", clients.deleteClient);
router.patch("/clients/:id/usage", clients.updateUsage);

router.get("/alerts", clients.getAlerts);
router.get("/recommendations", clients.getRecommendations);

module.exports = router;
