import { useState, useEffect, useRef } from "react";
import httpClient from "@/services/httpClient";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
}

const ContactUsForm = () => {
  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    message: "",
  });
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await httpClient.post("/contact", formData);
      setSubmitted(true);
      setFormData({ firstName: "", lastName: "", email: "", message: "" });
      setAgreedPrivacy(false);
      timerRef.current = window.setTimeout(() => setSubmitted(false), 4000);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || "Failed to submit form. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div>
      <div className="bg-white rounded-lg h-fit shadow-lg p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-green-900 mb-4">Let's Chat, Reach Out to Us</h1>
        <p className="text-green-800 mb-6">
          Have questions about our tours? We're here to help. Send us a message, and we'll respond
          within 24 hours.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              name="firstName"
              aria-label="First Name"
              placeholder="First Name"
              value={formData.firstName}
              className="w-full p-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
              onChange={handleChange}
              disabled={isSubmitting}
              required
            />
            <input
              type="text"
              name="lastName"
              aria-label="Last Name"
              placeholder="Last Name"
              value={formData.lastName}
              className="w-full p-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
              onChange={handleChange}
              disabled={isSubmitting}
              required
            />
          </div>
          <input
            type="email"
            name="email"
            aria-label="Email Address"
            placeholder="Email Address"
            value={formData.email}
            className="w-full p-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
            onChange={handleChange}
            disabled={isSubmitting}
            required
          />
          <textarea
            name="message"
            aria-label="Your Message"
            placeholder="Your Message"
            value={formData.message}
            rows={4}
            className="w-full p-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900"
            onChange={handleChange}
            disabled={isSubmitting}
            required
          />
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="privacy"
              checked={agreedPrivacy}
              onChange={(e) => setAgreedPrivacy(e.target.checked)}
              className="rounded border-green-300 text-green-600 focus:ring-green-500"
              disabled={isSubmitting}
              required
            />
            <label htmlFor="privacy" className="text-sm text-green-800">
              I agree to be contacted regarding my inquiry
            </label>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white font-medium py-3 px-6 rounded-lg transition duration-300"
          >
            {isSubmitting ? "Sending..." : "Send Message"}
          </button>
        </form>
        {submitted && (
          <div role="status" className="mt-4 p-4 bg-green-100 text-green-800 rounded-lg text-sm">
            Thank you! We'll get back to you soon.
          </div>
        )}
        {error && (
          <div role="alert" className="mt-4 p-4 bg-red-100 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactUsForm;
