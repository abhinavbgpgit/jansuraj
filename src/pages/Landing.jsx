import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import joinImageHi from "../assets/jansuraj_join_image.png";
import joinImageEn from "../assets/jansuraj_join_image_eng.png";
import mobileJoinImage from "../assets/mobile_view_login_image.png";
import LanguageToggle from "../components/LanguageToggle";
import Login from "./Login";
import { useLanguage } from "../i18n";

export default function Landing() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const joinImage = language === "en" ? joinImageEn : joinImageHi;

  // ==========================================
  // CHECK CURRENT LOGIN
  // ==========================================
  useEffect(() => {
    const checkCurrentUser = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL;

        if (!backendUrl) {
          console.error("VITE_BACKEND_URL is not configured");
          return;
        }

        const response = await axios.get(
          `${backendUrl}/api/auth/me`,
          {
            withCredentials: true,
          }
        );

        // Agar valid login session hai
        if (
          response.data?.success &&
          response.data?.member
        ) {
          navigate("/home", { replace: true });
        }
      } catch (error) {
        // 401 ka matlab user logged in nahi hai.
        // Landing page par rehna hai.
        if (error.response?.status !== 401) {
          console.error(
            "Landing auth check error:",
            error.response?.data || error.message
          );
        }
      }
    };

    checkCurrentUser();
  }, [navigate]);

  return (
    <div className="h-[calc(100vh-72px)] md:px-4 md:py-[7vh] px-0 py-0">
      <div className="mx-auto w-full md:max-w-[55vw] md:min-w-[300px] overflow-hidden md:rounded-[12px]">
        <div className="relative">

          {/* Desktop Image */}
          <img
            src={joinImage}
            alt="Jansuraaj"
            className="hidden h-full w-full min-h-[420px] object-cover md:block"
          />

          {/* Mobile Image */}
          <img
            src={mobileJoinImage}
            alt="Jansuraaj mobile"
            className="h-full w-full min-h-[420px] object-cover md:hidden"
          />

          <div className="absolute inset-x-0 top-3 z-10 flex justify-center px-3 md:top-5">
            <LanguageToggle
              desktopWide
              className="bg-white/90 backdrop-blur-md shadow-lg"
            />
          </div>

          {/* Login form */}
          <div className="absolute inset-x-0 bottom-3 px-3 py-3">
            <Login embedded />
          </div>
        </div>
      </div>
    </div>
  );
}