import { useState, useEffect, useRef } from "react";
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
import { Edit2, Save, User, Mail, Briefcase, Phone, MapPin, Calendar, Camera } from "lucide-react";
import { toast } from "sonner";
import ImageCropModal from "./ImageCropModal";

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
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const fileInputRef = useRef(null);
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    gender: "male",
    profile_picture: null,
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
        profile_picture: response.data.profile_picture || null,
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

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size should be less than 5MB");
        return;
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file");
        return;
      }

      // Convert to base64 and open crop modal
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result);
        setIsCropModalOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = async (croppedImage) => {
    setProfileData({ ...profileData, profile_picture: croppedImage });
    // Auto-save profile picture
    await saveProfilePicture(croppedImage);
  };

  const saveProfilePicture = async (imageData) => {
    try {
      const api = createAxiosInstance();
      await api.put(`${API}/auth/profile`, {
        profile_picture: imageData
      });
      toast.success("Profile picture updated!");
      if (onProfileUpdate) onProfileUpdate();
    } catch (error) {
      console.error("Error updating profile picture:", error);
      toast.error("Failed to update profile picture");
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
          {/* Profile Header - View Mode */}
          {!isEditing ? (
            <div className="flex flex-col items-center pt-4 pb-6">
              {/* Profile Picture */}
              <div className="relative mb-4">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#10b981] shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <img
                    src={profileData.profile_picture || PROFILE_IMAGES[profileData.gender]}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Edit Profile Picture Button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#10b981] hover:bg-[#059669] border-2 border-[#18181b] flex items-center justify-center cursor-pointer transition-all shadow-lg"
                  data-testid="edit-picture-button"
                >
                  <Camera className="w-4 h-4 text-white" />
                </button>
                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProfilePictureChange}
                  className="hidden"
                  data-testid="picture-input"
                />
              </div>

              {/* Name and Email */}
              <h2 className="text-2xl font-bold tracking-tight mb-1">{profileData.name}</h2>
              <p className="text-sm text-muted-foreground mb-6">{profileData.email}</p>

              {/* Details in Two Columns */}
              <div className="w-full grid grid-cols-2 gap-x-8 gap-y-3 px-8">
                {/* Left Column */}
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Gender</p>
                    <p className="text-sm text-[#fafafa] capitalize">{profileData.gender}</p>
                  </div>
                  
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Date of Birth</p>
                    <p className="text-sm text-[#fafafa]">
                      {profileData.dob 
                        ? new Date(profileData.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                        : 'Not provided'}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Phone</p>
                    <p className="text-sm text-[#fafafa]">{profileData.phone || 'Not provided'}</p>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Occupation</p>
                    <p className="text-sm text-[#fafafa]">{profileData.occupation || 'Not provided'}</p>
                  </div>
                  
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Address</p>
                    <p className="text-sm text-[#fafafa] leading-relaxed">
                      {profileData.address || 'Not provided'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Edit Button */}
              <Button
                onClick={() => setIsEditing(true)}
                className="mt-6 bg-[#10b981] hover:bg-[#059669] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all"
                data-testid="edit-profile-button"
              >
                <Edit2 className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </div>
          ) : (
            /* Edit Mode */
            <div className="py-4 px-4">
              <h2 className="text-xl font-bold tracking-tight mb-4 text-center">Edit Profile</h2>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                {/* Name - Full Width */}
                <div className="col-span-2 space-y-1">
                  <Label htmlFor="name" className="text-xs text-muted-foreground uppercase tracking-wider">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 h-9"
                    data-testid="edit-name-input"
                  />
                </div>

                {/* Gender */}
                <div className="space-y-1">
                  <Label htmlFor="gender" className="text-xs text-muted-foreground uppercase tracking-wider">
                    Gender
                  </Label>
                  <Select
                    value={profileData.gender}
                    onValueChange={(value) => setProfileData({ ...profileData, gender: value })}
                  >
                    <SelectTrigger className="bg-[#27272a]/50 border-white/10 h-9" data-testid="gender-select">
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
                <div className="space-y-1">
                  <Label htmlFor="dob" className="text-xs text-muted-foreground uppercase tracking-wider">
                    Date of Birth
                  </Label>
                  <Input
                    id="dob"
                    type="date"
                    value={profileData.dob}
                    onChange={(e) => setProfileData({ ...profileData, dob: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 h-9"
                    data-testid="edit-dob-input"
                  />
                </div>

                {/* Occupation */}
                <div className="space-y-1">
                  <Label htmlFor="occupation" className="text-xs text-muted-foreground uppercase tracking-wider">
                    Occupation
                  </Label>
                  <Input
                    id="occupation"
                    type="text"
                    value={profileData.occupation}
                    onChange={(e) => setProfileData({ ...profileData, occupation: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 h-9"
                    placeholder="e.g., Software Engineer"
                    data-testid="edit-occupation-input"
                  />
                </div>

                {/* Phone */}
                <div className="space-y-1">
                  <Label htmlFor="phone" className="text-xs text-muted-foreground uppercase tracking-wider">
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 h-9"
                    placeholder="+91 9876543210"
                    data-testid="edit-phone-input"
                  />
                </div>

                {/* Address - Full Width */}
                <div className="col-span-2 space-y-1">
                  <Label htmlFor="address" className="text-xs text-muted-foreground uppercase tracking-wider">
                    Address
                  </Label>
                  <Textarea
                    id="address"
                    value={profileData.address}
                    onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                    className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 resize-none"
                    placeholder="Enter your address"
                    rows={2}
                    data-testid="edit-address-input"
                  />
                </div>

                {/* Buttons - Full Width */}
                <div className="col-span-2 flex gap-3 pt-2">
                  <Button
                    onClick={() => setIsEditing(false)}
                    variant="outline"
                    className="flex-1 border-white/10 hover:bg-white/5 h-9"
                    data-testid="cancel-edit-button"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 bg-[#10b981] hover:bg-[#059669] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all h-9"
                    data-testid="save-profile-button"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>

      {/* Image Crop Modal */}
      <ImageCropModal
        open={isCropModalOpen}
        image={selectedImage}
        onClose={() => setIsCropModalOpen(false)}
        onCropComplete={handleCropComplete}
      />
    </Dialog>
  );
}
