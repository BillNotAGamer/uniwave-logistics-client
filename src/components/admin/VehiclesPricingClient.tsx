"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  DollarSign,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
} from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AdminVehicleDto, AdminVehiclePricingDto } from "@/lib/admin-types";
import { extractApiErrorMessage, formatVnd } from "@/lib/utils";

const vehicleSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200),
  code: z.string().trim().min(1, "Code is required.").max(50),
  capacityKg: z.coerce.number().int().min(1).max(100000),
  lengthM: z.coerce.number().gt(0).max(100),
  widthM: z.coerce.number().gt(0).max(100),
  heightM: z.coerce.number().gt(0).max(100),
  imageUrl: z.string().trim().max(500).optional(),
  isActive: z.boolean(),
});

type VehicleFormValues = z.infer<typeof vehicleSchema>;

const pricingSchema = z.object({
  vehicleTypeId: z.coerce.number().int().min(1, "Select a vehicle type."),
  basePrice: z.coerce.number().min(0).max(100000000),
  rate_2to10: z.coerce.number().min(0).max(10000000),
  rate_10to15: z.coerce.number().min(0).max(10000000),
  rate_15to40: z.coerce.number().min(0).max(10000000),
  rate_Over40: z.coerce.number().min(0).max(10000000),
  currency: z.string().trim().min(1).max(10),
  isActive: z.boolean(),
});

type PricingFormValues = z.infer<typeof pricingSchema>;

