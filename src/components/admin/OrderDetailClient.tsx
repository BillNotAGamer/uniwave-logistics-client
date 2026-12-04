"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Save,
  Trash2,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DeliveryStatusBadge } from "@/components/admin/AdminBadges";
import {
  DELIVERY_STATUS_OPTIONS,
  SERVICE_MODE_OPTIONS,
  type AdminLogisticsHubDto,
  type AdminOrderDetail,
  type AdminVehicleDto,
} from "@/lib/admin-types";
import type { TrackingResponse } from "@/lib/types";
import { extractApiErrorMessage, formatDateTime, formatVnd } from "@/lib/utils";

const updateOrderSchema = z.object({
  pickupAddress: z.string().trim().min(1).max(500),
  dropoffAddress: z.string().trim().min(1).max(500),
  receiverName: z.string().trim().min(1).max(200),
  receiverPhone: z.string().trim().min(1).max(20),
  distanceKm: z.coerce.number().min(0).max(10000),
  vehicleTypeId: z.coerce.number().int().min(1),
  estimatedPrice: z.coerce.number().min(0),
  finalPrice: z.string().optional(),
  status: z.coerce.number().int().min(0).max(5),
  title: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  description: z.string().max(1000).optional(),
  serviceMode: z.string().optional(),
  originHubId: z.string().optional(),
  destinationHubId: z.string().optional(),
  carrierName: z.string().max(120).optional(),
  trackingReference: z.string().max(120).optional(),
  checkpointHubId: z.string().optional(),
});

