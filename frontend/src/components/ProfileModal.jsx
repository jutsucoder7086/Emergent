import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Edit2, Save, X, User, Mail, Briefcase, Phone, MapPin, Calendar } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const createAxiosInstance = () => {
  const token = localStorage.getItem("token");
  return axios.create({
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const PROFILE_IMAGES = {
  male: "https://images.unsplash.com/photo-1736939615657-590b2dce72cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxhbmltZSUyMG1hbGUlMjBwcm9maWxlJTIwcGljdHVyZSUyMHByb2Zlc3Npb25hbHxlbnwwfHx8fDE3Njg4MjkzNTZ8MA&ixlib=rb-4.1.0&q=85",
  female: "https://images.unsplash.com/photo-1726643939988-22f4e42c4f1f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDJ8MHwxfHNlYXJjaHwxfHxhbmltZSUyMGZlbWFsZSUyMHByb2ZpbGUlMjBwaWN0dXJlJTIwcHJvZmVzc2lvbmFsfGVufDB8fHx8MTc2ODgyOTM2M3ww&ixlib=rb-4.1.0&q=85",
  other: "https://images.unsplash.com/photo-1736939615657-590b2dce72cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxhbmltZSUyMG1hbGUlMjBwcm9maWxlJTIwcGljdHVyZSUyMHByb2Zlc3Npb25hbHxlbnwwfHx8fDE3Njg4MjkzNTZ8MA&ixlib=rb-4.1.0&q=85"
};

export default function ProfileModal({ open, onClose, onProfileUpdate }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    gender: "male",
    dob: "",
    occupation: "",
    phone: "",
    address: "",
  });

  useEffect(() => {
    if (open) {
      fetchProfile();
    }
  }, [open]);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const api = createAxiosInstance();
      const response = await api.get(`${API}/auth/me`);
      setProfileData({
        name: response.data.name || "",
        email: response.data.email || "",
        gender: response.data.gender || "male",
        dob: response.data.dob || "",
        occupation: response.data.occupation || "",
        phone: response.data.phone || "",
        address: response.data.address || "",
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to load profile");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const api = createAxiosInstance();
      const updateData = {
        name: profileData.name,
        gender: profileData.gender,
        dob: profileData.dob || null,
        occupation: profileData.occupation || null,
        phone: profileData.phone || null,
        address: profileData.address || null,
      };

      await api.put(`${API}/auth/profile`, updateData);
      
      // Update localStorage
      const user = JSON.parse(localStorage.getItem("user"));
      user.name = profileData.name;
      localStorage.setItem("user", JSON.stringify(user));

      toast.success("Profile updated successfully!");
      setIsEditing(false);
      if (onProfileUpdate) onProfileUpdate();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsEditing(false);
    onClose();
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="bg-[#18181b] border-[#27272a] text-[#fafafa] max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-hide">
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Loading profile...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#18181b] border-[#27272a] text-[#fafafa] max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-hide" data-testid="profile-modal">
        <div className="relative">
          {/* Close Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="absolute right-0 top-0 hover:bg-white/5"
            data-testid="close-profile-button"
          >
            <X className="w-5 h-5" />
          </Button>

          {/* Profile Header - View Mode */}
          {!isEditing ? (
            <div className="flex flex-col items-center pt-6 pb-8">
              {/* Profile Picture */}
              <div className="relative mb-6">
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-[#10b981] shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <img
                    src={PROFILE_IMAGES[profileData.gender]}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Name and Email */}
              <h2 className="text-3xl font-bold tracking-tight mb-2">{profileData.name}</h2>
              <p className="text-muted-foreground mb-6">{profileData.email}</p>

              {/* Details Grid */}
              <div className="w-full space-y-4 px-8">
                {profileData.occupation && (
                  <div className="flex items-center gap-3 p-4 bg-[#27272a]/30 rounded-lg">
                    <Briefcase className="w-5 h-5 text-[#10b981]" />
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Occupation</p>
                      <p className="text-base">{profileData.occupation}</p>
                    </div>
                  </div>
                )}

                {profileData.dob && (
                  <div className="flex items-center gap-3 p-4 bg-[#27272a]/30 rounded-lg">
                    <Calendar className="w-5 h-5 text-[#10b981]" />
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Date of Birth</p>
                      <p className="text-base">{new Date(profileData.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    </div>
                  </div>
                )}

                {profileData.phone && (
                  <div className="flex items-center gap-3 p-4 bg-[#27272a]/30 rounded-lg">
                    <Phone className="w-5 h-5 text-[#10b981]" />
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Phone</p>
                      <p className="text-base">{profileData.phone}</p>
                    </div>
                  </div>
                )}

                {profileData.address && (
                  <div className="flex items-center gap-3 p-4 bg-[#27272a]/30 rounded-lg">
                    <MapPin className="w-5 h-5 text-[#10b981]" />
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Address</p>
                      <p className="text-base">{profileData.address}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Edit Button */}
              <Button
                onClick={() => setIsEditing(true)}
                className="mt-8 bg-[#10b981] hover:bg-[#059669] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all"
                data-testid="edit-profile-button"
              >
                <Edit2 className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </div>
          ) : (
            /* Edit Mode */
            <div className="py-6 px-4">
              <h2 className="text-2xl font-bold tracking-tight mb-6 text-center">Edit Profile</h2>

              <div className="space-y-4">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50"
                    data-testid="edit-name-input"
                  />
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <Label htmlFor="gender" className="text-sm text-muted-foreground uppercase tracking-wider">
                    Gender
                  </Label>
                  <Select
                    value={profileData.gender}
                    onValueChange={(value) => setProfileData({ ...profileData, gender: value })}
                  >
                    <SelectTrigger className="bg-[#27272a]/50 border-white/10" data-testid="gender-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#18181b] border-[#27272a]">
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Date of Birth */}
                <div className="space-y-2">
                  <Label htmlFor="dob" className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Date of Birth
                  </Label>
                  <Input
                    id="dob"
                    type="date"
                    value={profileData.dob}
                    onChange={(e) => setProfileData({ ...profileData, dob: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50"
                    data-testid="edit-dob-input"
                  />
                </div>

                {/* Occupation */}
                <div className="space-y-2">
                  <Label htmlFor="occupation" className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    Occupation
                  </Label>
                  <Input
                    id="occupation"
                    type="text"
                    value={profileData.occupation}
                    onChange={(e) => setProfileData({ ...profileData, occupation: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50"
                    placeholder="e.g., Software Engineer"
                    data-testid="edit-occupation-input"
                  />
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50"
                    placeholder="+91 9876543210"
                    data-testid="edit-phone-input"
                  />
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Address
                  </Label>
                  <Textarea
                    id="address"
                    value={profileData.address}
                    onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 resize-none"
                    placeholder="Enter your address"
                    rows={3}
                    data-testid="edit-address-input"
                  />
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => setIsEditing(false)}
                    variant="outline"
                    className="flex-1 border-white/10 hover:bg-white/5"
                    data-testid="cancel-edit-button"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 bg-[#10b981] hover:bg-[#059669] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all"
                    data-testid="save-profile-button"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
