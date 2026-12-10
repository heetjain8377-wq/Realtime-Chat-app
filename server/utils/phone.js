function cleanPhone(value) {
  if (typeof value !== "string") return null;

  const cleaned = value.replace(/[\s-]/g, "");
  return /^[6-9]\d{9}$/.test(cleaned) ? cleaned : null;
}

module.exports = { cleanPhone };