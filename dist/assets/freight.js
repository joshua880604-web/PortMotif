function shipmentEstimate(fields) {
  const methods = new Map([["compare","Compare freight options"],["courier","Express courier"],["air","Air freight"],["sea","Ocean freight"],["own","Buyer’s forwarder"]]);
  const method = methods.get(fields.get("freight"));
  if (!method) return null;
  // Repeated controls keep the original one-group quote URLs valid.
  const names = fields.getAll("packName");
  const columns = ["lengthCm","widthCm","heightCm","cartons","grossKg"].map(key => fields.getAll(key));
  const count = columns[0].length;
  if (!count || count > 6 || columns.some(col => col.length !== count) || (names.length && names.length !== count)) return null;
  const lines = [];
  const factor = fields.get("divisor");
  const divisor = fields.get("freight") !== "sea" && ["4000","5000","6000"].includes(factor) ? Number(factor) : 0;
  let chargeableKg = 0;
  let totalCount = 0, totalCbm = 0, totalKg = 0;
  for (let i = 0; i < count; i++) {
    const inputs = columns.map(col => col[i]);
    if (!inputs.every(value => value.length <= 32 && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))) return null;
    const [l,w,h,n,kg] = inputs.map(Number);
    if (Math.min(l,w,h,n) < 1 || Math.max(l,w,h) > 999 || kg < 0.01 || kg > 9999 || !Number.isInteger(n) || n > 999999) return null;
    if ([l,w,h].some(x => x !== Number(x.toFixed(1))) || kg !== Number(kg.toFixed(2))) return null;
    const label = (names[i] || "").replace(/\s+/g, " ").trim().slice(0,32);
    // Some carriers compare gross and dimensional weights per piece, before rounding.
    if (divisor) chargeableKg += Math.max(kg, l*w*h/divisor)*n;
    totalCount += n;
    totalCbm += l*w*h*n/1000000;
    totalKg += Math.round(kg*100)*n;
    lines.push((label ? label + " — " : "") + n + " carton(s), each " + l + " × " + w + " × " + h + " cm and " + kg + " kg gross.");
  }
  const volume = totalCbm.toFixed(totalCbm < 0.0001 ? 6 : 4);
  const gross = (totalKg / 100).toFixed(2);
  const chargeable = divisor ? chargeableKg.toFixed(2) : null;
  const basis = divisor ? " Estimated chargeable weight: " + chargeable + " kg (higher of gross or dimensional per carton, " + divisor + " cm³/kg, before carrier rounding or minimums)." : "";
  return {volume, gross, totalCount, chargeable, note:
    (fields.get("cartonDemo") === "1" ? "Planning example only. Please verify all carton details before quoting.\n" : "") +
    "Freight request: " + method + ".\n" + lines.join("\n") + "\n" +
    "Estimated total: " + totalCount + " carton(s), " + volume + " m³, " + gross + " kg gross." + basis + " Please confirm the packed dimensions, chargeable weight and delivery terms."};
}
