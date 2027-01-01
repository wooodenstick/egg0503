export function calendar(rows: string[][]) {
  if (!rows.length) return;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Golden Egg//Private Calendar//EN",
  ];
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  for (const [date, title, id] of rows) {
    const d = date.replaceAll("-", "");
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + id + "@golden-egg.local",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + d,
      "SUMMARY:" + title.replace(/[\r\n,;\\]/g, " "),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  const url = URL.createObjectURL(
    new Blob([[...lines, "END:VCALENDAR", ""].join("\r\n")], {
      type: "text/calendar",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "golden-egg-dates.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
