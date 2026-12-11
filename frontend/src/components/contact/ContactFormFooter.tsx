import React, { useEffect, useRef, useState } from "react";
import { FiSend, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import httpClient from "@/services/httpClient";

interface FormData {
  name: string;
  email: string;
  location: string;
  contact: string;
  message: string;
}

type SubmitStatus = "idle" | "loading" | "success" | "error";

const ContactFormFooter: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    location: "",
    contact: "",
    message: "",
  });

  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setStatus("loading");
    setErrorMessage("");

    try {
      await httpClient.post("/api/user-query", formData);

      setStatus("success");
      setFormData({ name: "", email: "", location: "", contact: "", message: "" });

      resetTimerRef.current = setTimeout(() => setStatus("idle"), 4000);
    } catch (error: unknown) {
      const apiErr = error as { response?: { data?: { error?: string } } };
      setStatus("error");
      setErrorMessage(
        apiErr.response?.data?.error || "Something went wrong. Please try again."
      );
      resetTimerRef.current = setTimeout(() => setStatus("idle"), 4000);
    }
  };

  return (
    <div className="footer-form-wrapper" id="footer-contact-form">
      <h3 className="footer-section-title">
        <span className="footer-title-accent">Send Us</span> a Message
      </h3>
      <p className="footer-section-subtitle">
        Have a question? We'd love to hear from you.
      </p>

      <form onSubmit={handleSubmit} className="footer-form" autoComplete="off">
        <div className="footer-form-row">
          <div className="footer-form-group">
            <input
              type="text"
              id="footer-name"
              name="name"
              aria-label="Your Name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Your Name *"
              required
              className="footer-input"
              disabled={status === "loading"}
            />
          </div>
          <div className="footer-form-group">
            <input
              type="email"
              id="footer-email"
              name="email"
              aria-label="Email Address"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email Address *"
              required
              className="footer-input"
              disabled={status === "loading"}
            />
          </div>
        </div>

        <div className="footer-form-row">
          <div className="footer-form-group">
            <input
              type="text"
              id="footer-location"
              name="location"
              aria-label="Your Location"
              value={formData.location}
              onChange={handleChange}
              placeholder="Your Location"
              className="footer-input"
              disabled={status === "loading"}
            />
          </div>
          <div className="footer-form-group">
            <input
              type="tel"
              id="footer-contact"
              name="contact"
              aria-label="Phone Number"
              value={formData.contact}
              onChange={handleChange}
              placeholder="Phone Number"
              className="footer-input"
              disabled={status === "loading"}
            />
          </div>
        </div>

        <div className="footer-form-group">
          <textarea
            id="footer-message"
            name="message"
            aria-label="Your Message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Your Message *"
            required
            rows={3}
            className="footer-input footer-textarea"
            disabled={status === "loading"}
          />
        </div>

        <button
          type="submit"
          className={`footer-submit-btn ${status === "loading" ? "footer-btn-loading" : ""}`}
          disabled={status === "loading"}
          id="footer-submit-btn"
        >
          {status === "loading" ? (
            <>
              <span className="footer-spinner" />
              Sending...
            </>
          ) : status === "success" ? (
            <>
              <FiCheckCircle size={18} />
              Sent Successfully!
            </>
          ) : (
            <>
              <FiSend size={16} />
              Send Message
            </>
          )}
        </button>

        {status === "error" && (
          <div className="footer-form-error">
            <FiAlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {status === "success" && (
          <div className="footer-form-success">
            <FiCheckCircle size={16} />
            <span>Thank you! We'll get back to you soon.</span>
          </div>
        )}
      </form>
    </div>
  );
};

export default ContactFormFooter;
