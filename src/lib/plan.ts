export const FOREVER = "9999-12-31";
export type Access = "open" | "ended" | "waiting";
export const access = (until: string, today: string): Access => (!until ? "waiting" : until >= today ? "open" : "ended");
export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const length = (days: number) => {
  const y = days / 365, m = days / 30;
  if (Number.isInteger(y)) return `${y} ${y === 1 ? "year" : "years"}`;
  if (Number.isInteger(m)) return `${m} ${m === 1 ? "month" : "months"}`;
  return `${days} ${days === 1 ? "day" : "days"}`;
};
// What a UPI app needs to fill in the payee and the amount by itself.
export const upiLink = (upi: string, name: string, price: number, note: string) =>
  `upi://pay?pa=${encodeURIComponent(upi).replace("%40", "@")}&pn=${encodeURIComponent(name)}&am=${price}.00&cu=INR&tn=${encodeURIComponent(note.replace(/[^A-Za-z0-9 ]/g, " ").replace(/ +/g, " ").trim().slice(0, 50))}`;
