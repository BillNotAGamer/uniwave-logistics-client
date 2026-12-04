"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Check, Loader2, Search } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DELIVERY_STATUS_OPTIONS,
  SERVICE_MODE_OPTIONS,
  type AdminCustomerListItem,
  type AdminLogisticsHubDto,
  type AdminVehicleDto,
} from "@/lib/admin-types";
import { cn, extractApiErrorMessage } from "@/lib/utils";

const createOrderSchema = z.object({
  customerId: z.string().min(1, "Please select a customer."),
  vehicleTypeId: z.coerce.number().int().min(1, "Please select a vehicle type."),
  pickupAddress: z.string().trim().min(3, "Pickup address is required.").max(500),
  dropoffAddress: z.string().trim().min(3, "Dropoff address is required.").max(500),
  receiverName: z.string().trim().min(2, "Receiver name is required.").max(200),
  receiverPhone: z.string().trim().min(6, "Receiver phone is required.").max(20),
  distanceKm: z.coerce.number().min(0, "Distance must be >= 0").max(10000),
  estimatedPrice: z.coerce.number().min(0, "Estimated price must be >= 0"),
  finalPrice: z.string().optional(),
  status: z.coerce.number().int().min(0).max(5),
  serviceMode: z.string(),
  originHubId: z.string().optional(),
  destinationHubId: z.string().optional(),
  carrierName: z.string().max(120).optional(),
  trackingReference: z.string().max(120).optional(),
});

type CreateOrderFormValues = z.infer<typeof createOrderSchema>;

