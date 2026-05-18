export type CsvRow = {
  company: string;
  role: string;
  status: string;
  salary: string | null;
  jobUrl: string | null;
  appliedAt: Date;
};

const HEADERS = ['company', 'role', 'status', 'salary', 'jobUrl', 'appliedAt'];

function escape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Serializes applications to a CSV string with a header row. */
export function toCsv(rows: CsvRow[]): string {
  const lines = [HEADERS.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.company,
        r.role,
        r.status,
        r.salary ?? '',
        r.jobUrl ?? '',
        r.appliedAt.toISOString(),
      ]
        .map((v) => escape(String(v)))
        .join(','),
    );
  }
  return lines.join('\n') + '\n';
}
