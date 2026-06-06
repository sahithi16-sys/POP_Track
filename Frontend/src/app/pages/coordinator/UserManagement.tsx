import { useCallback, useEffect, useState } from "react";
import { Search, Plus, Edit2, Trash2, UserCheck, UserX, Key } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "../../components/ui/dialog";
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
import { Label } from "../../components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import { toast } from "sonner";
import {
  listUsers,
  createUser,
  updateUser,
  activateUser,
  deactivateUser,
  resetUserPassword,
  type ApiUserRow,
} from "../../../services/users.service";
import { listDepartmentsActive } from "../../../services/departments.service";
import { getApiErrorMessage } from "../../../lib/apiError";

type UiUser = {
  id: string;
  name: string;
  email: string;
  userId: string;
  role: string;
  department: string;
  phone: string;
  status: "Active" | "Inactive";
};

function mapUser(u: ApiUserRow): UiUser {
  const role = u.role || "";
  const idStr = u._id?.toString?.() ?? String(u._id);
  const userId =
    role === "POP" ? (u.popId || u.email) : u.employeeId || u.email || idStr;
  return {
    id: idStr,
    name: u.name,
    email: u.email || "",
    userId,
    role,
    department: u.department || "",
    phone: u.phone || "",
    status: u.status === "INACTIVE" ? "Inactive" : "Active",
  };
}

function normalizePhone(s: string) {
  return s.replace(/\s/g, "");
}

