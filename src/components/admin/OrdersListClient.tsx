"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DataTable } from "@/components/admin/DataTable";
import { DeliveryStatusBadge } from "@/components/admin/AdminBadges";
import {
  DELIVERY_STATUS_OPTIONS,
  type AdminOrderListItem,
} from "@/lib/admin-types";
import { extractApiErrorMessage, formatDateTime, formatVnd } from "@/lib/utils";

const PAGE_SIZE = 10;

export function OrdersListClient() {
  const [orders, setOrders] = useState<AdminOrderListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminOrderListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      const res = await fetch(`/api/proxy/admin/orders?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(extractApiErrorMessage(payload, "Failed to load orders."));
        setOrders([]);
        return;
      }

      const totalHeader = res.headers.get("X-Total-Count");
      const list = Array.isArray(payload) ? (payload as AdminOrderListItem[]) : [];
      setOrders(list);
      setTotalCount(totalHeader ? Number.parseInt(totalHeader, 10) || list.length : list.length);
    } catch {
      toast.error("Unable to reach orders API.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/proxy/admin/orders/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to delete order."));
        return;
      }
      toast.success(`Order ${deleteTarget.orderCode} soft-deleted.`);
      setDeleteTarget(null);
      void loadOrders();
    } catch {
      toast.error("Network error while deleting order.");
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo<ColumnDef<AdminOrderListItem>[]>(
    () => [
      {
        accessorKey: "orderCode",
        header: "Order Code",
        cell: ({ row }) => (
          <div>
            <Link
              href={`/admin/orders/${row.original.id}`}
              className="font-mono text-xs font-semibold text-primary hover:underline"
            >
              {row.original.orderCode}
            </Link>
            <p className="mt-0.5 max-w-[220px] truncate text-xs text-muted-foreground">
              {row.original.pickupAddress} → {row.original.dropoffAddress}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "customerName",
        header: "Customer",
        cell: ({ row }) => (
          <div>
            <p className="text-sm font-medium">
              {row.original.customerName || "Unknown"}
            </p>
            <p className="text-xs text-muted-foreground">
              {row.original.customerEmail || "--"}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "deliveryStatus",
        header: "Status",
        cell: ({ row }) => (
          <DeliveryStatusBadge status={row.original.deliveryStatus} />
        ),
      },
      {
        accessorKey: "estimatedPrice",
        header: "Est. / Final Price",
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <p className="font-semibold">
              {formatVnd(row.original.finalPrice ?? row.original.estimatedPrice)}
            </p>
            {row.original.finalPrice !== null &&
              row.original.finalPrice !== undefined && (
                <p className="text-[11px] text-muted-foreground">
                  Est: {formatVnd(row.original.estimatedPrice)}
                </p>
              )}
          </div>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {formatDateTime(row.original.createdAt, "en", true)}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1.5">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/orders/${row.original.id}`}>
                <Eye className="h-3.5 w-3.5" />
                View
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setDeleteTarget(row.original)}
              aria-label={`Delete ${row.original.orderCode}`}
            >
              <Trash2 className="h-4 w-4" />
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
            Orders Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Filter shipments by delivery status, inspect checkpoints, or create new dispatches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {DELIVERY_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => void loadOrders()}
            disabled={loading}
            aria-label="Refresh orders"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>

          <Button asChild>
            <Link href="/admin/orders/new">
              <Plus className="h-4 w-4" />
              Create Order
            </Link>
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={orders}
        loading={loading}
        emptyMessage="No orders match the current filter."
        page={page}
        pageSize={PAGE_SIZE}
        totalCount={totalCount}
        onPageChange={setPage}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Soft-delete order?</AlertDialogTitle>
            <AlertDialogDescription>
              Order{" "}
              <span className="font-mono font-semibold text-foreground">
                {deleteTarget?.orderCode}
              </span>{" "}
              will be marked as deleted and removed from active dispatch lists. This action
              is recorded in the order status history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Confirm Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
