// German format: cells are separated by ; and decimals use a comma. Excel with German settings
// would otherwise put everything into one column, or read 2.5 as a date.

type Cell = string | number | null | undefined;

// Names and other fields come from public forms. A cell that starts with = + - @ would run as a
// formula in Excel, so it gets a leading ' and stays text. The same goes for text after a comma,
// semicolon or tab, because Excel may split there depending on its language.
const FORMULA_START = /(^|[,;\t])([\s"]*)(?=[=+\-@\uFF1D\uFF0B\uFF0D\uFF20])/g;

const toCell = (value: Cell) => {
  if (typeof value === "number") return String(value).replace(".", ",");
  const safe = (value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(FORMULA_START, "$1$2'")
    .replace(/"/g, '""');
  return `"${safe}"`;
};

export const toCsv = (rows: Cell[][]) => rows.map((row) => row.map(toCell).join(";")).join("\r\n");

export function downloadCsv(filename: string, rows: Cell[][]) {
  // The leading BOM tells Excel that the file is UTF-8, so Arabic and German letters stay readable.
  const blob = new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