export function OrderCreateClient() {
  const router = useRouter();
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<AdminCustomerListItem[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [vehicles, setVehicles] = useState<AdminVehicleDto[]>([]);
  const [hubs, setHubs] = useState<AdminLogisticsHubDto[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<AdminCustomerListItem | null>(null);

  const form = useForm<CreateOrderFormValues>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      customerId: "",
      vehicleTypeId: 0,
      pickupAddress: "",
      dropoffAddress: "",
      receiverName: "",
      receiverPhone: "",
      distanceKm: 10,
      estimatedPrice: 0,
      finalPrice: "",
      status: 0,
      serviceMode: "road",
      originHubId: "none",
      destinationHubId: "none",
      carrierName: "",
      trackingReference: "",
    },
  });

  // Load vehicles & logistics hubs
  useEffect(() => {
    let active = true;
    async function loadReferenceData() {
      try {
        const [vehRes, hubsRes] = await Promise.all([
          fetch("/api/proxy/vehicles/admin", { cache: "no-store" }),
          fetch("/api/proxy/v2/hubs", { cache: "no-store" }),
        ]);
        const vehPayload = await vehRes.json().catch(() => null);
        if (active && vehRes.ok && Array.isArray(vehPayload)) {
          setVehicles(vehPayload as AdminVehicleDto[]);
        }
        const hubsPayload = await hubsRes.json().catch(() => null);
        if (active && hubsRes.ok && Array.isArray(hubsPayload)) {
          setHubs(hubsPayload as AdminLogisticsHubDto[]);
        }
      } catch {
        // handled silently
      }
    }
    void loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  // Debounced searchable customers fetch
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingCustomers(true);
      try {
        const params = new URLSearchParams({ page: "1", pageSize: "20" });
        if (customerSearch.trim()) {
          params.set("search", customerSearch.trim());
        }
        const res = await fetch(`/api/proxy/admin/customers?${params.toString()}`, {
          cache: "no-store",
        });
        const payload = await res.json().catch(() => null);
        if (active && res.ok && Array.isArray(payload)) {
          setCustomers(payload as AdminCustomerListItem[]);
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoadingCustomers(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  const onSubmit = async (values: CreateOrderFormValues) => {
    const parsedFinalPrice =
      values.finalPrice && values.finalPrice.trim() !== ""
        ? Number(values.finalPrice)
        : null;

    if (parsedFinalPrice !== null && (Number.isNaN(parsedFinalPrice) || parsedFinalPrice < 0)) {
      form.setError("finalPrice", { message: "Final price must be a valid positive number." });
      return;
    }

    try {
      const res = await fetch("/api/proxy/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: values.customerId,
          vehicleTypeId: values.vehicleTypeId,
          pickupAddress: values.pickupAddress,
          dropoffAddress: values.dropoffAddress,
          receiverName: values.receiverName,
          receiverPhone: values.receiverPhone,
          distanceKm: values.distanceKm,
          estimatedPrice: values.estimatedPrice,
          finalPrice: parsedFinalPrice,
          status: values.status,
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
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(extractApiErrorMessage(payload, "Failed to create order."));
        return;
      }

      toast.success(`Order ${payload?.orderCode || ""} created successfully.`);
      if (payload?.id) {
        router.push(`/admin/orders/${payload.id}`);
      } else {
        router.push("/admin/orders");
      }
    } catch {
      toast.error("Unable to create order right now.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/orders">
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>
        </Button>
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Create New Order
          </h2>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-12">
        {/* Left: Customer Combobox + Route */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Customer & Route Details</CardTitle>
            <CardDescription>
              Search and select an existing customer account, then specify route addresses.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Searchable Customer Combobox */}
            <div className="space-y-2">
              <Label>Customer *</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customer by name or email..."
                  className="pl-9"
                />
              </div>

              {selectedCustomer && (
                <div className="flex items-center justify-between rounded-md border border-primary/40 bg-primary/5 px-3 py-2 text-xs">
                  <div>
                    <span className="font-semibold">
                      {selectedCustomer.fullName || selectedCustomer.email}
                    </span>
                    <span className="ml-2 text-muted-foreground">
                      ({selectedCustomer.email})
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={() => {
                      setSelectedCustomer(null);
                      form.setValue("customerId", "", { shouldValidate: true });
                    }}
                  >
                    Clear
                  </Button>
                </div>
              )}

              <div className="max-h-44 overflow-y-auto rounded-md border border-border bg-background p-1">
                {loadingCustomers ? (
                  <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    Searching customers...
                  </div>
                ) : customers.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No matching customers found.
                  </p>
                ) : (
                  customers.map((customer) => {
                    const isSelected = selectedCustomer?.id === customer.id;
                    return (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => {
                          setSelectedCustomer(customer);
                          form.setValue("customerId", customer.id, {
                            shouldValidate: true,
                          });
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-xs transition-colors",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-accent"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {customer.fullName || "Unnamed customer"}
                          </p>
                          <p
                            className={cn(
                              "truncate text-[11px]",
                              isSelected
                                ? "text-primary-foreground/80"
                                : "text-muted-foreground"
                            )}
                          >
                            {customer.email}
                          </p>
                        </div>
                        {isSelected && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
              {form.formState.errors.customerId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.customerId.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pickupAddress">Pickup Address *</Label>
              <Input
                id="pickupAddress"
                placeholder="e.g. Tan Binh Industrial Park, Ho Chi Minh City"
                {...form.register("pickupAddress")}
              />
              {form.formState.errors.pickupAddress && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.pickupAddress.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dropoffAddress">Dropoff Address *</Label>
              <Input
                id="dropoffAddress"
                placeholder="e.g. VSIP 1, Thuan An, Binh Duong"
                {...form.register("dropoffAddress")}
              />
              {form.formState.errors.dropoffAddress && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.dropoffAddress.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="receiverName">Receiver Name *</Label>
                <Input
                  id="receiverName"
                  placeholder="Consignee full name"
                  {...form.register("receiverName")}
                />
                {form.formState.errors.receiverName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.receiverName.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="receiverPhone">Receiver Phone *</Label>
                <Input
                  id="receiverPhone"
                  placeholder="e.g. 0901234567"
                  {...form.register("receiverPhone")}
                />
                {form.formState.errors.receiverPhone && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.receiverPhone.message}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Vehicle, Pricing & Status */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Dispatch & Pricing</CardTitle>
            <CardDescription>
              Assign vehicle capacity, distance, tariff, and initial status.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Vehicle Type *</Label>
              <Select
                onValueChange={(val) =>
                  form.setValue("vehicleTypeId", Number(val), { shouldValidate: true })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a vehicle..." />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.name} ({v.capacityKg} kg){!v.isActive ? " [Inactive]" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.vehicleTypeId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.vehicleTypeId.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="distanceKm">Distance (km) *</Label>
              <Input
                id="distanceKm"
                type="number"
                step="0.1"
                {...form.register("distanceKm")}
              />
              {form.formState.errors.distanceKm && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.distanceKm.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="estimatedPrice">Estimated Price (VND) *</Label>
                <Input
                  id="estimatedPrice"
                  type="number"
                  step="1000"
                  {...form.register("estimatedPrice")}
                />
                {form.formState.errors.estimatedPrice && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.estimatedPrice.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="finalPrice">Final Price (Optional)</Label>
                <Input
                  id="finalPrice"
                  type="number"
                  step="1000"
                  placeholder="Optional"
                  {...form.register("finalPrice")}
                />
                {form.formState.errors.finalPrice && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.finalPrice.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Initial Status</Label>
              <Select
                defaultValue="0"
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

            <div className="space-y-2 border-t border-border pt-4">
              <Label>Service Mode (3D Tracking)</Label>
              <Select
                defaultValue="road"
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Origin Hub (Optional)</Label>
                <Select
                  defaultValue="none"
                  onValueChange={(val) => form.setValue("originHubId", val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (Domestic Address)</SelectItem>
                    {hubs.map((hub) => (
                      <SelectItem key={hub.id} value={String(hub.id)}>
                        {hub.code} — {hub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Destination Hub (Optional)</Label>
                <Select
                  defaultValue="none"
                  onValueChange={(val) => form.setValue("destinationHubId", val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (Domestic Address)</SelectItem>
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
                <Label htmlFor="carrierName">Carrier Name (Optional)</Label>
                <Input
                  id="carrierName"
                  placeholder="e.g. COSCO / Maersk"
                  {...form.register("carrierName")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trackingReference">B/L or AWB Ref (Optional)</Label>
                <Input
                  id="trackingReference"
                  placeholder="e.g. COSU639182"
                  {...form.register("trackingReference")}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" asChild>
                <Link href="/admin/orders">Cancel</Link>
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Order"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
