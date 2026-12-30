import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useLanguage } from "../i18n";
import MembershipCardComponent from "../components/MembershipCardComponent";
import areaData from "../data/area.json";
import districts from "../data/districts.json";
import profileHeaderImg from "../assets/profile_header_2.png";

// ==========================================
// Backend se aane wale raw slug values
// (jaise "ward_30") ko readable text me badalta hai.
// ==========================================
function formatLabel(value) {
  if (value === null || value === undefined) return "";

  return String(value)
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-zA-Z]/g, (char) => char.toUpperCase());
}

function getDistrictNode(districtId) {
  return areaData?.districts?.[districtId];
}

function getDistrictName(districtId) {
  const found = districts.find((d) => d.id === districtId);
  return found?.name || formatLabel(districtId);
}

function getBlockName(districtId, blockId) {
  const block = getDistrictNode(districtId)?.rural?.blocks?.find(
    (b) => b.id === blockId
  );
  return block?.name || formatLabel(blockId);
}

function getPanchayat(districtId, panchayatId) {
  return getDistrictNode(districtId)?.rural?.panchayats?.find(
    (p) => p.id === panchayatId
  );
}

function getLocalBody(districtId, localBodyId) {
  return getDistrictNode(districtId)?.urban?.local_bodies?.find(
    (l) => l.id === localBodyId
  );
}

function getWardName(districtId, areaType, panchayatId, localBodyId, wardId) {
  if (!wardId) return "";

  const parent =
    areaType === "urban"
      ? getLocalBody(districtId, localBodyId)
      : getPanchayat(districtId, panchayatId);

  const ward = parent?.wards?.find((w) => w.id === wardId);
  return ward?.name || formatLabel(wardId);
}

// ==========================================
// "+919570452929" -> "+91 95704 52929"
// ==========================================
function formatPhone(phone) {
  if (!phone) return "";

  const match = String(phone).match(/^(\+\d{1,3})(\d{5})(\d{5})$/);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : phone;
}

// ==========================================
// Two-tone (saffron/green) pennant accent,
// flanking the "जनसुराज" wordmark.
// ==========================================
function FlagPennant({ direction = "left" }) {
  const clipPath =
    direction === "left"
      ? "polygon(100% 0, 0% 50%, 100% 100%)"
      : "polygon(0 0, 100% 50%, 0 100%)";

  return (
    <span
      className="inline-block h-4 w-6 shrink-0 sm:h-5 sm:w-7"
      style={{
        background: "linear-gradient(to bottom, #F97316 50%, #16A34A 50%)",
        clipPath,
      }}
      aria-hidden="true"
    />
  );
}

// ==========================================
// EDIT FORM OPTIONS (Join.jsx ke sath consistent)
// ==========================================
const EDUCATION_OPTIONS = [
  "Below Matric",
  "Matric Pass",
  "12th Pass",
  "Diploma / ITI",
  "Graduate",
  "Post Graduate / Masters",
  "Other",
];

const PROFESSION_OPTIONS = [
  "Farmer / Agriculture",
  "Agricultural Labourer",
  "Student",
  "Teacher / Professor",
  "Government Employee",
  "Private Employee",
  "Business / Entrepreneur",
  "Shopkeeper / Trader",
  "Self Employed",
  "Doctor / Healthcare",
  "Engineer / IT Professional",
  "Lawyer / Legal Professional",
  "Construction / Skilled Worker",
  "Driver / Transport",
  "Homemaker",
  "Retired",
  "Daily Wage Worker",
  "Social Worker",
  "Journalist / Media",
  "Other",
];

const SKILL_OPTIONS = [
  "शिक्षण एवं प्रशिक्षण",
  "कृषि",
  "पशुपालन",
  "स्वास्थ्य सेवा",
  "आईटी एवं तकनीक",
  "कानूनी जानकारी",
  "लेखा एवं वित्त",
  "सामाजिक कार्य",
  "जनसंपर्क",
  "भाषण एवं वक्तृत्व",
  "लेखन",
  "फोटोग्राफी",
  "वीडियो निर्माण",
  "सोशल मीडिया",
  "कार्यक्रम प्रबंधन",
  "युवा कार्य",
  "महिला एवं सामुदायिक कार्य",
  "आपदा राहत",
  "अनुसंधान एवं डेटा",
  "व्यवसाय एवं उद्यमिता",
  "अन्य",
];

