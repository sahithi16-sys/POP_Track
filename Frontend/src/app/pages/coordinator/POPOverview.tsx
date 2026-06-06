import { useEffect, useState, useCallback } from "react";
import { Search, Plus, Trash2, Eye } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../components/ui/alert-dialog";
import { toast } from "sonner";
import {
  listPOPs,
  createUser,
  deactivateUser,
  type ApiPopSummary,
} from "../../../services/users.service";
import { listDepartmentsActive } from "../../../services/departments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

export default function POPOverview() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPOP, setSelectedPOP] = useState<ApiPopSummary | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const [pops, setPops] = useState<ApiPopSummary[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [newPOP, setNewPOP] = useState({
    name: "",
    department: "",
    email: "",
    phone: "",
  });

  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [newCreds, setNewCreds] = useState({ identifier: "", password: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [popList, deptList] = await Promise.all([listPOPs(), listDepartmentsActive()]);
      setPops(popList);
      setDepartments(deptList.map((d) => d.name));
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load POPs"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredPOPs = pops.filter((pop) =>
    pop.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const normalizePhone = (s: string) => s.replace(/\s/g, "");

  const handleAddPOP = async () => {
    if (!newPOP.name.trim() || !newPOP.department || !newPOP.phone.trim()) {
      toast.error("Name, department, and phone are required.");
      return;
    }
    try {
      const phone = normalizePhone(newPOP.phone);
      const res = await createUser({
        name: newPOP.name.trim(),
        email: newPOP.email.trim() || undefined,
        role: "POP",
        department: newPOP.department,
        phone,
      });
      setNewCreds({
        identifier: res.credentials.identifier,
        password: res.credentials.password,
      });
      setCredentialsOpen(true);
      setIsAddDialogOpen(false);
      setNewPOP({ name: "", department: "", email: "", phone: "" });
      toast.success("POP user created.");
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not create POP"));
    }
  };

  const confirmDeactivate = async () => {
    if (!deactivateId) return;
    try {
      await deactivateUser(deactivateId);
      toast.success("POP user deactivated.");
      setDeactivateId(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not deactivate"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">POP Overview</h1>
          <p className="text-gray-500 mt-1">Active Professors of Practice</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Add New POP
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New POP</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  placeholder="Dr. John Doe"
                  value={newPOP.name}
                  onChange={(e) => setNewPOP({ ...newPOP, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Department *</Label>
                <Select
                  value={newPOP.department}
                  onValueChange={(value) => setNewPOP({ ...newPOP, department: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email (optional)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Auto-generated if empty"
                  value={newPOP.email}
                  onChange={(e) => setNewPOP({ ...newPOP, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  placeholder="+919876543210"
                  value={newPOP.phone}
                  onChange={(e) => setNewPOP({ ...newPOP, phone: e.target.value })}
                />
                <p className="text-xs text-gray-500">Use format +91… (no spaces) for best results.</p>
              </div>
              <Button onClick={handleAddPOP} className="w-full bg-blue-600 hover:bg-blue-700">
                Create POP user
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={credentialsOpen} onOpenChange={setCredentialsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Credentials (copy now)</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 font-mono text-sm">
            <p>
              <span className="text-gray-500">Login ID:</span> {newCreds.identifier}
            </p>
            <p>
              <span className="text-gray-500">Password:</span> {newCreds.password}
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              void navigator.clipboard.writeText(
                `Login: ${newCreds.identifier}\nPassword: ${newCreds.password}`
              );
              toast.success("Copied");
            }}
          >
            Copy
          </Button>
        </DialogContent>
      </Dialog>

      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search by POP name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Profile</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>POP ID</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPOPs.map((pop) => (
                    <TableRow key={pop._id}>
                      <TableCell>
                        <Avatar>
                          <AvatarImage src="" alt={pop.name} />
                          <AvatarFallback className="bg-blue-100 text-blue-600">
                            {pop.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-medium">{pop.name}</TableCell>
                      <TableCell>{pop.popId}</TableCell>
                      <TableCell>{pop.department}</TableCell>
                      <TableCell>{pop.phone || "—"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedPOP(pop)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>POP Details</DialogTitle>
                              </DialogHeader>
                              {selectedPOP && (
                                <div className="space-y-3 text-sm">
                                  <p>
                                    <span className="text-gray-500">Name:</span>{" "}
                                    {selectedPOP.name}
                                  </p>
                                  <p>
                                    <span className="text-gray-500">POP ID:</span>{" "}
                                    {selectedPOP.popId}
                                  </p>
                                  <p>
                                    <span className="text-gray-500">Department:</span>{" "}
                                    {selectedPOP.department}
                                  </p>
                                  <p>
                                    <span className="text-gray-500">Phone:</span>{" "}
                                    {selectedPOP.phone || "—"}
                                  </p>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeactivateId(pop._id)}
                            title="Deactivate user"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!deactivateId} onOpenChange={() => setDeactivateId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate this POP user?</AlertDialogTitle>
            <AlertDialogDescription>
              They will no longer be able to sign in. You can reactivate from User Management if
              needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeactivate}>Deactivate</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
