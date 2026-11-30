export function formatResumeDate(dateStr) {
  if (!dateStr) return "";
  const [year, month] = String(dateStr).split("-");
  if (!month) return year;
  const parsed = new Date(Number(year), Number(month) - 1);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
  });
}