type UpdateOrderFormValues = z.infer<typeof updateOrderSchema>;

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [tracking, setTracking] = useState<TrackingResponse | null>(null);
  const [vehicles, setVehicles] = useState<AdminVehicleDto[]>([]);
  const [hubs, setHubs] = useState<AdminLogisticsHubDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const form = useForm<UpdateOrderFormValues>({
    resolver: zodResolver(updateOrderSchema),
  });

  const loadOrderAndTimeline = useCallback(async () => {
    setLoading(true);
    try {
      const [orderRes, vehiclesRes, hubsRes] = await Promise.all([
        fetch(`/api/proxy/admin/orders/${encodeURIComponent(orderId)}`, {
          cache: "no-store",
        }),
        fetch("/api/proxy/vehicles/admin", { cache: "no-store" }),
        fetch("/api/proxy/v2/hubs", { cache: "no-store" }),
      ]);

      const orderJson = await orderRes.json().catch(() => null);
      if (!orderRes.ok) {
        toast.error(extractApiErrorMessage(orderJson, "Order not found."));
        setOrder(null);
        return;
      }

      const detail = orderJson as AdminOrderDetail;
      setOrder(detail);

      const vehiclesJson = await vehiclesRes.json().catch(() => null);
      const vehicleList = Array.isArray(vehiclesJson)
        ? (vehiclesJson as AdminVehicleDto[])
        : [];
      setVehicles(vehicleList);

      const hubsJson = await hubsRes.json().catch(() => null);
      if (hubsRes.ok && Array.isArray(hubsJson)) {
        setHubs(hubsJson as AdminLogisticsHubDto[]);
      }

      form.reset({
        pickupAddress: detail.pickupAddress,
        dropoffAddress: detail.dropoffAddress,
        receiverName: detail.receiverName,
        receiverPhone: detail.receiverPhone,
        distanceKm: Number(detail.distanceKm || 0),
        vehicleTypeId: detail.vehicleTypeId ?? vehicleList[0]?.id ?? 1,
        estimatedPrice: Number(detail.estimatedPrice || 0),
        finalPrice:
          detail.finalPrice !== null && detail.finalPrice !== undefined
            ? String(detail.finalPrice)
            : "",
        status: detail.deliveryStatus,
        title: "",
        location: "",
        description: "",
        serviceMode: detail.serviceMode || "road",
        originHubId: detail.originHubId ? String(detail.originHubId) : "none",
        destinationHubId: detail.destinationHubId
          ? String(detail.destinationHubId)
          : "none",
        carrierName: detail.carrierName || "",
        trackingReference: detail.trackingReference || "",
        checkpointHubId: "none",
      });

      // Fetch live tracking timeline
      const trackRes = await fetch(
        `/api/proxy/tracking/${encodeURIComponent(detail.orderCode)}`,
        { cache: "no-store" }
      );
      if (trackRes.ok) {
        const trackJson = (await trackRes.json()) as TrackingResponse;
        setTracking(trackJson);
      }
    } catch {
      toast.error("Failed to load order details.");
    } finally {
      setLoading(false);
    }
  }, [orderId, form]);

  useEffect(() => {
    void loadOrderAndTimeline();
  }, [loadOrderAndTimeline]);

  const onSubmit = async (values: UpdateOrderFormValues) => {
    const parsedFinalPrice =
      values.finalPrice && values.finalPrice.trim() !== ""
        ? Number(values.finalPrice)
        : null;

    try {
      const res = await fetch(
        `/api/proxy/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pickupAddress: values.pickupAddress,
            dropoffAddress: values.dropoffAddress,
            receiverName: values.receiverName,
            receiverPhone: values.receiverPhone,
            distanceKm: values.distanceKm,
            vehicleTypeId: values.vehicleTypeId,
            estimatedPrice: values.estimatedPrice,
            finalPrice: parsedFinalPrice,
            status: values.status,
            title: values.title?.trim() || null,
            location: values.location?.trim() || null,
            description: values.description?.trim() || null,
            serviceMode: values.serviceMode || "road",
            originHubId:
              values.originHubId && values.originHubId !== "none"
                ? Number(values.originHubId)
                : null,
            destinationHubId:
              values.destinationHubId && values.destinationHubId !== "none"
                ? Number(values.destinationHubId)
                : null,
            carrierName: values.carrierName?.trim() || null,
            trackingReference: values.trackingReference?.trim() || null,
            hubId:
              values.checkpointHubId && values.checkpointHubId !== "none"
                ? Number(values.checkpointHubId)
                : null,
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to update order."));
        return;
      }

      toast.success("Order & tracking checkpoint updated.");
      void loadOrderAndTimeline();
    } catch {
      toast.error("Network error while saving order update.");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/proxy/admin/orders/${encodeURIComponent(orderId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to delete order."));
        return;
      }
      toast.success("Order soft-deleted.");
      router.push("/admin/orders");
    } catch {
      toast.error("Unable to delete order.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 lg:col-span-7" />
          <Skeleton className="h-96 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-sm text-muted-foreground">Order could not be found.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link href="/admin/orders">Return to Orders</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/orders">
              <ArrowLeft className="h-4 w-4" />
              Orders
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-mono text-xl font-bold">{order.orderCode}</h2>
              <DeliveryStatusBadge status={order.deliveryStatus} />
            </div>
            <p className="text-xs text-muted-foreground">
              Customer:{" "}
              <Link
                href={`/admin/customers/${order.customerId}`}
                className="font-medium text-primary hover:underline"
              >
                {order.customerName || order.customerEmail || order.customerId}
              </Link>{" "}
              · Created {formatDateTime(order.createdAt, "en", true)}
            </p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="h-4 w-4" />
              Delete Order
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete order {order.orderCode}?</AlertDialogTitle>
              <AlertDialogDescription>
                This performs a soft delete and logs the deletion in the shipment history.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Update Status, Checkpoint & Order Fields */}
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Update Status & Add Checkpoint</CardTitle>
              <CardDescription>
                Change delivery status or append a new location/progress checkpoint even while
                status remains In Transit.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Delivery Status</Label>
                  <Select
                    value={String(form.watch("status") ?? order.deliveryStatus)}
                    onValueChange={(val) => form.setValue("status", Number(val))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={String(opt.value)}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="checkpoint-location">Checkpoint Location</Label>
                  <Input
                    id="checkpoint-location"
                    placeholder="e.g. Cat Lai Port / Da Nang Hub"
                    {...form.register("location")}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Checkpoint Hub (Optional 3D Waypoint)</Label>
                <Select
                  value={form.watch("checkpointHubId") ?? "none"}
                  onValueChange={(val) => form.setValue("checkpointHubId", val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No hub pin</SelectItem>
                    {hubs.map((hub) => (
                      <SelectItem key={hub.id} value={String(hub.id)}>
                        {hub.code} — {hub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="checkpoint-title">Checkpoint Title</Label>
                <Input
                  id="checkpoint-title"
                  placeholder="e.g. Departed sorting hub / Cleared customs"
                  {...form.register("title")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="checkpoint-description">Checkpoint Notes</Label>
                <Textarea
                  id="checkpoint-description"
                  rows={2}
                  placeholder="Additional tracking event details..."
                  {...form.register("description")}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Shipment & Billing Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pickupAddress">Pickup Address</Label>
                <Input id="pickupAddress" {...form.register("pickupAddress")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dropoffAddress">Dropoff Address</Label>
                <Input id="dropoffAddress" {...form.register("dropoffAddress")} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="receiverName">Receiver Name</Label>
                  <Input id="receiverName" {...form.register("receiverName")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="receiverPhone">Receiver Phone</Label>
                  <Input id="receiverPhone" {...form.register("receiverPhone")} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Vehicle Type</Label>
                  <Select
                    value={String(form.watch("vehicleTypeId") ?? "")}
                    onValueChange={(val) => form.setValue("vehicleTypeId", Number(val))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.map((v) => (
                        <SelectItem key={v.id} value={String(v.id)}>
                          {v.name} ({v.capacityKg} kg)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="distanceKm">Distance (km)</Label>
                  <Input
                    id="distanceKm"
                    type="number"
                    step="0.1"
                    {...form.register("distanceKm")}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="estimatedPrice">Estimated Price (VND)</Label>
                  <Input
                    id="estimatedPrice"
                    type="number"
                    {...form.register("estimatedPrice")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="finalPrice">Final Price (VND)</Label>
                  <Input
                    id="finalPrice"
                    type="number"
                    placeholder="Optional"
                    {...form.register("finalPrice")}
                  />
                </div>
              </div>

              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Service Mode</Label>
                  <Select
                    value={form.watch("serviceMode") ?? "road"}
                    onValueChange={(val) => form.setValue("serviceMode", val)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SERVICE_MODE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Origin Hub</Label>
                  <Select
                    value={form.watch("originHubId") ?? "none"}
                    onValueChange={(val) => form.setValue("originHubId", val)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {hubs.map((hub) => (
                        <SelectItem key={hub.id} value={String(hub.id)}>
                          {hub.code} — {hub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Destination Hub</Label>
                  <Select
                    value={form.watch("destinationHubId") ?? "none"}
                    onValueChange={(val) => form.setValue("destinationHubId", val)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {hubs.map((hub) => (
                        <SelectItem key={hub.id} value={String(hub.id)}>
                          {hub.code} — {hub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="carrierName">Carrier Name</Label>
                  <Input
                    id="carrierName"
                    placeholder="e.g. COSCO / Maersk"
                    {...form.register("carrierName")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="trackingReference">B/L or AWB Reference</Label>
                  <Input
                    id="trackingReference"
                    placeholder="e.g. COSU639182"
                    {...form.register("trackingReference")}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Order & Append Checkpoint
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Right: Order Summary & Live Tracking Timeline */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Truck className="h-4 w-4 text-primary" />
                Dispatch Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service Mode</span>
                <span className="font-mono uppercase">{order.serviceMode || "road"}</span>
              </div>
              {(order.originHubCode || order.destinationHubCode) && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Hub Corridor</span>
                  <span className="font-mono font-medium">
                    {order.originHubCode || "--"} → {order.destinationHubCode || "--"}
                  </span>
                </div>
              )}
              {order.carrierName && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Carrier</span>
                  <span className="font-medium">{order.carrierName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Vehicle</span>
                <span className="font-medium">{order.vehicleName || "--"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Distance</span>
                <span className="font-mono">{order.distanceKm} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Estimated</span>
                <span className="font-mono">{formatVnd(order.estimatedPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Final</span>
                <span className="font-mono font-semibold">
                  {order.finalPrice !== null && order.finalPrice !== undefined
                    ? formatVnd(order.finalPrice)
                    : "--"}
                </span>
              </div>
              <div className="pt-2">
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link
                    href={`/en/tracking?code=${encodeURIComponent(order.orderCode)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Public 3D Tracking
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Live Tracking Timeline</CardTitle>
              <CardDescription>
                Chronological history returned by GET /api/tracking/{order.orderCode}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!tracking?.history || tracking.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No tracking checkpoints logged yet.
                </p>
              ) : (
                <ol className="space-y-4 border-l-2 border-primary/30 pl-4">
                  {tracking.history.map((item, idx) => (
                    <li key={`${item.createdAt}-${idx}`} className="relative">
                      <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold">
                          {item.title || String(item.status)}
                        </p>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatDateTime(item.createdAt, "en", true)}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                      {item.location && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
                          <MapPin className="h-3 w-3" />
                          {item.location}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
