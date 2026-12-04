"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Package,
  Plus,
  RefreshCw,
  Truck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DeliveryStatusBadge } from "@/components/admin/AdminBadges";
import type { AdminDashboardStats, AdminOrderListItem } from "@/lib/admin-types";
import { extractApiErrorMessage, formatDateTime, formatVnd } from "@/lib/utils";

export function DashboardOverviewClient() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<AdminOrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, ordersRes] = await Promise.all([
        fetch("/api/proxy/admin/dashboard", { cache: "no-store" }),
        fetch("/api/proxy/admin/orders?page=1&pageSize=5", { cache: "no-store" }),
      ]);

      const statsJson = await statsRes.json().catch(() => null);
      if (!statsRes.ok) {
        throw new Error(extractApiErrorMessage(statsJson, "Failed to load dashboard KPIs."));
      }

      const ordersJson = await ordersRes.json().catch(() => null);
      if (!ordersRes.ok) {
        throw new Error(extractApiErrorMessage(ordersJson, "Failed to load recent orders."));
      }

      setStats(statsJson as AdminDashboardStats);
      setRecentOrders(Array.isArray(ordersJson) ? (ordersJson as AdminOrderListItem[]) : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const totalOrders = stats
    ? stats.orders.draft +
      stats.orders.carrierReceived +
      stats.orders.inTransit +
      stats.orders.delivered +
      stats.orders.deliveryFailed +
      stats.orders.cancelled
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Operations Overview
          </h2>
          <p className="text-sm text-muted-foreground">
            Real-time snapshot of shipments, customer growth, and CMS publications.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" asChild>
            <Link href="/admin/orders/new">
              <Plus className="h-4 w-4" />
              New Order
            </Link>
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Customers
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="font-display text-3xl font-bold">{stats.totalCustomers}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Registered B2B & retail accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Orders
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="font-display text-3xl font-bold">{totalOrders}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {stats
                ? `${stats.orders.draft} draft · ${stats.orders.carrierReceived} received`
                : "Across all active statuses"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              In Transit / Delivered
            </CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <p className="font-display text-3xl font-bold">
                {stats.orders.inTransit}{" "}
                <span className="text-lg font-medium text-muted-foreground">
                  / {stats.orders.delivered}
                </span>
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {stats
                ? `${stats.orders.deliveryFailed} failed · ${stats.orders.cancelled} cancelled`
                : "Active linehaul vs completed"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Blog Articles
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <p className="font-display text-3xl font-bold">{stats.blogs.published}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {stats
                ? `${stats.blogs.draft} drafts · ${stats.blogs.deleted} archived`
                : "Published on public portal"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Order Status Breakdown Strip */}
      {stats && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Draft", count: stats.orders.draft },
            { label: "Carrier Received", count: stats.orders.carrierReceived },
            { label: "In Transit", count: stats.orders.inTransit },
            { label: "Delivered", count: stats.orders.delivered },
            { label: "Failed", count: stats.orders.deliveryFailed },
            { label: "Cancelled", count: stats.orders.cancelled },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3"
            >
              <span className="text-xs font-medium text-muted-foreground">
                {item.label}
              </span>
              <span className="font-mono text-sm font-bold">{item.count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Recent Orders Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>
              Latest 5 shipments recorded in the system.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/orders">
              View All
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order Code</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={`dash-sk-${i}`}>
                      {Array.from({ length: 6 }).map((__, j) => (
                        <TableCell key={`dash-sk-${i}-${j}`}>
                          <Skeleton className="h-5 w-24" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : recentOrders.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-24 text-center text-sm text-muted-foreground"
                    >
                      No orders created yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-primary hover:underline"
                        >
                          {order.orderCode}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">
                          {order.customerName || "Unknown"}
                        </div>
                        {order.customerEmail && (
                          <div className="text-xs text-muted-foreground">
                            {order.customerEmail}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <DeliveryStatusBadge status={order.deliveryStatus} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatVnd(order.finalPrice ?? order.estimatedPrice)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(order.createdAt, "en", true)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/admin/orders/${order.id}`}>Inspect</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {!loading && recentOrders.length > 0 && (
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Connected live via BFF proxy to FastAPI backend.</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
