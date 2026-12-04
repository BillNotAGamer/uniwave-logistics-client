"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/admin/DataTable";
import { CustomerTierBadge } from "@/components/admin/AdminBadges";
import type { AdminCustomerListItem } from "@/lib/admin-types";
import { extractApiErrorMessage, formatDateTime } from "@/lib/utils";

const PAGE_SIZE = 10;

export function CustomersListClient() {
  const [customers, setCustomers] = useState<AdminCustomerListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      }

      const res = await fetch(`/api/proxy/admin/customers?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(extractApiErrorMessage(payload, "Failed to load customers."));
        setCustomers([]);
        return;
      }

      const totalHeader = res.headers.get("X-Total-Count");
      const list = Array.isArray(payload) ? (payload as AdminCustomerListItem[]) : [];
      setCustomers(list);
      setTotalCount(totalHeader ? Number.parseInt(totalHeader, 10) || list.length : list.length);
    } catch {
      toast.error("Unable to reach customers API.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const columns = useMemo<ColumnDef<AdminCustomerListItem>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: "Customer",
        cell: ({ row }) => (
          <div>
            <Link
              href={`/admin/customers/${row.original.id}`}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {row.original.fullName || "Unnamed Customer"}
            </Link>
            <p className="text-xs text-muted-foreground">{row.original.email}</p>
          </div>
        ),
      },
      {
        accessorKey: "phoneNumber",
        header: "Phone",
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.phoneNumber || "--"}
          </span>
        ),
      },
      {
        accessorKey: "tier",
        header: "Tier",
        cell: ({ row }) => <CustomerTierBadge tier={row.original.tier} />,
      },
      {
        accessorKey: "isActive",
        header: "Account",
        cell: ({ row }) =>
          row.original.isActive ? (
            <Badge
              variant="outline"
              className="border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              Active
            </Badge>
          ) : (
            <Badge variant="destructive">Inactive</Badge>
          ),
      },
      {
        accessorKey: "createdAt",
        header: "Joined",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <div className="text-right">Action</div>,
        cell: ({ row }) => (
          <div className="text-right">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/customers/${row.original.id}`}>
                <Eye className="h-3.5 w-3.5" />
                Profile
              </Link>
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Customers Directory
          </h2>
          <p className="text-sm text-muted-foreground">
            Search registered shippers, inspect account tiers, and review order histories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, phone..."
              className="pl-9"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void loadCustomers()}
            disabled={loading}
            aria-label="Refresh customers"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        loading={loading}
        emptyMessage="No customers match your search."
        page={page}
        pageSize={PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={setPage}
      />
    </div>
  );
}
