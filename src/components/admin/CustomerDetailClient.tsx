"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, MapPin, Package, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import {
  CustomerTierBadge,
  DeliveryStatusBadge,
} from "@/components/admin/AdminBadges";
import type { AdminCustomerDetail } from "@/lib/admin-types";
import { extractApiErrorMessage, formatDateTime, formatVnd } from "@/lib/utils";

export function CustomerDetailClient({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<AdminCustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/proxy/admin/customers/${encodeURIComponent(customerId)}`,
          { cache: "no-store" }
        );
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          if (active) {
            toast.error(extractApiErrorMessage(payload, "Customer not found."));
            setCustomer(null);
          }
          return;
        }
        if (active) {
          setCustomer(payload as AdminCustomerDetail);
        }
      } catch {
        if (active) toast.error("Failed to load customer details.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadDetail();
    return () => {
      active = false;
    };
  }, [customerId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-40" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-4" />
          <Skeleton className="h-72 lg:col-span-8" />
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-sm text-muted-foreground">Customer record not found.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link href="/admin/customers">Back to Customers</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/customers">
            <ArrowLeft className="h-4 w-4" />
            Customers
          </Link>
        </Button>
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            {customer.fullName || customer.email}
          </h2>
          <p className="text-xs text-muted-foreground">
            Joined {formatDateTime(customer.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Customer Profile Card */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-primary" />
                Customer Profile
              </CardTitle>
              <CustomerTierBadge tier={customer.tier} />
            </div>
            <CardDescription>Verified account metadata</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Account Status</span>
              {customer.isActive ? (
                <Badge
                  variant="outline"
                  className="border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  Active
                </Badge>
              ) : (
                <Badge variant="destructive">Inactive</Badge>
              )}
            </div>

            <div className="space-y-3 border-t border-border pt-3">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="break-all font-mono text-xs">{customer.email}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="font-mono text-xs">
                  {customer.phoneNumber || "No phone number"}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {customer.address || "No address on file"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Customer Order History */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4 text-primary" />
                Order History ({customer.orders.length})
              </CardTitle>
              <CardDescription>
                All shipments associated with this customer account.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order Code</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Est. / Final Price</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customer.orders.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-24 text-center text-sm text-muted-foreground"
                      >
                        This customer has no orders yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    customer.orders.map((order) => (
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