// ==========================================
// SMALL INFO CARD
// ==========================================
function InfoCard({ icon, title, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
        <span>{icon}</span> {title}
      </p>
      <p className="mt-1.5 text-base font-medium text-slate-900">
        {value || "—"}
      </p>
    </div>
  );
}

export default function Profile() {
  const { t } = useLanguage();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [photoError, setPhotoError] = useState("");

  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  // ==========================================
  // FETCH PROFILE
  // ==========================================
  const fetchProfile = async () => {
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL;

      if (!backendUrl) {
        setError("Backend URL is not configured.");
        return;
      }

      // HttpOnly cookie automatically send hogi
      const response = await axios.get(`${backendUrl}/api/members/me`, {
        withCredentials: true,
      });

      if (response.data?.success) {
        setUser(response.data.member);
      } else {
        setError(response.data?.message || "Failed to load profile.");
      }
    } catch (error) {
      console.error(
        "Profile fetch error:",
        error.response?.data || error.message
      );

      if (error.response?.status === 401) {
        setError("Please login first.");
        return;
      }

      setError(error.response?.data?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // ==========================================
  // EDIT MODE
  // ==========================================
  function startEditing() {
    setEditForm({
      firstName: user.firstName || "",
      middleName: user.middleName || "",
      lastName: user.lastName || "",
      education: user.education || "",
      profession: user.profession || "",
      skills: Array.isArray(user.skills) ? [...user.skills] : [],
      photo: user.photo || "",
    });
    setSaveError("");
    setPhotoError("");
    setSaveSuccess(false);
    setSelectedPhoto(null);
    setPhotoPreview(user.photo || "");
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setEditForm(null);
    setSaveError("");
    setPhotoError("");
  }

  function updateField(field, value) {
    setEditForm((f) => ({ ...f, [field]: value }));
  }

  // ==========================================
  // PROFILE PHOTO — resize + compress before upload
  // ==========================================
  function compressImage(file, maxWidth = 1200, quality = 0.75) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (event) => {
        const img = new Image();

        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Image processing failed"));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };

        img.onerror = () => reject(new Error("Invalid image"));
        img.src = event.target.result;
      };

      reader.onerror = () => reject(new Error("Unable to read image"));
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const MAX_SIZE = 5 * 1024 * 1024;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError(t("Please upload only JPG, PNG or WEBP images."));
      e.target.value = "";
      return;
    }

    if (file.size > MAX_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      setPhotoError(
        t("Image size is {size} MB. Maximum 5 MB allowed.", { size: sizeMB })
      );
      e.target.value = "";
      return;
    }

    try {
      const compressed = await compressImage(file, 1200, 0.75);
      setPhotoError("");
      updateField("photo", compressed);
    } catch (err) {
      console.error("Photo compression error:", err);
      setPhotoError(t("Failed to process image. Please try another one."));
    }

    e.target.value = "";
  }

  function toggleSkill(skill) {
    setEditForm((f) => {
      const has = f.skills.includes(skill);
      return {
        ...f,
        skills: has
          ? f.skills.filter((s) => s !== skill)
          : [...f.skills, skill],
      };
    });
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setSaveError("Please select a valid image file.");
      return;
    }

    setSelectedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSave() {
    if (!editForm.firstName.trim()) {
      setSaveError(t("First name is required."));
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL;

      const name = [editForm.firstName, editForm.middleName, editForm.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();

      // PROFILE FIELDS
      const formData = new FormData();

      formData.append("firstName", editForm.firstName);
      formData.append("middleName", editForm.middleName);
      formData.append("lastName", editForm.lastName);
      formData.append("name", name);
      formData.append("education", editForm.education);
      formData.append("profession", editForm.profession);

      // Skills
      formData.append("skills", JSON.stringify(editForm.skills));

      // Profile Photo
      if (selectedPhoto) {
        formData.append("photo", selectedPhoto);
      }

      const profileResponse = await axios.put(
        `${backendUrl}/api/members/${user._id}/profile`,
        formData,
        {
          withCredentials: true,
        }
      );

      if (!profileResponse.data?.success) {
        throw new Error(
          profileResponse.data?.message || "Failed to update profile."
        );
      }

      // PROFILE PHOTO — sirf tab bhejo jab user ne nayi photo choose ki ho
      if (editForm.photo && editForm.photo !== user.photo) {
        const photoBlob = await fetch(editForm.photo).then((res) =>
          res.blob()
        );

        const photoFormData = new FormData();
        photoFormData.append("photo", photoBlob, "profile-photo.jpg");

        const photoResponse = await axios.put(
          `${backendUrl}/api/members/${user._id}/profile`,
          photoFormData,
          { withCredentials: true }
        );

        if (!photoResponse.data?.success) {
          throw new Error(
            photoResponse.data?.message || "Failed to update profile photo."
          );
        }
      }

      await fetchProfile();
      setIsEditing(false);
      setSaveSuccess(true);
    } catch (err) {
      console.error("Profile update error:", err.response?.data || err.message);

      setSaveError(
        err.response?.data?.message || err.message || "Failed to save changes."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 text-center">
        <p className="text-slate-600">{t("Loading profile...")}</p>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================
  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
          <p className="text-rose-600">{error}</p>
        </div>
      </div>
    );
  }

  // ==========================================
  // NO USER
  // ==========================================
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <p className="text-slate-600">{t("Profile not found.")}</p>
      </div>
    );
  }

  // ==========================================
  // DERIVED DISPLAY VALUES
  // ==========================================
  const districtName = getDistrictName(user.district);
  const blockName = user.block ? getBlockName(user.district, user.block) : "";
  const panchayatName = user.panchayat
    ? getPanchayat(user.district, user.panchayat)?.name ||
      formatLabel(user.panchayat)
    : "";
  const localBodyName = user.localBody
    ? getLocalBody(user.district, user.localBody)?.name ||
      formatLabel(user.localBody)
    : "";
  const wardName = getWardName(
    user.district,
    user.areaType,
    user.panchayat,
    user.localBody,
    user.ward
  );

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("hi-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      {/* ==========================================
          HERO — sirf brand + tagline, koi bhi user
          identity (naam/phone/badge/date/button)
          yahan nahi aati.
      ========================================== */}
      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div
          className="relative h-[220px] w-full bg-slate-800 bg-cover bg-center sm:h-[260px] md:h-[300px] lg:h-[340px]"
          style={{ backgroundImage: `url(${profileHeaderImg})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/30 to-black/45" />

          {/* <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
            <div className="flex items-center gap-2 sm:gap-3">
              <FlagPennant direction="left" />

              <p className="text-3xl font-extrabold text-white drop-shadow-md sm:text-4xl">
                जनसुराज
              </p>

              <FlagPennant direction="right" />
            </div>

            <p className="text-xs font-medium text-white/90 drop-shadow-md sm:text-sm">
              सही लोग • सही सोच • सामूहिक प्रयास
            </p>
          </div> */}

          <div className="absolute bottom-4 right-5 hidden text-right sm:block">
            <p className="text-xs font-semibold leading-tight text-white drop-shadow-md">
              एक बेहतर
              <br />
              बिहार की ओर
            </p>

            <div
              className="ml-auto mt-1 h-1 w-16 rounded-full"
              style={{
                background:
                  "linear-gradient(to right, #F97316, #ffffff, #16A34A)",
              }}
            />
          </div>
        </div>

        {/* ==========================================
            PROFILE IDENTITY — avatar hero boundary
            ko deliberately overlap karta hai
        ========================================== */}
        <div className="px-4 pb-8 sm:px-8 md:px-10">
          <div className="-mt-14 flex flex-col items-center gap-4 sm:-mt-16 sm:flex-row sm:justify-between">
            <div className="relative mt-4 shrink-0">
              {(isEditing ? editForm.photo : user.photo) ? (
                <img
                  src={isEditing ? editForm.photo : user.photo}
                  alt={user.name}
                  className="h-28 w-28 rounded-full border-4 border-white object-cover shadow-lg sm:h-32 sm:w-32"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-slate-200 text-2xl font-bold text-slate-500 shadow-lg sm:h-32 sm:w-32">
                  {(user.name || "U").charAt(0).toUpperCase()}
                </div>
              )}

              {!isEditing && user.registrationStatus === "completed" && (
                <span
                  className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-xs font-bold text-white shadow sm:h-7 sm:w-7"
                  aria-label={t("Verified member")}
                >
                  ✓
                </span>
              )}

              {isEditing && (
                <label
                  htmlFor="profile-photo-input"
                  title={t("Change Photo")}
                  className="absolute bottom-1 right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-slate-900 text-sm text-white shadow hover:bg-slate-700 sm:h-9 sm:w-9"
                >
                  📷
                  <input
                    id="profile-photo-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="min-w-0 w-full flex-1 text-center mt-4 sm:mt-[70px] sm:text-left">
              {isEditing && photoError && (
                <p className="mb-1 text-xs font-medium text-red-600">
                  ⚠️ {photoError}
                </p>
              )}

              <h1 className="truncate text-[22px] font-bold leading-tight text-slate-900 sm:text-[30px]">
                {user.name}
              </h1>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 sm:justify-start">
                {user.registrationStatus === "completed" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    ✓ {t("Verified member")}
                  </span>
                )}

                {user.registrationStatus === "completed" && memberSince && (
                  <span className="text-slate-300">|</span>
                )}

                {memberSince && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                    <span aria-hidden="true">📅</span> {t("Member since:")}{" "}
                    {memberSince}
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm text-slate-600 sm:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true">📱</span> {formatPhone(user.phone)}
                </span>

                {districtName && (
                  <>
                    <span className="text-slate-300">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true">📍</span> {districtName},{" "}
                      {t("Bihar")}
                    </span>
                  </>
                )}
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex h-[48px] shrink-0 items-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 sm:mt-16"
              >
                ✏️ {t("Edit profile")}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ==========================================
          SAVE FEEDBACK
      ========================================== */}
      {saveSuccess && !isEditing && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          ✓ {t("Profile updated successfully.")}
        </div>
      )}

      {/* ==========================================
          EDIT MODE
      ========================================== */}
      {isEditing ? (
        <div className="mt-6 space-y-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-slate-50 p-5 sm:p-6">
          {/* PROFILE PHOTO */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {t("Profile photo")}
            </label>

            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Profile preview"
                  className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-md"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-200 text-2xl font-bold text-slate-500">
                  {(user.name || "U").charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="block w-full text-sm text-slate-600"
                />

                <p className="mt-2 text-xs text-slate-500">
                  {t("Only image files are allowed. Maximum size 5 MB.")}
                </p>
              </div>
            </div>
          </div>
          {/* NAME */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {t("Name")} <span className="text-red-500">*</span>
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder={t("First name")}
                value={editForm.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              />

              <input
                type="text"
                placeholder={t("Middle name")}
                value={editForm.middleName}
                onChange={(e) => updateField("middleName", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              />

              <input
                type="text"
                placeholder={t("Last name")}
                value={editForm.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              />
            </div>
          </div>

          {/* EDUCATION + PROFESSION */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {t("Education")}
              </label>

              <select
                value={editForm.education}
                onChange={(e) => updateField("education", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              >
                <option value="">{t("Select education")}</option>
                {EDUCATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {t(opt)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {t("Profession")}
              </label>

              <select
                value={editForm.profession}
                onChange={(e) => updateField("profession", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              >
                <option value="">{t("Select your profession")}</option>
                {PROFESSION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {t(opt)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SKILLS */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {t("Skills")}
            </label>

            <div className="flex flex-wrap gap-2.5">
              {SKILL_OPTIONS.map((skill) => {
                const selected = editForm.skills.includes(skill);

                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                    }`}
                  >
                    {selected && <span className="mr-1.5">✓</span>}
                    {t(skill)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ADDRESS - fixed, not editable */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {t("Address")}
            </label>

            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500">
              <span>🔒</span>
              <span className="flex-1">
                {[
                  districtName,
                  user.areaType === "urban" ? localBodyName : blockName,
                  user.areaType === "rural" ? panchayatName : "",
                  wardName && `${t("Ward")} ${wardName}`,
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </span>
              <span className="text-xs">{t("Cannot be changed")}</span>
            </div>
          </div>

          {/* PHONE - read only */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {t("Phone number")}
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500">
              <span>🔒</span>
              <span>{user.phone}</span>
              <span className="ml-auto text-xs">{t("Cannot be changed")}</span>
            </div>
          </div>

          {saveError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              ⚠️ {saveError}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={saving}
              className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("Cancel")}
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-full bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? t("Saving...") : t("Save changes")}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ==========================================
              VIEW MODE
          ========================================== */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <InfoCard icon="🎓" title={t("Education")} value={user.education} />
            <InfoCard
              icon="💼"
              title={t("Profession")}
              value={user.profession}
            />
          </div>

          {/* ADDRESS */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900">
              📍 {t("Address")}
            </h3>

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-slate-700">
              <span>
                <span className="font-bold text-slate-900">
                  {t("District")}:
                </span>{" "}
                {districtName}
              </span>

              {user.areaType === "urban" ? (
                localBodyName && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>
                      <span className="font-bold text-slate-900">
                        {t("Urban local body")}:
                      </span>{" "}
                      {localBodyName}
                    </span>
                  </>
                )
              ) : (
                <>
                  {blockName && (
                    <>
                      <span className="text-slate-300">•</span>
                      <span>
                        <span className="font-bold text-slate-900">
                          {t("Block")}:
                        </span>{" "}
                        {blockName}
                      </span>
                    </>
                  )}

                  {panchayatName && (
                    <>
                      <span className="text-slate-300">•</span>
                      <span>
                        <span className="font-bold text-slate-900">
                          {t("Gram panchayat")}:
                        </span>{" "}
                        {panchayatName}
                      </span>
                    </>
                  )}
                </>
              )}

              {wardName && (
                <>
                  <span className="text-slate-300">•</span>
                  <span>
                    <span className="font-bold text-slate-900">
                      {t("Ward")}:
                    </span>{" "}
                    {wardName}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* SKILLS */}
          {Array.isArray(user.skills) && user.skills.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">🛠️ {t("Skills")}</h3>

              <div className="mt-3 flex flex-wrap gap-2">
                {user.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700"
                  >
                    {t(skill)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* QUICK ACTIONS */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link
              to="/report"
              className="flex items-center justify-between rounded-2xl border border-sky-100 bg-sky-50 p-4 transition hover:border-sky-300 hover:bg-sky-100"
            >
              <div>
                <p className="text-sm font-semibold text-sky-900">
                  {t("New Issue")}
                </p>
                <p className="mt-0.5 text-xs text-sky-700">
                  {t("Report a public issue")}
                </p>
              </div>
              <span className="text-sky-500">→</span>
            </Link>

            <Link
              to="/issues"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {t("Issues in your area")}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t("View status of reported issues")}
                </p>
              </div>
              <span className="text-slate-400">→</span>
            </Link>
          </div>

          {/* MEMBERSHIP CARD */}
          <div className="mt-6">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">
              {t("Membership Card")}
            </h2>

            <MembershipCardComponent
              member={{
                ...user,
                district: districtName,
                ward: wardName || user.ward,
                block: blockName,
                panchayat: panchayatName,
                localBody: localBodyName,
                memberSince,
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
