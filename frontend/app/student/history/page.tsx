"use client";

import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { RegistrationHistoryGroup } from "@/lib/types";

export default function StudentRegistrationHistoryPage() {
  const history = useQuery({
    queryKey: ["student", "registration-history"],
    queryFn: () => api.get<RegistrationHistoryGroup[]>("/student/registration/history/"),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Student records</p>
          <h1 className="text-2xl font-semibold">Course Form History</h1>
        </div>
        <Button variant="outline" className="no-print gap-1.5" onClick={() => window.print()}>
          <MaterialIcon name="print" className="text-[18px]" />
          Print course forms
        </Button>
      </div>

      {history.isLoading ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">Loading registration history...</CardContent>
        </Card>
      ) : history.data?.length ? (
        <div className="space-y-4">
          {history.data.map((group) => (
            <Card key={group.semester_id} className="print-sheet">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MaterialIcon name="history_edu" className="text-[20px] text-primary" />
                  {group.semester_name} SEMESTER · {group.session}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {group.is_active ? <Badge>Active</Badge> : null}
                  <Badge variant="outline">{group.total_units} units</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">S/No.</TableHead>
                      <TableHead>Course Code</TableHead>
                      <TableHead>Course Title</TableHead>
                      <TableHead>Course Status</TableHead>
                      <TableHead className="text-right">Course Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.courses.map((course, idx) => (
                      <TableRow key={course.id}>
                        <TableCell>{idx + 1}.</TableCell>
                        <TableCell className="font-medium">{course.code}</TableCell>
                        <TableCell>{course.title}</TableCell>
                        <TableCell>
                          <Badge variant={course.course_type === "CORE" ? "secondary" : "outline"}>
                            {course.elective_group || course.course_type_display || course.course_type || "CORE"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{course.credit_unit}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">No course registrations found yet.</CardContent>
        </Card>
      )}
    </div>
  );
}
