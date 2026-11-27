function classifyClient(client) {
  const usage = Number(client.consumed_gb);
  const limit = Number(client.data_limit_gb);

  if (!Number.isFinite(limit) || limit <= 0) return "DADOS_INVALIDOS";
  if (usage >= limit) return "ATINGIU_LIMITE";
  if ((usage / limit) * 100 >= 80) return "PROXIMO_LIMITE";
  return "NORMAL";
}

function usagePercentage(client) {
  const usage = Number(client.consumed_gb);
  const limit = Number(client.data_limit_gb);
  if (!Number.isFinite(limit) || limit <= 0) return 0;
  return Math.round((usage / limit) * 100);
}

function recommendationFor(client) {
  const classification = classifyClient(client);

  if (classification === "ATINGIU_LIMITE") {
    return "O cliente atingiu ou ultrapassou o limite. Recomendar um pacote adicional ou renovação.";
  }
  if (classification === "PROXIMO_LIMITE") {
    return "O cliente está próximo de esgotar os dados. Sugerir um pacote com mais dados.";
  }
  if (Number(client.balance_kz) < 500) {
    return "O saldo está baixo. Recomendar uma recarga.";
  }
  return "Consumo dentro dos parâmetros. Não é necessária uma intervenção.";
}

module.exports = { classifyClient, usagePercentage, recommendationFor };