export function VehiclesPricingClient() {
  const [vehicles, setVehicles] = useState<AdminVehicleDto[]>([]);
  const [pricingRules, setPricingRules] = useState<AdminVehiclePricingDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Vehicle modal & delete state
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<AdminVehicleDto | null>(null);
  const [deleteVehicleTarget, setDeleteVehicleTarget] =
    useState<AdminVehicleDto | null>(null);

  // Pricing modal & delete state
  const [pricingDialogOpen, setPricingDialogOpen] = useState(false);
  const [editingPricing, setEditingPricing] =
    useState<AdminVehiclePricingDto | null>(null);
  const [deletePricingTarget, setDeletePricingTarget] =
    useState<AdminVehiclePricingDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const vehicleForm = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      name: "",
      code: "",
      capacityKg: 500,
      lengthM: 2.0,
      widthM: 1.4,
      heightM: 1.4,
      imageUrl: "",
      isActive: true,
    },
  });

  const pricingForm = useForm<PricingFormValues>({
    resolver: zodResolver(pricingSchema),
    defaultValues: {
      vehicleTypeId: 0,
      basePrice: 100000,
      rate_2to10: 15000,
      rate_10to15: 13000,
      rate_15to40: 11000,
      rate_Over40: 9500,
      currency: "VND",
      isActive: true,
    },
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [vehRes, priceRes] = await Promise.all([
        fetch("/api/proxy/vehicles/admin", { cache: "no-store" }),
        fetch("/api/proxy/vehiclepricing", { cache: "no-store" }),
      ]);

      const vehJson = await vehRes.json().catch(() => null);
      if (vehRes.ok && Array.isArray(vehJson)) {
        setVehicles(vehJson as AdminVehicleDto[]);
      } else {
        toast.error(extractApiErrorMessage(vehJson, "Failed to load vehicles."));
      }

      const priceJson = await priceRes.json().catch(() => null);
      if (priceRes.ok && Array.isArray(priceJson)) {
        setPricingRules(priceJson as AdminVehiclePricingDto[]);
      } else {
        toast.error(extractApiErrorMessage(priceJson, "Failed to load pricing rules."));
      }
    } catch {
      toast.error("Unable to reach fleet/pricing API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreateVehicle = () => {
    setEditingVehicle(null);
    vehicleForm.reset({
      name: "",
      code: "",
      capacityKg: 500,
      lengthM: 2.0,
      widthM: 1.4,
      heightM: 1.4,
      imageUrl: "",
      isActive: true,
    });
    setVehicleDialogOpen(true);
  };

  const openEditVehicle = (vehicle: AdminVehicleDto) => {
    setEditingVehicle(vehicle);
    vehicleForm.reset({
      name: vehicle.name,
      code: vehicle.code,
      capacityKg: vehicle.capacityKg,
      lengthM: Number(vehicle.lengthM),
      widthM: Number(vehicle.widthM),
      heightM: Number(vehicle.heightM),
      imageUrl: vehicle.imageUrl || "",
      isActive: vehicle.isActive,
    });
    setVehicleDialogOpen(true);
  };

  const handleSaveVehicle = async (values: VehicleFormValues) => {
    const endpoint = editingVehicle
      ? `/api/proxy/vehicles/admin/${editingVehicle.id}`
      : "/api/proxy/vehicles/admin";
    const method = editingVehicle ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          code: values.code.toUpperCase(),
          imageUrl: values.imageUrl?.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to save vehicle."));
        return;
      }
      toast.success(editingVehicle ? "Vehicle updated." : "Vehicle created.");
      setVehicleDialogOpen(false);
      void loadAll();
    } catch {
      toast.error("Network error saving vehicle.");
    }
  };

  const handleDeactivateVehicle = async () => {
    if (!deleteVehicleTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/proxy/vehicles/admin/${deleteVehicleTarget.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to deactivate vehicle."));
        return;
      }
      toast.success(`Vehicle ${deleteVehicleTarget.code} deactivated.`);
      setDeleteVehicleTarget(null);
      void loadAll();
    } catch {
      toast.error("Network error deactivating vehicle.");
    } finally {
      setDeleting(false);
    }
  };

  const openCreatePricing = () => {
    setEditingPricing(null);
    pricingForm.reset({
      vehicleTypeId: vehicles[0]?.id ?? 0,
      basePrice: 100000,
      rate_2to10: 15000,
      rate_10to15: 13000,
      rate_15to40: 11000,
      rate_Over40: 9500,
      currency: "VND",
      isActive: true,
    });
    setPricingDialogOpen(true);
  };

  const openEditPricing = (rule: AdminVehiclePricingDto) => {
    setEditingPricing(rule);
    pricingForm.reset({
      vehicleTypeId: rule.vehicleTypeId,
      basePrice: Number(rule.basePrice),
      rate_2to10: Number(rule.rate_2to10),
      rate_10to15: Number(rule.rate_10to15),
      rate_15to40: Number(rule.rate_15to40),
      rate_Over40: Number(rule.rate_Over40),
      currency: rule.currency || "VND",
      isActive: rule.isActive,
    });
    setPricingDialogOpen(true);
  };

  const handleSavePricing = async (values: PricingFormValues) => {
    const endpoint = editingPricing
      ? `/api/proxy/vehiclepricing/${editingPricing.id}`
      : "/api/proxy/vehiclepricing";
    const method = editingPricing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to save pricing rule."));
        return;
      }
      toast.success(editingPricing ? "Pricing rule updated." : "Pricing rule created.");
      setPricingDialogOpen(false);
      void loadAll();
    } catch {
      toast.error("Network error saving pricing rule.");
    }
  };

  const handleDeletePricing = async () => {
    if (!deletePricingTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/proxy/vehiclepricing/${deletePricingTarget.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(extractApiErrorMessage(err, "Failed to delete pricing rule."));
        return;
      }
      toast.success("Pricing rule deleted.");
      setDeletePricingTarget(null);
      void loadAll();
    } catch {
      toast.error("Network error deleting pricing rule.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Vehicles & Domestic Pricing
          </h2>
          <p className="text-sm text-muted-foreground">
            Configure fleet payload/bay specs and tiered per-kilometer domestic rate tables.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadAll()}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="vehicles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="vehicles" className="gap-2">
            <Truck className="h-4 w-4" />
            Vehicle Types ({vehicles.length})
          </TabsTrigger>
          <TabsTrigger value="pricing" className="gap-2">
            <DollarSign className="h-4 w-4" />
            Domestic Pricing Rules ({pricingRules.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Vehicle Types */}
        <TabsContent value="vehicles">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Fleet Vehicle Types</CardTitle>
                <CardDescription>
                  Cargo dimensions and payload capacities powering the public Quote engine.
                </CardDescription>
              </div>
              <Button size="sm" onClick={openCreateVehicle}>
                <Plus className="h-4 w-4" />
                Add Vehicle
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Vehicle Name</TableHead>
                      <TableHead>Capacity</TableHead>
                      <TableHead>Cargo Bay (L×W×H)</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={`v-sk-${i}`}>
                          {Array.from({ length: 6 }).map((__, j) => (
                            <TableCell key={`v-sk-${i}-${j}`}>
                              <Skeleton className="h-5 w-20" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : vehicles.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-24 text-center text-sm text-muted-foreground"
                        >
                          No vehicle types configured yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      vehicles.map((v) => (
                        <TableRow key={v.id}>
                          <TableCell className="font-mono text-xs font-semibold">
                            {v.code}
                          </TableCell>
                          <TableCell className="font-medium">{v.name}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {v.capacityKg} kg
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {v.lengthM} × {v.widthM} × {v.heightM} m
                          </TableCell>
                          <TableCell>
                            {v.isActive ? (
                              <Badge
                                variant="outline"
                                className="border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                              >
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditVehicle(v)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              {v.isActive && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  onClick={() => setDeleteVehicleTarget(v)}
                                  aria-label={`Deactivate ${v.code}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Domestic Pricing Rules */}
        <TabsContent value="pricing">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Domestic Tiered Pricing Rules</CardTitle>
                <CardDescription>
                  Distance tiers: 0–2 km base fare, 2–10 km, 10–15 km, 15–40 km, and &gt;40 km.
                </CardDescription>
              </div>
              <Button size="sm" onClick={openCreatePricing}>
                <Plus className="h-4 w-4" />
                Add Pricing Rule
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Base (0–2km)</TableHead>
                      <TableHead>2–10km</TableHead>
                      <TableHead>10–15km</TableHead>
                      <TableHead>15–40km</TableHead>
                      <TableHead>&gt;40km</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={`p-sk-${i}`}>
                          {Array.from({ length: 8 }).map((__, j) => (
                            <TableCell key={`p-sk-${i}-${j}`}>
                              <Skeleton className="h-5 w-16" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : pricingRules.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="h-24 text-center text-sm text-muted-foreground"
                        >
                          No pricing rules configured yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      pricingRules.map((rule) => (
                        <TableRow key={rule.id}>
                          <TableCell>
                            <p className="font-medium">{rule.vehicleName}</p>
                            <p className="font-mono text-[11px] text-muted-foreground">
                              {rule.vehicleCode}
                            </p>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatVnd(Number(rule.basePrice))}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatVnd(Number(rule.rate_2to10))}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatVnd(Number(rule.rate_10to15))}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatVnd(Number(rule.rate_15to40))}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatVnd(Number(rule.rate_Over40))}
                          </TableCell>
                          <TableCell>
                            {rule.isActive ? (
                              <Badge
                                variant="outline"
                                className="border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                              >
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditPricing(rule)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeletePricingTarget(rule)}
                                aria-label={`Delete pricing rule ${rule.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Vehicle Add / Edit Dialog */}
      <Dialog open={vehicleDialogOpen} onOpenChange={setVehicleDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingVehicle ? `Edit Vehicle (${editingVehicle.code})` : "Add Vehicle Type"}
            </DialogTitle>
            <DialogDescription>
              Configure capacity and cargo bay dimensions in meters.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={vehicleForm.handleSubmit(handleSaveVehicle)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="v-name">Name *</Label>
                <Input id="v-name" placeholder="Truck 1.5 Ton" {...vehicleForm.register("name")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-code">Code *</Label>
                <Input
                  id="v-code"
                  placeholder="TRUCK_1_5T"
                  className="font-mono uppercase"
                  {...vehicleForm.register("code")}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="v-cap">Capacity (kg)</Label>
                <Input id="v-cap" type="number" {...vehicleForm.register("capacityKg")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-len">Length (m)</Label>
                <Input id="v-len" type="number" step="0.1" {...vehicleForm.register("lengthM")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-wid">Width (m)</Label>
                <Input id="v-wid" type="number" step="0.1" {...vehicleForm.register("widthM")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-hei">Height (m)</Label>
                <Input id="v-hei" type="number" step="0.1" {...vehicleForm.register("heightM")} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="v-img">Image URL (Optional)</Label>
              <Input
                id="v-img"
                placeholder="/images/price-check/image/truck1500.svg"
                {...vehicleForm.register("imageUrl")}
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input"
                {...vehicleForm.register("isActive")}
              />
              <span>Active (visible in public estimator)</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setVehicleDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={vehicleForm.formState.isSubmitting}>
                {vehicleForm.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Save Vehicle"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pricing Rule Add / Edit Dialog */}
      <Dialog open={pricingDialogOpen} onOpenChange={setPricingDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingPricing ? "Edit Domestic Pricing Rule" : "Add Domestic Pricing Rule"}
            </DialogTitle>
            <DialogDescription>
              Set base fare (0–2 km) and per-kilometer rates for each distance bracket.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={pricingForm.handleSubmit(handleSavePricing)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Vehicle Type *</Label>
                <Select
                  value={String(pricingForm.watch("vehicleTypeId") || "")}
                  onValueChange={(val) =>
                    pricingForm.setValue("vehicleTypeId", Number(val), {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.name} ({v.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-currency">Currency</Label>
                <Input id="p-currency" {...pricingForm.register("currency")} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-base">Base Price (0–2 km)</Label>
                <Input id="p-base" type="number" {...pricingForm.register("basePrice")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-2to10">Rate 2–10 km (/km)</Label>
                <Input id="p-2to10" type="number" {...pricingForm.register("rate_2to10")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-10to15">Rate 10–15 km (/km)</Label>
                <Input id="p-10to15" type="number" {...pricingForm.register("rate_10to15")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-15to40">Rate 15–40 km (/km)</Label>
                <Input id="p-15to40" type="number" {...pricingForm.register("rate_15to40")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-over40">Rate Over 40 km (/km)</Label>
                <Input id="p-over40" type="number" {...pricingForm.register("rate_Over40")} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input"
                {...pricingForm.register("isActive")}
              />
              <span>Rule Active</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPricingDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pricingForm.formState.isSubmitting}>
                {pricingForm.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Save Rule"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deactivate Vehicle Confirm */}
      <AlertDialog
        open={Boolean(deleteVehicleTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteVehicleTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate vehicle {deleteVehicleTarget?.code}?</AlertDialogTitle>
            <AlertDialogDescription>
              This marks the vehicle as inactive so it will no longer appear in public quote
              estimates while preserving historical orders.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivateVehicle}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Pricing Rule Confirm */}
      <AlertDialog
        open={Boolean(deletePricingTarget)}
        onOpenChange={(open) => {
          if (!open) setDeletePricingTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete pricing rule?</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently remove the pricing rule for{" "}
              <span className="font-semibold text-foreground">
                {deletePricingTarget?.vehicleName}
              </span>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePricing}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete Rule"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
