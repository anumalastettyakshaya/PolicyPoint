import React, { useEffect, useState } from "react";
import { X, Download, FileText, Printer, Pencil, Check } from "lucide-react";
import {
  downloadPassportJson,
  downloadPassportMarkdown,
  printPassportAsPdf,
} from "../../document/passportExporter";

function displayValue(val) {
  if (val === null || val === undefined || val === "") return "Not provided yet";
  return val;
}

export function ProtectionPassportModal({
  passport,
  isOpen,
  onClose,
  onSavePassport,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [draftPersonal, setDraftPersonal] = useState(null);

  useEffect(() => {
    if (isOpen && passport) {
      setDraftPersonal({ ...(passport.personal || {}) });
      setIsEditing(false);
      setSaveMessage("");
    }
  }, [isOpen, passport]);

  if (!isOpen || !passport || !draftPersonal) return null;

  const personal = passport.personal || {};

  const updateField = (field, value) => {
    setDraftPersonal((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage("");

    const updatedPassport = {
      ...passport,
      lastUpdatedIso: new Date().toISOString(),
      personal: { ...draftPersonal },
    };

    try {
      const result = await onSavePassport(updatedPassport);
      setSaveMessage(
        result?.syncedToDb
          ? "Saved to your profile and database."
          : "Saved locally (Supabase not configured yet)."
      );
      setIsEditing(false);
    } catch (err) {
      setSaveMessage(err?.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-abhaya-peach bg-[#FFF5E8]/50 px-3 py-1.5 text-sm text-abhaya-ink focus:border-abhaya-orange focus:outline-none";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-abhaya-ink/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-abhaya-peach/60 bg-[#FFF5E8] shadow-2xl">
        <div className="flex items-start justify-between gap-4 rounded-t-2xl bg-abhaya-maroon px-6 py-5 text-white">
          <div>
            <h2 id="passport-modal-title" className="text-xl font-extrabold tracking-tight">
              {personal.fullName || "Your Profile"}
            </h2>
            <p className="mt-1 text-xs font-medium text-white/80">
              {passport.passportId ? `ID: ${passport.passportId} · ` : ""}
              Portable, insurer-neutral Protection Passport
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-abhaya-peach/60 pb-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadPassportJson(passport)}
                className="inline-flex items-center gap-1.5 rounded-full bg-abhaya-maroon px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-abhaya-orange"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
              <button
                type="button"
                onClick={() => downloadPassportMarkdown(passport)}
                className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon bg-white px-4 py-2 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-cream"
              >
                <FileText className="h-3.5 w-3.5" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => printPassportAsPdf(passport)}
                className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon bg-white px-4 py-2 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-cream"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-full border border-abhaya-peach bg-white px-4 py-2 text-xs font-bold text-abhaya-ink/70 hover:bg-abhaya-cream"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-full bg-abhaya-orange px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-abhaya-maroon disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSaveMessage("");
                    setIsEditing(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-orange bg-white px-4 py-2 text-xs font-bold text-abhaya-orange transition hover:bg-abhaya-orange hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
              )}
            </div>
          </div>

          {saveMessage && (
            <p className="mt-3 rounded-lg border border-abhaya-peach bg-white px-3 py-2 text-xs font-semibold text-abhaya-maroon">
              {saveMessage}
            </p>
          )}

          <div className="mt-5 rounded-xl border border-abhaya-peach/70 bg-white p-5">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-[190px_1fr] sm:items-center">
              <dt className="font-bold text-abhaya-maroon">Full Name</dt>
              <dd>
                {isEditing ? (
                  <input
                    className={inputClass}
                    value={draftPersonal.fullName || ""}
                    onChange={(e) => updateField("fullName", e.target.value)}
                  />
                ) : (
                  <span className="text-abhaya-ink">{displayValue(personal.fullName)}</span>
                )}
              </dd>

              <dt className="font-bold text-abhaya-maroon">Email</dt>
              <dd>
                {isEditing ? (
                  <input
                    type="email"
                    className={inputClass}
                    value={draftPersonal.email || ""}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                ) : (
                  <span className="text-abhaya-ink">{displayValue(personal.email)}</span>
                )}
              </dd>

              <dt className="font-bold text-abhaya-maroon">Date of Birth</dt>
              <dd>
                {isEditing ? (
                  <input
                    type="date"
                    className={inputClass}
                    value={draftPersonal.dateOfBirth || ""}
                    onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  />
                ) : (
                  <span className="text-abhaya-ink">{displayValue(personal.dateOfBirth)}</span>
                )}
              </dd>

              <dt className="font-bold text-abhaya-maroon">Gender</dt>
              <dd>
                {isEditing ? (
                  <select
                    className={inputClass}
                    value={draftPersonal.gender || ""}
                    onChange={(e) => updateField("gender", e.target.value)}
                  >
                    <option value="">Select</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                ) : (
                  <span className="text-abhaya-ink">{displayValue(personal.gender)}</span>
                )}
              </dd>

              <dt className="font-bold text-abhaya-maroon">Phone</dt>
              <dd>
                {isEditing ? (
                  <input
                    className={inputClass}
                    value={draftPersonal.phone || ""}
                    onChange={(e) => updateField("phone", e.target.value)}
                  />
                ) : (
                  <span className="text-abhaya-ink">{displayValue(personal.phone)}</span>
                )}
              </dd>

              <dt className="font-bold text-abhaya-maroon">Location</dt>
              <dd>
                {isEditing ? (
                  <input
                    placeholder="e.g., Hyderabad, India"
                    className={inputClass}
                    value={draftPersonal.cityCountry || ""}
                    onChange={(e) => updateField("cityCountry", e.target.value)}
                  />
                ) : (
                  <span className="text-abhaya-ink">{displayValue(personal.cityCountry)}</span>
                )}
              </dd>

              <dt className="font-bold text-abhaya-maroon">Residency</dt>
              <dd>
                {isEditing ? (
                  <input
                    placeholder="e.g., Indian Resident"
                    className={inputClass}
                    value={draftPersonal.citizenshipOrResidency || ""}
                    onChange={(e) =>
                      updateField("citizenshipOrResidency", e.target.value)
                    }
                  />
                ) : (
                  <span className="text-abhaya-ink">
                    {displayValue(personal.citizenshipOrResidency)}
                  </span>
                )}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}