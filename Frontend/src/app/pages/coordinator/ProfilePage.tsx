import { useEffect, useState, useCallback, type ChangeEvent } from "react";
import { Mail, Phone, Building2, IdCard, Edit2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { toast } from "sonner";
import {
  getProfile,
  getMyProfileImageDataUrl,
  updateProfile,
  uploadProfileImage,
  PROFILE_IMAGE_CHANGED_EVENT,
} from "../../../services/profile.service";
import type { ProfileUser } from "../../../services/profile.service";
import { getApiErrorMessage } from "../../../lib/apiError";
import {
  getAccessToken,
  getAuthUser,
  getRefreshToken,
  setSession,
} from "../../../lib/authStorage";

function normalizePhone(s: string) {
  return s.replace(/\s/g, "");
}

export default function ProfilePage() {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    designation: "",
    imageDataUrl: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, imgUrl] = await Promise.all([getProfile(), getMyProfileImageDataUrl()]);
      setProfile(p);
      setAvatarDataUrl(imgUrl);
      setEditForm({
        name: p.name,
        phone: p.phone || "",
        designation: p.designation || "",
        imageDataUrl: "",
      });
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Failed to load profile"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm((f) => ({ ...f, imageDataUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    const phone = normalizePhone(editForm.phone);
    const uploadedNewImage = Boolean(editForm.imageDataUrl);
    try {
      const nameChanged = editForm.name.trim() !== profile.name;
      const phoneChanged = phone !== normalizePhone(profile.phone || "");
      const desigChanged =
        (editForm.designation.trim() || "") !== (profile.designation || "");
      if (!nameChanged && !phoneChanged && !desigChanged && !editForm.imageDataUrl) {
        toast.message("No changes to save.");
        return;
      }
      if (nameChanged || phoneChanged || desigChanged) {
        await updateProfile({
          ...(nameChanged ? { name: editForm.name.trim() } : {}),
          ...(phoneChanged ? { phone: phone || undefined } : {}),
          ...(desigChanged
            ? { designation: editForm.designation.trim() || null }
            : {}),
        });
      }
      if (editForm.imageDataUrl) {
        await uploadProfileImage(editForm.imageDataUrl);
      }
      if (uploadedNewImage) {
        window.dispatchEvent(new Event(PROFILE_IMAGE_CHANGED_EVENT));
      }
      toast.success("Profile updated.");
      setIsEditDialogOpen(false);
      await load();

      const auth = getAuthUser();
      const at = getAccessToken();
      const rt = getRefreshToken();
      if (auth && at && rt) {
        setSession(
          { accessToken: at, refreshToken: rt },
          { ...auth, name: editForm.name.trim(), phone: phone || auth.phone }
        );
      }
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Update failed"));
    }
  };

  if (loading || !profile) {
    return (
      <div className="max-w-4xl">
        <p className="text-gray-500">Loading profile…</p>
      </div>
    );
  }

  const empId = profile.employeeId || "—";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
          <p className="text-gray-500 mt-1">Manage your account information</p>
        </div>
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <Button
            type="button"
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => {
              setEditForm({
                name: profile.name,
                phone: profile.phone || "",
                designation: profile.designation || "",
                imageDataUrl: "",
              });
              setIsEditDialogOpen(true);
            }}
          >
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Profile</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input
                  id="edit-phone"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="+919876543210"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-designation">Designation</Label>
                <Input
                  id="edit-designation"
                  value={editForm.designation}
                  onChange={(e) =>
                    setEditForm({ ...editForm, designation: e.target.value })
                  }
                />
              </div>
              <p className="text-xs text-gray-500">Email cannot be changed here.</p>
              <div className="space-y-2">
                <Label htmlFor="edit-image">Profile image</Label>
                <Input
                  id="edit-image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                />
                {editForm.imageDataUrl ? (
                  <img
                    src={editForm.imageDataUrl}
                    alt=""
                    className="h-20 w-20 rounded-full object-cover border border-gray-200"
                  />
                ) : null}
              </div>
              <Button
                onClick={handleSaveProfile}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <Avatar className="w-24 h-24">
                <AvatarImage src={avatarDataUrl ?? undefined} alt={profile.name} />
                <AvatarFallback className="bg-blue-100 text-blue-600 text-2xl">
                  {profile.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="text-center sm:text-left">
                <h2 className="text-2xl font-bold text-gray-900">{profile.name}</h2>
                <p className="text-gray-500">{profile.department}</p>
                <p className="text-sm text-gray-400 mt-1">Coordinator</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <IdCard className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-500 mb-1">Employee ID</p>
                  <p className="font-medium text-gray-900">{empId}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 bg-purple-50 rounded-lg">
                  <Building2 className="w-5 h-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-500 mb-1">Department</p>
                  <p className="font-medium text-gray-900">{profile.department}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 bg-green-50 rounded-lg">
                  <Mail className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-500 mb-1">Email Address</p>
                  <p className="font-medium text-gray-900">{profile.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <Phone className="w-5 h-5 text-yellow-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-500 mb-1">Phone Number</p>
                  <p className="font-medium text-gray-900">{profile.phone || "—"}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500">
            Change password and recovery flows can be wired to{" "}
            <code className="text-xs bg-gray-100 px-1 rounded">/auth/change-password</code> in a
            later pass.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
