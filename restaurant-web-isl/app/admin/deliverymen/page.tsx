"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Badge, Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { Search, Plus, UserCheck, UserX, Shield } from "lucide-react";
import { toast } from "sonner";

interface Deliveryman {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  isActive: boolean;
  isVerified: boolean;
  totalOrders: number;
  activeOrders: number;
  documentsStatus: string;
  createdAt: string;
}

interface DeliveryDocument {
  id: string;
  documentType: string;
  documentNumber: string | null;
  fileUrl: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  note: string | null;
}

interface DeliveryVehicle {
  vehicleType: string;
  vehicleNumber: string;
  licenseNumber: string;
  insuranceNumber: string;
  isActive: boolean;
}

interface ServiceZone {
  id: string;
  name: string;
  city: string;
  isActive: boolean;
}

const blankForm = { name: "", phone: "", email: "", password: "" };
const blankVehicle: DeliveryVehicle = { vehicleType: "", vehicleNumber: "", licenseNumber: "", insuranceNumber: "", isActive: true };
const blankDocument = { documentType: "", documentNumber: "", fileUrl: "" };

export default function AdminDeliverymenPage() {
  const [deliverymen, setDeliverymen] = useState<Deliveryman[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [selected, setSelected] = useState<Deliveryman | null>(null);
  const [documents, setDocuments] = useState<DeliveryDocument[]>([]);
  const [vehicle, setVehicle] = useState<DeliveryVehicle>(blankVehicle);
  const [documentForm, setDocumentForm] = useState(blankDocument);
  const [zones, setZones] = useState<ServiceZone[]>([]);
  const [zoneId, setZoneId] = useState("");
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadDeliverymen = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>("/admin/deliverymen", {
        params: search ? { search } : undefined,
      });
      setDeliverymen(res.data?.deliverymen || []);
    } catch {
      toast.error("Failed to load deliverymen");
      setDeliverymen([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliverymen();
  }, []);

  const createDeliveryman = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and phone are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/admin/deliverymen", {
        ...form,
        password: form.password || undefined,
      });
      toast.success("Deliveryman created");
      setForm(blankForm);
      setShowForm(false);
      await loadDeliverymen();
    } catch (error: any) {
      toast.error(error?.message || "Failed to create deliveryman");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, body: Record<string, boolean>) => {
    try {
      await api.patch(`/admin/deliverymen/${id}/status`, body);
      setDeliverymen((items) => items.map((item) => item.id === id ? { ...item, ...body } : item));
      toast.success("Deliveryman updated");
    } catch {
      toast.error("Failed to update deliveryman");
    }
  };

  const openControls = async (item: Deliveryman) => {
    setSelected(item);
    setDetailsLoading(true);
    try {
      const [docsRes, vehicleRes, zonesRes] = await Promise.all([
        api.get<any>(`/admin/deliverymen/${item.id}/documents`),
        api.get<any>(`/admin/deliverymen/${item.id}/vehicle`),
        api.get<any>("/admin/geo-fencing"),
      ]);
      setDocuments(docsRes.data?.documents || []);
      const nextVehicle = vehicleRes.data || null;
      setVehicle(nextVehicle ? {
        vehicleType: nextVehicle.vehicleType || "",
        vehicleNumber: nextVehicle.vehicleNumber || "",
        licenseNumber: nextVehicle.licenseNumber || "",
        insuranceNumber: nextVehicle.insuranceNumber || "",
        isActive: nextVehicle.isActive !== false,
      } : blankVehicle);
      setZones(zonesRes.data?.zones || zonesRes.data || []);
    } catch {
      toast.error("Failed to load deliveryman controls");
    } finally {
      setDetailsLoading(false);
    }
  };

  const addDocument = async () => {
    if (!selected || !documentForm.documentType.trim()) {
      toast.error("Document type is required");
      return;
    }
    try {
      await api.post(`/admin/deliverymen/${selected.id}/documents`, {
        documentType: documentForm.documentType,
        documentNumber: documentForm.documentNumber || undefined,
        fileUrl: documentForm.fileUrl || undefined,
      });
      toast.success("Document added");
      setDocumentForm(blankDocument);
      await openControls(selected);
    } catch {
      toast.error("Failed to add document");
    }
  };

  const reviewDocument = async (documentId: string, status: "VERIFIED" | "REJECTED") => {
    if (!selected) return;
    try {
      await api.patch(`/admin/deliverymen/${selected.id}/documents/${documentId}`, { status });
      toast.success("Document updated");
      await openControls(selected);
    } catch {
      toast.error("Failed to update document");
    }
  };

  const saveVehicle = async () => {
    if (!selected || !vehicle.vehicleType.trim()) {
      toast.error("Vehicle type is required");
      return;
    }
    try {
      await api.put(`/admin/deliverymen/${selected.id}/vehicle`, vehicle);
      toast.success("Vehicle saved");
      await openControls(selected);
    } catch {
      toast.error("Failed to save vehicle");
    }
  };

  const saveZone = async () => {
    if (!selected) return;
    try {
      await api.patch(`/admin/deliverymen/${selected.id}/zone`, { zoneId: zoneId || null, isOnline: false });
      toast.success("Zone assignment saved");
    } catch {
      toast.error("Failed to save zone");
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Deliverymen" />
      <div className="p-6">
        <PageHeader
          title="Deliveryman Management"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Deliverymen" }]}
          actions={
            <Button size="sm" icon={<Plus size={16} />} onClick={() => setShowForm((v) => !v)}>
              Add Deliveryman
            </Button>
          }
        />

        {showForm && (
          <section className="mb-6 rounded-xl border border-border-light bg-surface-light p-5">
            <div className="grid gap-3 md:grid-cols-4">
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Email optional" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Password optional" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button size="sm" isLoading={saving} onClick={createDeliveryman}>Create</Button>
            </div>
          </section>
        )}

        <div className="mb-5 flex max-w-sm items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              className="w-full rounded-lg border border-border-light py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
              placeholder="Search deliverymen..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadDeliverymen()}
            />
          </div>
          <Button variant="outline" size="sm" onClick={loadDeliverymen}>Search</Button>
        </div>

        <div className="overflow-hidden rounded-xl border border-border-light bg-surface-light">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-light text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Deliveryman</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Documents</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {loading ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={6}>Loading deliverymen...</td></tr>
              ) : deliverymen.length === 0 ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={6}>No deliverymen found</td></tr>
              ) : deliverymen.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{item.name || "Name not added"}</p>
                    <p className="text-xs text-text-secondary">{item.phone}{item.email ? ` · ${item.email}` : ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={item.isActive ? "success" : "danger"}>{item.isActive ? "Active" : "Blocked"}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={item.isVerified ? "success" : "warning"}>{item.documentsStatus}</Badge>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {item.activeOrders} active · {item.totalOrders} total
                  </td>
                  <td className="px-4 py-3 text-xs text-text-secondary">{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button className="text-xs font-medium text-primary" onClick={() => updateStatus(item.id, { isVerified: !item.isVerified })}>
                        <Shield size={14} className="inline" /> {item.isVerified ? "Unverify" : "Verify"}
                      </button>
                      <button className={item.isActive ? "text-xs font-medium text-danger" : "text-xs font-medium text-green-600"} onClick={() => updateStatus(item.id, { isActive: !item.isActive })}>
                        {item.isActive ? <UserX size={14} className="inline" /> : <UserCheck size={14} className="inline" />} {item.isActive ? "Block" : "Activate"}
                      </button>
                      <button className="text-xs font-medium text-text-primary" onClick={() => openControls(item)}>
                        Controls
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selected && (
          <section className="mt-6 rounded-xl border border-border-light bg-surface-light p-5">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">{selected.name || selected.phone}</h2>
                <p className="text-sm text-text-secondary">Control app access, KYC, vehicle, and zone assignment.</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Close</Button>
            </div>

            {detailsLoading ? (
              <div className="rounded-lg border border-border-light bg-bg-light p-6 text-center text-sm text-text-secondary">Loading controls...</div>
            ) : (
              <div className="space-y-5">
                <div className="grid gap-3 rounded-lg border border-border-light bg-bg-light p-4 text-sm md:grid-cols-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-text-secondary">Name</p>
                    <p className="font-semibold text-text-primary">{selected.name || "Name not added"}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-text-secondary">Phone</p>
                    <p className="font-semibold text-text-primary">{selected.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-text-secondary">Email</p>
                    <p className="font-semibold text-text-primary">{selected.email || "Not provided"}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-text-secondary">Approval</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <Badge variant={selected.isActive ? "success" : "danger"}>{selected.isActive ? "Active" : "Blocked"}</Badge>
                      <Badge variant={selected.isVerified ? "success" : "warning"}>{selected.isVerified ? "Verified" : "Pending"}</Badge>
                    </div>
                  </div>
                </div>
                <div className="grid gap-5 xl:grid-cols-3">
                <div className="rounded-lg border border-border-light p-4">
                  <h3 className="mb-3 font-semibold">Documents / KYC</h3>
                  <div className="space-y-2">
                    {documents.length === 0 ? (
                      <p className="text-sm text-text-secondary">No documents added.</p>
                    ) : documents.map((doc) => (
                      <div key={doc.id} className="rounded-lg border border-border-light p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">{doc.documentType}</p>
                            <p className="text-xs text-text-secondary">{doc.documentNumber || doc.fileUrl || doc.note || "No details"}</p>
                            {doc.fileUrl && (
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex text-xs font-semibold text-primary hover:underline"
                              >
                                Open uploaded file
                              </a>
                            )}
                          </div>
                          <Badge variant={doc.status === "VERIFIED" ? "success" : doc.status === "REJECTED" ? "danger" : "warning"}>{doc.status}</Badge>
                        </div>
                        <div className="mt-2 flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => reviewDocument(doc.id, "VERIFIED")}>Verify</Button>
                          <Button variant="outline" size="sm" onClick={() => reviewDocument(doc.id, "REJECTED")}>Reject</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-2">
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Document type" value={documentForm.documentType} onChange={(e) => setDocumentForm({ ...documentForm, documentType: e.target.value })} />
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Document number" value={documentForm.documentNumber} onChange={(e) => setDocumentForm({ ...documentForm, documentNumber: e.target.value })} />
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="File URL" value={documentForm.fileUrl} onChange={(e) => setDocumentForm({ ...documentForm, fileUrl: e.target.value })} />
                    <Button size="sm" onClick={addDocument}>Add document</Button>
                  </div>
                </div>

                <div className="rounded-lg border border-border-light p-4">
                  <h3 className="mb-3 font-semibold">Vehicle</h3>
                  <div className="grid gap-2">
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Vehicle type" value={vehicle.vehicleType} onChange={(e) => setVehicle({ ...vehicle, vehicleType: e.target.value })} />
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Vehicle number" value={vehicle.vehicleNumber} onChange={(e) => setVehicle({ ...vehicle, vehicleNumber: e.target.value })} />
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="License number" value={vehicle.licenseNumber} onChange={(e) => setVehicle({ ...vehicle, licenseNumber: e.target.value })} />
                    <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Insurance number" value={vehicle.insuranceNumber} onChange={(e) => setVehicle({ ...vehicle, insuranceNumber: e.target.value })} />
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={vehicle.isActive} onChange={(e) => setVehicle({ ...vehicle, isActive: e.target.checked })} />
                      Vehicle active
                    </label>
                    <Button size="sm" onClick={saveVehicle}>Save vehicle</Button>
                  </div>
                </div>

                <div className="rounded-lg border border-border-light p-4">
                  <h3 className="mb-3 font-semibold">Zone and App Access</h3>
                  <div className="space-y-3">
                    <select className="w-full rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
                      <option value="">No zone assigned</option>
                      {zones.filter((zone) => zone.isActive).map((zone) => (
                        <option key={zone.id} value={zone.id}>{zone.name} · {zone.city}</option>
                      ))}
                    </select>
                    <Button size="sm" onClick={saveZone}>Save zone</Button>
                    <div className="rounded-lg bg-bg-light p-3 text-sm text-text-secondary">
                      Delivery app access is controlled by role DELIVERY_PARTNER plus Active and Verified status.
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => updateStatus(selected.id, { isVerified: true })}>Approve app access</Button>
                      <Button variant="outline" size="sm" onClick={() => updateStatus(selected.id, { isActive: false })}>Block app access</Button>
                    </div>
                  </div>
                </div>
              </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
