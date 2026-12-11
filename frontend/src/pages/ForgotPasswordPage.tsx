import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEnvelope, FaLock, FaArrowLeft } from "react-icons/fa";
import httpClient from "@/services/httpClient";
import { useSEO } from "@/hooks/useSEO";

const G = {
  g900: "#030F06",
  g700: "#092110",
  g600: "#0F3A1B",
  err: "#E05252",
};

const ForgotPasswordPage: React.FC = () => {
  useSEO({
    title: "Forgot Password",
    description: "Request a secure password reset link for your Adventurer account.",
  });

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await httpClient.post("/forgot-password", { email: email.trim() });
      setSuccess(true);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || "Failed to process request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        background: `linear-gradient(155deg, ${G.g900} 0%, ${G.g700} 50%, ${G.g600} 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 480,
          padding: "40px 36px",
          background: "rgba(5,26,10,0.7)",
          backdropFilter: "blur(24px)",
          border: "1px solid rgba(168,213,181,0.1)",
          borderRadius: 28,
          boxShadow: "0 32px 100px rgba(0,0,0,0.65)",
          color: "#fff",
        }}
      >
        <Link
          to="/login"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: "rgba(141,212,160,0.7)",
            textDecoration: "none",
            fontSize: 12,
            fontWeight: 600,
            marginBottom: 24,
            transition: "color 0.2s",
          }}
        >
          <FaArrowLeft size={10} /> Back to Login
        </Link>

        {!success ? (
          <>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: "#fff", margin: "0 0 8px", letterSpacing: -0.4 }}>
              Reset Password
            </h1>
            <p style={{ fontSize: 13, color: "rgba(141,212,160,0.7)", marginBottom: 28, lineHeight: 1.5 }}>
              Enter your registered email address and we'll email you a secure link to reset your password.
            </p>

            {error && (
              <div
                role="alert"
                style={{
                  background: "rgba(224,82,82,0.1)",
                  border: "1px solid rgba(224,82,82,0.3)",
                  borderRadius: 10,
                  padding: "10px 13px",
                  marginBottom: 20,
                  fontSize: 12,
                  color: G.err,
                  fontWeight: 500,
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 24 }}>
                <label
                  htmlFor="forgot-email"
                  style={{
                    display: "block",
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#8DD4A0",
                    letterSpacing: 1.1,
                    textTransform: "uppercase",
                    marginBottom: 6,
                  }}
                >
                  Email Address
                </label>
                <div style={{ position: "relative" }}>
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: 14,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "rgba(141,212,160,0.6)",
                      fontSize: 14,
                      pointerEvents: "none",
                    }}
                  >
                    <FaEnvelope />
                  </span>
                  <input
                    id="forgot-email"
                    type="email"
                    placeholder="jane@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "12px 14px 12px 42px",
                      background: "rgba(255,255,255,0.06)",
                      border: "1.5px solid rgba(168,213,181,0.25)",
                      borderRadius: 12,
                      color: "#fff",
                      fontSize: 14,
                      outline: "none",
                    }}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: 13,
                  border: "none",
                  borderRadius: 13,
                  background: "linear-gradient(to right, #ffaa1c 0%, #ff7757 100%)",
                  color: "#012c18",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: loading ? "not-allowed" : "pointer",
                  boxShadow: "0 4px 24px rgba(255, 170, 28, 0.25)",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? "Processing..." : "Send Reset Link"}
              </button>
            </form>
          </>
        ) : (
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "rgba(53,168,85,0.15)",
                border: "2px solid #35A855",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
                color: "#35A855",
                fontSize: 20,
              }}
            >
              <FaLock />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: "#fff", margin: "0 0 10px", letterSpacing: -0.4 }}>
              Check Your Inbox
            </h1>
            <p style={{ fontSize: 13, color: "rgba(141,212,160,0.8)", marginBottom: 24, lineHeight: 1.5 }}>
              If an account exists for <strong>{email}</strong>, a secure password reset link has been sent to your email address. The link expires in 1 hour.
            </p>

            <button
              type="button"
              onClick={() => navigate("/login")}
              style={{
                width: "100%",
                padding: 13,
                border: "none",
                borderRadius: 13,
                background: "linear-gradient(to right, #ffaa1c 0%, #ff7757 100%)",
                color: "#012c18",
                fontSize: 15,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 4px 24px rgba(255, 170, 28, 0.25)",
              }}
            >
              Back to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