export default function UserManagement() {
  const [users, setUsers] = useState<UiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departments, setDepartments] = useState<string[]>([]);

  const [addEditOpen, setAddEditOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [credentialsDialogOpen, setCredentialsDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UiUser | null>(null);
  const [userToDeactivate, setUserToDeactivate] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "POP",
    department: "",
    phone: "",
    employeeId: "",
  });

  const [generatedCredentials, setGeneratedCredentials] = useState({
    userId: "",
    password: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, depts] = await Promise.all([
        listUsers({ limit: 100, sortOrder: "desc" }),
        listDepartmentsActive(),
      ]);
      setUsers(res.items.map(mapUser));
      setDepartments(depts.map((d) => d.name));
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.userId.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesDepartment =
      departmentFilter === "all" || user.department === departmentFilter;
    const matchesStatus = statusFilter === "all" || user.status === statusFilter;
    return matchesSearch && matchesRole && matchesDepartment && matchesStatus;
  });

  const handleAddUser = () => {
    setIsEditing(false);
    setFormData({
      name: "",
      email: "",
      role: "POP",
      department: "",
      phone: "",
      employeeId: "",
    });
    setAddEditOpen(true);
  };

  const handleEditUser = (user: UiUser) => {
    setIsEditing(true);
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      phone: user.phone,
      employeeId: user.role === "POP" ? "" : user.userId,
    });
    setAddEditOpen(true);
  };

  const handleSaveUser = async () => {
    if (!formData.name.trim() || !formData.department || !formData.phone.trim()) {
      toast.error("Please fill required fields.");
      return;
    }
    const phone = normalizePhone(formData.phone);
    if (isEditing && selectedUser) {
      try {
        await updateUser(selectedUser.id, {
          name: formData.name.trim(),
          department: formData.department,
          phone,
        });
        toast.success("User updated.");
        setAddEditOpen(false);
        await load();
      } catch (e) {
        toast.error(getApiErrorMessage(e, "Update failed"));
      }
      return;
    }

    const role = formData.role;
    if ((role === "HOD" || role === "COORDINATOR") && !formData.employeeId.trim()) {
      toast.error("Employee ID is required for HOD and Coordinator.");
      return;
    }

    try {
      const res = await createUser({
        name: formData.name.trim(),
        email: formData.email.trim() || undefined,
        role,
        department: formData.department,
        phone,
        employeeId:
          role === "POP" ? undefined : formData.employeeId.trim() || undefined,
      });
      setGeneratedCredentials({
        userId: res.credentials.identifier,
        password: res.credentials.password,
      });
      setAddEditOpen(false);
      setCredentialsDialogOpen(true);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not create user"));
    }
  };

  const handleToggleStatus = async (id: string, currentlyActive: boolean) => {
    try {
      if (currentlyActive) await deactivateUser(id);
      else await activateUser(id);
      toast.success(currentlyActive ? "User deactivated." : "User activated.");
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Status change failed"));
    }
  };

  const confirmDeactivate = async () => {
    if (!userToDeactivate) return;
    try {
      await deactivateUser(userToDeactivate);
      toast.success("User deactivated.");
      setDeleteDialogOpen(false);
      setUserToDeactivate(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed"));
    }
  };

  const handleResetPassword = async (id: string) => {
    try {
      const pwd = await resetUserPassword(id);
      setGeneratedCredentials({ userId: "", password: pwd });
      setCredentialsDialogOpen(true);
      toast.success("New password generated.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Reset failed"));
    }
  };

  const copyCredentials = () => {
    const text = generatedCredentials.userId
      ? `Login: ${generatedCredentials.userId}\nPassword: ${generatedCredentials.password}`
      : `New password: ${generatedCredentials.password}`;
    void navigator.clipboard.writeText(text);
    toast.success("Copied");
  };

  const getRoleBadge = (role: string) => {
    if (role === "POP") {
      return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">POP</Badge>;
    }
    if (role === "HOD") {
      return <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100">HOD</Badge>;
    }
    return (
      <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">Coordinator</Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === "Active") {
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge>;
    }
    return <Badge className="bg-gray-100 text-gray-700 hover:bg-gray-100">Inactive</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">User Management</h1>
        <Button onClick={handleAddUser} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="All Roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="POP">POP</SelectItem>
            <SelectItem value="HOD">HOD</SelectItem>
            <SelectItem value="COORDINATOR">Coordinator</SelectItem>
          </SelectContent>
        </Select>
        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Profile</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email / ID</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <Avatar className="h-10 w-10">
                        <AvatarImage src="" alt={user.name} />
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {user.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="text-sm text-gray-900">{user.email}</p>
                        <p className="text-xs text-gray-500">{user.userId}</p>
                      </div>
                    </TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell className="text-gray-600">{user.department}</TableCell>
                    <TableCell>{getStatusBadge(user.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditUser(user)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResetPassword(user.id)}
                          title="Generate new password"
                        >
                          <Key className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleStatus(user.id, user.status === "Active")}
                        >
                          {user.status === "Active" ? (
                            <UserX className="w-4 h-4 text-orange-600" />
                          ) : (
                            <UserCheck className="w-4 h-4 text-green-600" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setUserToDeactivate(user.id);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No users found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={addEditOpen} onOpenChange={setAddEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit User" : "Add New User"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                  disabled={isEditing}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="POP">Professor of Practice (POP)</SelectItem>
                    <SelectItem value="HOD">Head of Department (HOD)</SelectItem>
                    <SelectItem value="COORDINATOR">Coordinator</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department *</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value) => setFormData({ ...formData, department: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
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
                <Label htmlFor="email">
                  Email {formData.role === "POP" ? "(optional for POP)" : "*"}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="user@vnrvjiet.in"
                  disabled={isEditing}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+919876543210"
                />
              </div>

              {!isEditing && (formData.role === "HOD" || formData.role === "COORDINATOR") && (
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="emp">Employee ID *</Label>
                  <Input
                    id="emp"
                    value={formData.employeeId}
                    onChange={(e) =>
                      setFormData({ ...formData, employeeId: e.target.value })
                    }
                    placeholder="e.g. HOD001"
                  />
                </div>
              )}

              {!isEditing && (
                <div className="col-span-2 p-3 bg-blue-50 rounded-lg text-sm text-blue-900">
                  Password is auto-generated by the server. You will see it once after creation.
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveUser} className="bg-blue-600 hover:bg-blue-700">
              {isEditing ? "Update User" : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={credentialsDialogOpen} onOpenChange={setCredentialsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Credentials</DialogTitle>
            <DialogDescription>
              Copy and share securely. For reset-password, only the new password is shown.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg space-y-3">
              {generatedCredentials.userId ? (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Login identifier</p>
                  <p className="font-mono font-semibold text-gray-900">
                    {generatedCredentials.userId}
                  </p>
                </div>
              ) : null}
              <div>
                <p className="text-sm text-gray-500 mb-1">Password</p>
                <p className="font-mono font-semibold text-gray-900">
                  {generatedCredentials.password}
                </p>
              </div>
            </div>
            <Button onClick={copyCredentials} className="w-full" variant="outline">
              <Key className="w-4 h-4 mr-2" />
              Copy
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setCredentialsDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate user?</AlertDialogTitle>
            <AlertDialogDescription>
              This will disable their account. They cannot sign in until reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setUserToDeactivate(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeactivate}
              className="bg-red-600 hover:bg-red-700"
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
