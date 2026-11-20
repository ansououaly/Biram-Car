import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ModuleFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6">
      <div>
        <h1 className="text-3xl text-primary">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

export function QueryMessage({ message }: { message: string }) {
  return (
    <p className="rounded-xl bg-card px-4 py-6 text-sm text-muted-foreground ring-1 ring-foreground/10">
      {message}
    </p>
  );
}

export function ListNote({ shown, total }: { shown: number; total: number }) {
  if (total <= shown) {
    return null;
  }

  return (
    <p className="text-sm text-muted-foreground">
      {shown} lignes affichées sur {total}.
    </p>
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: { id: string; cells: React.ReactNode[] }[];
}) {
  return (
    <div className="rounded-xl bg-card ring-1 ring-foreground/10">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              {row.cells.map((cell, cellIndex) => (
                <TableCell key={`${row.id}-${columns[cellIndex] ?? cellIndex}`}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "attention" | "danger";
}) {
  const variant = tone === "attention" ? "action" : tone === "danger" ? "destructive" : "secondary";

  return <Badge variant={variant}>{label}</Badge>;
}
