import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import VideoPreview from "../components/VideoPreview";
import { useLanguage } from "../i18n";
import PhotoPreview from "../components/PhotoPreview";
import SupportButton from "../components/SupportButton";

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

// ==========================================
// FACEBOOK-STYLE ENGAGEMENT ROW
// Like (real support count) • Comment (details page) • Share
// ==========================================
function IssueEngagementBar({ issue }) {
  const [shareCount, setShareCount] = useState(0);

  const handleShare = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const url = `${window.location.origin}/issues/${issue._id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: issue.category || "जनसुराज समस्या",
          text: issue.description || "",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
      }

      setShareCount((c) => c + 1);
    } catch (err) {
      // User cancelled share sheet — ignore
      if (err?.name !== "AbortError") {
        console.error("Share error:", err);
      }
    }
  };

  return (
    <div className="mt-4 flex items-center divide-x divide-slate-100 border-t border-slate-100 pt-1">
      <SupportButton
        problemId={issue._id}
        initialCount={issue.reportCount || 1}
        variant="facebook"
      />

      <Link
        to={`/issues/${issue._id}`}
        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-50"
      >
        <span className="text-xl leading-none">💬</span>
        <span>{issue.commentCount || 0}</span>
      </Link>

      <button
        type="button"
        onClick={handleShare}
        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-50"
      >
        <span className="text-xl leading-none">↗</span>
        <span>{shareCount}</span>
      </button>
    </div>
  );
}

export default function Issues() {
  const { t } = useLanguage();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH MY AREA PROBLEMS
  // ==========================================
  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL;

        if (!backendUrl) {
          setError("Backend URL is not configured.");
          return;
        }

        const response = await axios.get(`${backendUrl}/api/problems/my-area`, {
          // HttpOnly cookie automatically send hogi
          withCredentials: true,
        });

        if (response.data?.success) {
          setIssues(response.data.problems || []);
        } else {
          setError(response.data?.message || "Failed to load problems.");
        }
      } catch (error) {
        console.error("Fetch problems error:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
        });

        // ==========================================
        // NOT LOGGED IN / SESSION EXPIRED
        // ==========================================
        if (error.response?.status === 401) {
          setError("Your login session has expired. Please login again.");

          return;
        }

        setError(error.response?.data?.message || "Failed to load problems.");
      } finally {
        setLoading(false);
      }
    };

    fetchIssues();
  }, []);

  // ==========================================
  // AREA DISPLAY
  // ==========================================
  const getAreaText = (issue) => {
    const parts = [];

    if (issue.district) {
      parts.push(`जिला: ${formatLabel(issue.district)}`);
    }

    if (issue.areaType === "urban" && issue.localBody) {
      parts.push(`नगर निकाय: ${formatLabel(issue.localBody)}`);
    }

    if (issue.ward) {
      parts.push(`वार्ड: ${formatLabel(issue.ward)}`);
    }

    if (parts.length === 0) {
      return "क्षेत्र की जानकारी उपलब्ध नहीं है";
    }

    return parts.join(" • ");
  };

  // ==========================================
  // STATUS DISPLAY
  // ==========================================
  const getStatusText = (status) => {
    switch (status) {
      case "pending":
        return "लंबित";

      case "in-progress":
        return "कार्य प्रगति पर";

      case "resolved":
        return "समाधान हो गया";

      default:
        return "लंबित";
    }
  };

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 text-center">
        <p className="text-slate-600">समस्याएँ लोड हो रही हैं...</p>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================
  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 text-center">
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
          <p className="text-rose-600">{error}</p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {/* ======================================
          HEADER
      ====================================== */}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {t("All Issues")}
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            {t("Here you will see all issues in your area.")}
          </p>
        </div>

        <Link
          to="/report"
          className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
        >
          {t("New Issue")}
        </Link>
      </div>

      {/* ======================================
          NO PROBLEMS
      ====================================== */}

      {issues.length === 0 ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-600">
            {t("No issues have been reported in your area yet.")}
          </p>

          <Link
            to="/report"
            className="mt-4 inline-block rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            {t("Report your first issue")}
          </Link>
        </div>
      ) : (
        /* ======================================
           PROBLEM LIST
        ====================================== */

        <div className="grid gap-4 md:grid-cols-2">
          {issues.map((issue) => (
            <div
              key={issue._id}
<<<<<<< HEAD
              // to={`/issues/${issue._id}`}
              className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg"
=======
              className={`group rounded-3xl border bg-white p-5 text-slate-900 transition ${
                issue.isDeleted
                  ? "border-red-200 bg-red-50"
                  : "border-slate-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg"
              }`}
>>>>>>> 78087de8662650fbe39455d19a95c824992eb827
            >
              {/* =================================
                  STATUS + DATE
              ================================= */}

              <div className="mb-3 flex items-center justify-between gap-3">
                <span
                  className={`text-xs font-semibold uppercase tracking-[0.12em] ${
                    issue.isDeleted
                      ? "text-red-600"
                      : issue.status === "resolved"
                      ? "text-green-600"
                      : issue.status === "in-progress"
                      ? "text-orange-600"
                      : "text-slate-500"
                  }`}
                >
                  {issue.isDeleted ? "हटाई गई" : getStatusText(issue.status)}
                </span>

                <span className="text-xs text-slate-500">
                  {issue.createdAt
                    ? new Date(issue.createdAt).toLocaleString("hi-IN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })
                    : ""}
                </span>

                {issue.isDeleted ? (
                  <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                    <p className="text-sm font-bold text-red-700">
                      ⚠️ समस्या हटाई गई
                    </p>

                    <p className="mt-1 text-xs leading-5 text-red-600">
                      यह समस्या Super Admin द्वारा हटा दी गई है।
                    </p>

                    {issue.deletionReason && (
                      <p className="mt-2 text-xs leading-5 text-slate-700">
                        <span className="font-semibold">कारण:</span>{" "}
                        {issue.deletionReason}
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              {/* =================================
                  CATEGORY
              ================================= */}

              <h2 className="text-lg font-bold leading-7 text-slate-900 group-hover:text-sky-600">
                {formatLabel(issue.category) || "समस्या"}
              </h2>

              {/* =================================
                  REGISTERED AREA
              ================================= */}

              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <p className="text-sm font-medium leading-6 text-slate-700">
                  📍 {getAreaText(issue)}
                </p>
              </div>

              {/* =================================
                  DESCRIPTION
              ================================= */}

              <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-700">
                {issue.description || "समस्या का विवरण उपलब्ध नहीं है।"}
              </p>

              {/* =================================
    PHOTO PREVIEWS
================================= */}

              {/* =================================
    PHOTO PREVIEWS
================================= */}

              {/* <PhotoPreview photos={issue.photos} /> */}
              {/* =================================
    VIDEO PREVIEWS
================================= */}

              {!issue.isDeleted && (
                <>
                  <PhotoPreview photos={issue.photos} />

                  {Array.isArray(issue.videoLinks) &&
                    issue.videoLinks.filter(Boolean).length > 0 && (
                      <div className="mt-4">
                        <VideoPreview
                          videos={issue.videoLinks.filter(Boolean)}
                        />
                      </div>
                    )}

                  <div className="mt-4 text-xs text-slate-500">
                    {issue.reportCount || 1} लोगों ने इस समस्या को रिपोर्ट किया
                  </div>

<<<<<<< HEAD
              <div className="mt-auto">
                {/* =================================
                    DETAILS
                ================================= */}

                <div className="mt-5 flex items-center justify-end text-sm font-semibold">
                  <Link
                    to={`/issues/${issue._id}`}
                    className="text-sky-600 hover:text-sky-700"
                  >
                    विस्तार देखें →
                  </Link>
                </div>

                {/* =================================
                    LIKE • COMMENT • SHARE
                ================================= */}

                <IssueEngagementBar issue={issue} />
              </div>
=======
                  <SupportButton
                    problemId={issue._id}
                    initialCount={issue.reportCount || 1}
                  />
                </>
              )}

              {/* =================================
                  DETAILS
              ================================= */}
              {!issue.isDeleted && (
                <div className="mt-5 flex items-center justify-end text-sm font-semibold">
                  <Link
                    to={`/issues/${issue._id}`}
                    className="text-sky-600 hover:text-sky-700"
                  >
                    विस्तार देखें →
                  </Link>
                </div>
              )}
>>>>>>> 78087de8662650fbe39455d19a95c824992eb827
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
