"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { ResultRow } from "@/lib/types";

type EditableRow = ResultRow & { ca_input: string; exam_input: string };
const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, EditableRow>();

export function LecturerCourseResults({ courseId }: { courseId: string }) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const results = useQuery({
    queryKey: ["lecturer", "course", courseId, "results"],
    queryFn: () => api.get<ResultRow[]>(`/lecturer/courses/${courseId}/results/`),
  });
  const [rows, setRows] = useState<EditableRow[]>([]);

  useEffect(() => {
    if (results.data) {
      setRows(
        results.data.map((row) => ({
          ...row,
          ca_input: row.ca_score ?? "",
          exam_input: row.exam_score ?? "",
        })),
      );
    }
  }, [results.data]);

  const save = useMutation({
    mutationFn: async () => {
      const editable = rows.filter((row) => row.status === "DRAFT");
      return api.patch(`/lecturer/courses/${courseId}/results/`, {
        results: editable.map((row) => ({
          id: row.id,
          ca_score: row.ca_input,
          exam_score: row.exam_input,
        })),
      });
    },
    onSuccess: () => {
      setMessage("Scores saved.");
      queryClient.invalidateQueries({ queryKey: ["lecturer", "course", courseId, "results"] });
    },
    onError: () => setMessage("Scores could not be saved. Check ranges and try again."),
  });
  const upload = useMutation({
    mutationFn: (file: File) => api.upload(`/lecturer/courses/${courseId}/results/upload-csv/`, file),
    onSuccess: () => {
      setMessage("CSV processed.");
      queryClient.invalidateQueries({ queryKey: ["lecturer", "course", courseId, "results"] });
    },
    onError: () => setMessage("CSV upload failed. Check the file format."),
  });
  const submit = useMutation({
    mutationFn: () => api.post(`/lecturer/courses/${courseId}/submit/`),
    onSuccess: () => {
      setMessage("Course submitted for approval.");
      queryClient.invalidateQueries({ queryKey: ["lecturer", "course", courseId, "results"] });
    },
    onError: () => setMessage("Submit failed. Every student needs valid scores."),
  });

  const columns = useMemo(
    () => columnHelper.columns([
      columnHelper.accessor("student_identifier", { header: "Student" }),
      columnHelper.accessor("student_name", { header: "Name" }),
      columnHelper.accessor("ca_input", {
        header: "CA (30)",
        cell: (cell) => (
          <Input
            className="h-8 w-20"
            type="number"
            min="0"
            max="30"
            step="0.01"
            disabled={cell.row.original.status !== "DRAFT"}
            value={cell.getValue()}
            onChange={(event) => {
              const value = event.target.value;
              setRows((current) => current.map((row) => row.id === cell.row.original.id ? { ...row, ca_input: value } : row));
            }}
          />
        ),
      }),
      columnHelper.accessor("exam_input", {
        header: "Exam (70)",
        cell: (cell) => (
          <Input
            className="h-8 w-20"
            type="number"
            min="0"
            max="70"
            step="0.01"
            disabled={cell.row.original.status !== "DRAFT"}
            value={cell.getValue()}
            onChange={(event) => {
              const value = event.target.value;
              setRows((current) => current.map((row) => row.id === cell.row.original.id ? { ...row, exam_input: value } : row));
            }}
          />
        ),
      }),
      columnHelper.accessor("total_score", { header: "Total", cell: (cell) => cell.getValue() ?? "—" }),
      columnHelper.accessor("grade", { header: "Grade", cell: (cell) => cell.getValue() || "—" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (cell) => <Badge variant={cell.getValue() === "PUBLISHED" ? "secondary" : cell.getValue() === "SUBMITTED" ? "destructive" : "outline"}>{cell.getValue()}</Badge>,
      }),
    ]),
    [],
  );
  const table = useTable({ features, data: rows, columns });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/lecturer" className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <MaterialIcon name="arrow_back" className="text-[14px]" />
            Back to courses
          </Link>
          <h1 className="text-2xl font-semibold">Score entry</h1>
          <p className="text-sm text-muted-foreground">Scores are recomputed and audited on save. Published rows are locked.</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) upload.mutate(file);
            }}
          />
          <Button variant="outline" className="gap-1.5" onClick={() => fileRef.current?.click()}>
            <MaterialIcon name="upload_file" className="text-[18px]" />
            Upload CSV
          </Button>
          <Button variant="outline" className="gap-1.5" disabled={save.isPending} onClick={() => save.mutate()}>
            <MaterialIcon name="save" className="text-[18px]" />
            Save scores
          </Button>
          <Button className="gap-1.5" disabled={submit.isPending} onClick={() => submit.mutate()}>
            <MaterialIcon name="send" className="text-[18px]" />
            Submit for approval
          </Button>
        </div>
      </div>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Card>
        <CardHeader><CardTitle>Students</CardTitle></CardHeader>
        <CardContent>
          {results.isLoading ? <p className="text-sm text-muted-foreground">Loading results...</p> : (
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
                  <TableRow key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <TableCell key={cell.id}>{table.FlexRender({ cell })}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}