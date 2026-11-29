import { Fragment, useMemo, useState } from "react";
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ResultRow } from "@/lib/types";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, ResultRow>();

export function ResultsTable({ data }: { data: ResultRow[] }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const columns = useMemo(
    () => columnHelper.columns([
      columnHelper.accessor("course_code", { header: "Course" }),
      columnHelper.accessor("ca_score", { header: "CA", cell: (cell) => cell.getValue() ?? "—" }),
      columnHelper.accessor("exam_score", { header: "Exam", cell: (cell) => cell.getValue() ?? "—" }),
      columnHelper.accessor("total_score", { header: "Total", cell: (cell) => cell.getValue() ?? "—" }),
      columnHelper.accessor("grade", {
        header: "Grade",
        cell: (cell) => <Badge variant={cell.getValue() === "F" ? "destructive" : "secondary"}>{cell.getValue()}</Badge>,
      }),
      columnHelper.accessor("grade_point", { header: "Point", cell: (cell) => cell.getValue() ?? "—" }),
      columnHelper.display({
        id: "actions",
        header: "",
        cell: (cell) => (
          <button
            className="text-xs text-muted-foreground underline"
            onClick={() => setExpanded(expanded === cell.row.original.id ? null : cell.row.original.id)}
          >
            {expanded === cell.row.original.id ? "Hide" : "Details"}
          </button>
        ),
      }),
    ]),
    [expanded],
  );
  const table = useTable({ features, data, columns });

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder ? null : table.FlexRender({ header })}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <Fragment key={row.id}>
              <TableRow>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id}>{table.FlexRender({ cell })}</TableCell>
                ))}
              </TableRow>
              {expanded === row.original.id ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="bg-muted/40 text-xs text-muted-foreground">
                    {row.original.course_title} · {row.original.credit_unit} credits · Updated {new Date(row.original.updated_at).toLocaleString()}
                  </TableCell>
                </TableRow>
              ) : null}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}