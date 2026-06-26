"use client";

import { useState, FC, FormEvent, ChangeEvent } from "react";
import { ChevronDown, CheckCircle, AlertCircle, Loader } from "lucide-react";
import { submitContactForm } from "@/lib/contact";

// ============ TYPES ============

type DropdownType = "interest" | null;

interface ContactFormProps {
  source?: string;
}

interface ContactFormState {
  openDropdown: DropdownType;
  selectedInterest: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  loading: boolean;
  submitted: boolean;
  error: string | null;
}

// ============ COMPONENT ============

const ContactForm: FC<ContactFormProps> = ({ source }) => {
  const [formState, setFormState] = useState<ContactFormState>({
    openDropdown: null,
    selectedInterest: "",
    name: "",
    email: "",
    phone: "",
    message: "",
    loading: false,
    submitted: false,
    error: null,
  });

  const interests: ReadonlyArray<string> = [
    "Buying a property",
    "Selling a property",
    "Investment opportunities",
    "Other inquiry",
  ];

  const handleDropdownToggle = (): void => {
    setFormState((prev) => ({
      ...prev,
      openDropdown: prev.openDropdown ? null : "interest",
    }));
  };

  const handleSelectInterest = (option: string): void => {
    setFormState((prev) => ({
      ...prev,
      selectedInterest: option,
      openDropdown: null,
    }));
  };

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    
    // Reset error
    setFormState((prev) => ({ ...prev, error: null }));

    // Validate required fields
    if (
      !formState.name.trim() ||
      !formState.email.trim() ||
      !formState.selectedInterest ||
      !formState.message.trim()
    ) {
      setFormState((prev) => ({
        ...prev,
        error: "Please fill in all required fields",
      }));
      return;
    }

    if (formState.message.trim().length < 10) {
      setFormState((prev) => ({
        ...prev,
        error: "Message must be at least 10 characters",
      }));
      return;
    }

    // Set loading state
    setFormState((prev) => ({ ...prev, loading: true }));

    try {
      await submitContactForm({
        name: formState.name.trim(),
        email: formState.email.trim(),
        phone: formState.phone.trim(),
        interest: formState.selectedInterest,
        message: formState.message.trim(),
        ...(source ? { source } : {}),
      });

      // Success state
      setFormState({
        openDropdown: null,
        selectedInterest: "",
        name: "",
        email: "",
        phone: "",
        message: "",
        loading: false,
        submitted: true,
        error: null,
      });

      // Reset success message after 5 seconds
      setTimeout(() => {
        setFormState((prev) => ({
          ...prev,
          submitted: false,
        }));
      }, 5000);
    } catch (err) {
      setFormState((prev) => ({
        ...prev,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to submit form. Please try again.",
      }));
    }
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      className="bg-gradient-to-b from-gray-50 to-white p-6 sm:p-8 rounded-xl border border-gray-100 space-y-5"
    >
      {/* SUCCESS MESSAGE */}
      {formState.submitted && (
        <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-green-900 uppercase tracking-wide">Success</p>
            <p className="text-xs text-green-800 mt-1 font-medium">
              Thank you for contacting us. We'll get back to you soon.
            </p>
          </div>
        </div>
      )}

      {/* ERROR MESSAGE */}
      {formState.error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900 uppercase tracking-wide">Error</p>
            <p className="text-xs text-red-800 mt-1 font-medium">{formState.error}</p>
          </div>
        </div>
      )}

      {/* Name & Email */}
      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-bold text-gray-900 uppercase tracking-widest mb-2">
            Full Name <span className="text-[#E4000A]">*</span>
          </label>
          <input
            type="text"
            name="name"
            placeholder="John Doe"
            value={formState.name}
            onChange={handleInputChange}
            required
            disabled={formState.loading}
            className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] disabled:bg-gray-50 disabled:text-gray-400 transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 uppercase tracking-widest mb-2">
            Email Address <span className="text-[#E4000A]">*</span>
          </label>
          <input
            type="email"
            name="email"
            placeholder="john@example.com"
            value={formState.email}
            onChange={handleInputChange}
            required
            disabled={formState.loading}
            className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] disabled:bg-gray-50 disabled:text-gray-400 transition-colors"
          />
        </div>
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs font-bold text-gray-900 uppercase tracking-widest mb-2">
          Phone Number
        </label>
        <input
          type="tel"
          name="phone"
          placeholder="+65 XXXX XXXX"
          value={formState.phone}
          onChange={handleInputChange}
          disabled={formState.loading}
          className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] disabled:bg-gray-50 disabled:text-gray-400 transition-colors"
        />
      </div>

      {/* Custom Dropdown */}
      <div className="relative">
        <label className="block text-xs font-bold text-gray-900 uppercase tracking-widest mb-2">
          I'm interested in <span className="text-[#E4000A]">*</span>
        </label>

        <button
          type="button"
          onClick={handleDropdownToggle}
          disabled={formState.loading}
          className={`w-full px-4 py-2.5 bg-white border rounded-lg text-left flex justify-between items-center text-sm transition-colors ${
            formState.openDropdown ? "border-[#E4000A] ring-1 ring-[#E4000A]" : "border-gray-200 hover:border-gray-300"
          } disabled:bg-gray-50 disabled:text-gray-400`}
        >
          <span className={formState.selectedInterest ? "text-gray-900" : "text-gray-400"}>
            {formState.selectedInterest || "Select an option"}
          </span>
          <ChevronDown
            size={16}
            className={`text-gray-500 transition-transform ${
              formState.openDropdown ? "rotate-180" : ""
            }`}
          />
        </button>

        {formState.openDropdown && !formState.loading && (
          <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
            {interests.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleSelectInterest(option)}
                className="w-full px-4 py-2.5 text-sm text-left text-gray-700 hover:bg-gray-50 hover:text-[#E4000A] transition-colors border-b border-gray-50 last:border-0"
              >
                {option}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Message */}
      <div>
        <label className="block text-xs font-bold text-gray-900 uppercase tracking-widest mb-2">
          Message <span className="text-[#E4000A]">*</span>
        </label>
        <textarea
          name="message"
          rows={4}
          placeholder="Tell us more about your needs..."
          value={formState.message}
          onChange={handleInputChange}
          required
          disabled={formState.loading}
          className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] disabled:bg-gray-50 disabled:text-gray-400 transition-colors"
        />
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-1.5">
          Minimum 10 characters required
        </p>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={formState.loading || formState.submitted}
        className="w-full py-3.5 rounded-lg text-sm font-bold text-white uppercase tracking-widest bg-[#E4000A] hover:bg-black transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
      >
        {formState.loading && <Loader className="w-4 h-4 animate-spin" />}
        {formState.loading ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
};

export default ContactForm;