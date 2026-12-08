"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useSettings } from "@/context/SettingsContext";
import { formatUSD } from "@/lib/currency";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const US_ZIP_REGEX = /^\d{5}(-\d{4})?$/;

function StripeReviewForm({
  total,
  stripeTestMode = true,
  onBack,
  onSuccess,
  onError,
  isSubmitting,
  setIsSubmitting
}: {
  total: number;
  stripeTestMode?: boolean;
  onBack: () => void;
  onSuccess: (paymentIntentId: string) => void;
  onError: (msg: string) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();

  const handlePay = async () => {
    if (!stripe || !elements) return;
    
    setIsSubmitting(true);
    
    const { error: submitError } = await elements.submit();
    if (submitError) {
      onError(submitError.message || "Please fill out all required payment fields.");
      setIsSubmitting(false);
      return;
    }

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });

    if (error) {
      onError(error.message || "Payment failed.");
      setIsSubmitting(false);
    } else if (paymentIntent && paymentIntent.status === "succeeded") {
      onSuccess(paymentIntent.id);
    } else {
      onError("Unexpected payment status: " + paymentIntent?.status);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {stripeTestMode && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 text-xs space-y-2 shadow-xs">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>Stripe Sandbox / Test Mode Active</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            No real credit card will be charged. Use standard Stripe test cards:
          </p>
          <div className="flex flex-wrap gap-2 text-[11px] font-mono pt-1">
            <span className="bg-amber-100 px-2.5 py-1 rounded-md border border-amber-300">
              Card: <strong>4242 4242 4242 4242</strong>
            </span>
            <span className="bg-amber-100 px-2.5 py-1 rounded-md border border-amber-300">
              Exp: <strong>Any future date (e.g. 12/28)</strong>
            </span>
            <span className="bg-amber-100 px-2.5 py-1 rounded-md border border-amber-300">
              CVC: <strong>123</strong>
            </span>
            <span className="bg-amber-100 px-2.5 py-1 rounded-md border border-amber-300">
              ZIP: <strong>75201</strong>
            </span>
          </div>
        </div>
      )}

      <PaymentElement />
      <div className="pt-4 flex justify-between items-center">
        <Button type="button" variant="outline" size="md" onClick={onBack} disabled={isSubmitting}>
          ← Back to Payment
        </Button>
        <Button type="button" variant="accent" size="lg" isLoading={isSubmitting} onClick={handlePay}>
          Pay {formatUSD(total)} & Place Order
        </Button>
      </div>
    </div>
  );
}


function PayPalReviewForm({
  total,
  paypalClientId,
  paypalSandboxMode,
  items,
  shippingMethod,
  customer,
  shippingAddress,
  orderNotes,
  onBack,
  onSuccess,
  onError,
  isSubmitting,
  setIsSubmitting,
}: {
  total: number;
  paypalClientId: string;
  paypalSandboxMode?: boolean;
  items: any[];
  shippingMethod: string;
  customer: any;
  shippingAddress: any;
  orderNotes: string;
  onBack: () => void;
  onSuccess: (orderId: string) => void;
  onError: (msg: string) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}) {
  const [sdkStatus, setSdkStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const paypalContainerRef = React.useRef<HTMLDivElement>(null);

  // Sync state to local and session storage
  useEffect(() => {
    try {
      const payload = JSON.stringify({
        customer,
        shippingAddress,
        shippingMethod,
        items,
        notes: orderNotes,
      });
      sessionStorage.setItem("pinnacle_pending_checkout", payload);
      localStorage.setItem("pinnacle_pending_checkout", payload);
    } catch {
      // ignore
    }
  }, [customer, shippingAddress, shippingMethod, items, orderNotes]);

  // Direct checkout handler (works 100% of the time, impervious to ad-blockers)
  const handleDirectPayPal = async () => {
    onError("");
    setIsRedirecting(true);
    setIsSubmitting(true);
    try {
      const payload = JSON.stringify({
        customer,
        shippingAddress,
        shippingMethod,
        items,
        notes: orderNotes,
      });
      sessionStorage.setItem("pinnacle_pending_checkout", payload);
      localStorage.setItem("pinnacle_pending_checkout", payload);

      const res = await fetch("/api/storefront/paypal/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, shippingMethod, sandboxMode: paypalSandboxMode }),
      });
      const data = await res.json();
      if (!res.ok || !data.approveUrl) {
        throw new Error(data.error || "Failed to initialize PayPal transaction.");
      }
      window.location.href = data.approveUrl;
    } catch (err: any) {
      onError(err.message || "Failed to connect to PayPal. Please try again.");
      setIsRedirecting(false);
      setIsSubmitting(false);
    }
  };

  // Attempt to load PayPal JS SDK for in-context popup buttons
  useEffect(() => {
    let isMounted = true;
    const scriptId = "paypal-js-sdk";

    const renderButtons = () => {
      if (!isMounted || !(window as any).paypal || !paypalContainerRef.current) return;
      paypalContainerRef.current.innerHTML = "";

      try {
        const buttons = (window as any).paypal.Buttons({
          style: {
            layout: "vertical",
            color: "gold",
            shape: "rect",
            label: "paypal",
            height: 48,
          },
          createOrder: async () => {
            onError("");
            try {
              const res = await fetch("/api/storefront/paypal/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ items, shippingMethod, sandboxMode: paypalSandboxMode }),
              });
              const data = await res.json();
              if (!res.ok || !data.id) {
                throw new Error(data.error || "Failed to create PayPal order.");
              }
              return data.id;
            } catch (err: any) {
              onError(err.message || "Could not initiate PayPal in-context checkout.");
              throw err;
            }
          },
          onApprove: async (data: { orderID: string }) => {
            setIsSubmitting(true);
            try {
              const res = await fetch("/api/storefront/paypal/capture-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderID: data.orderID,
                  customer,
                  shippingAddress,
                  shippingMethod,
                  items,
                  notes: orderNotes,
                }),
              });
              const result = await res.json();
              if (res.ok && result.success) {
                onSuccess(result.orderId);
              } else {
                onError(result.error || "Failed to capture PayPal transaction.");
                setIsSubmitting(false);
              }
            } catch (err: any) {
              onError(err.message || "Network error while completing PayPal order.");
              setIsSubmitting(false);
            }
          },
          onCancel: () => {
            onError("PayPal in-context window was closed without completing the payment.");
          },
          onError: (err: any) => {
            console.error("[PayPal Checkout Error]", err);
            onError("PayPal encountered an error. If using Sandbox, please ensure you are logged in with a Personal Buyer account (not your Business Merchant account).");
          },
        });

        if (buttons.isEligible()) {
          const promise = buttons.render(paypalContainerRef.current);
          if (promise && typeof promise.catch === "function") {
            promise.catch((err: any) => {
              console.warn("[PayPal Buttons render rejection]:", err);
              if (isMounted) setSdkStatus("failed");
            });
          }
        } else {
          if (isMounted) setSdkStatus("failed");
        }
      } catch (err) {
        console.error("[PayPal Render Error]", err);
        if (isMounted) setSdkStatus("failed");
      }
    };

    if ((window as any).paypal) {
      setSdkStatus("ready");
      renderButtons();
      return () => {
        isMounted = false;
        if (paypalContainerRef.current) paypalContainerRef.current.innerHTML = "";
      };
    }

    const existingScript = document.getElementById(scriptId);
    if (existingScript) {
      existingScript.remove();
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(paypalClientId.trim())}&currency=USD&intent=capture`;
    script.async = true;
    script.onload = () => {
      if (isMounted) {
        setSdkStatus("ready");
        renderButtons();
      }
    };
    script.onerror = (err) => {
      console.warn("[PayPal JS SDK load error]:", err);
      if (isMounted) {
        setSdkStatus("failed");
      }
    };
    document.body.appendChild(script);

    return () => {
      isMounted = false;
      if (paypalContainerRef.current) paypalContainerRef.current.innerHTML = "";
    };
  }, [paypalClientId, items, shippingMethod, customer, shippingAddress, orderNotes, paypalSandboxMode]);

  return (
    <div className="space-y-6">
      {/* Sandbox Test Mode Notice with Merchant Account Warning */}
      {paypalSandboxMode && (
        <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-sm text-amber-950">
            <span>🟡</span>
            <span>PayPal Sandbox Active (In-Context Modal Checkout)</span>
          </div>
          <p className="text-amber-800 leading-relaxed">
            Transactions run in PayPal's simulation sandbox. Clicking PayPal will open a secure In-Context modal window right over this page.
          </p>
          <div className="p-3 bg-white/90 border border-amber-200 rounded-lg text-slate-700 space-y-1.5 shadow-2xs">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 text-[11px] uppercase tracking-wider">
              <span className="text-amber-600">ℹ️</span>
              <span>Sandbox Testing: Use a Buyer / Personal Test Account</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              If PayPal displays: <em className="text-amber-900 font-semibold">"You are logging in with the merchant account for this transaction"</em>, click <em>"Account Logout"</em> on PayPal's window and log in with a Sandbox <strong>Personal / Buyer</strong> account.
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              In PayPal Sandbox, the Merchant account cannot purchase from itself. Use Personal Buyer test credentials from PayPal Developer Dashboard &gt; <strong>Testing Tools &gt; Sandbox Accounts</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Primary In-Context PayPal Checkout Buttons */}
      <div className="space-y-3">
        {sdkStatus === "loading" && (
          <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <svg className="animate-spin h-6 w-6 text-sky-600 mx-auto" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-xs font-semibold text-slate-700">Connecting to PayPal In-Context Checkout...</p>
          </div>
        )}

        {/* The official PayPal in-context smart button container */}
        <div ref={paypalContainerRef} className={sdkStatus === "ready" ? "min-h-[100px]" : "hidden"} />

        {/* Direct Button if In-Context script is blocked or fails */}
        {sdkStatus === "failed" && (
          <div className="space-y-2">
            <button
              type="button"
              disabled={isSubmitting || isRedirecting}
              onClick={handleDirectPayPal}
              className="btn-tactile w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-xl font-bold text-base text-[#003087] bg-[#FFC439] hover:bg-[#F2BA36] shadow-sm disabled:opacity-60 cursor-pointer border border-[#E0AC30]"
            >
              {isRedirecting ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-[#003087]" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Redirecting to PayPal Secure Checkout...</span>
                </>
              ) : (
                <>
                  <img src="/paypal.png" alt="PayPal" className="h-5 object-contain" />
                  <span>Pay with PayPal • {formatUSD(total)}</span>
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500">
              In-context window was blocked. You will be redirected to PayPal's full checkout page to complete payment.
            </p>
          </div>
        )}

        {/* Optional Full-page redirect toggle */}
        {sdkStatus === "ready" && (
          <div className="pt-2 text-center">
            <button
              type="button"
              disabled={isSubmitting || isRedirecting}
              onClick={handleDirectPayPal}
              className="text-xs text-slate-500 hover:text-slate-800 underline transition cursor-pointer"
            >
              {isRedirecting ? "Connecting to PayPal..." : "Prefer full-page redirect checkout instead? Click here to pay on PayPal.com"}
            </button>
          </div>
        )}
      </div>

      <div className="pt-2 flex justify-between items-center border-t border-slate-100">
        <Button type="button" variant="outline" size="md" onClick={onBack} disabled={isSubmitting || isRedirecting}>
          ← Back to Payment
        </Button>
      </div>
    </div>
  );
}

export function CheckoutClient({
  sessionUser,
  stripePublishableKey,
  stripeTestMode = true,
  paypalEnabled = false,
  paypalClientId,
  paypalSandboxMode = true,
  savedAddresses = [],
  freightMethods = [],
}: {
  sessionUser: any;
  stripePublishableKey?: string;
  stripeTestMode?: boolean;
  paypalEnabled?: boolean;
  paypalClientId?: string;
  paypalSandboxMode?: boolean;
  savedAddresses?: any[];
  freightMethods?: any[];
}) {
  const router = useRouter();
  const { items, subtotal, totalItems, clearCart, isHydrated } = useCart();
  const { ecommerceMode } = useSettings();

  const stripePromise = React.useMemo(() => stripePublishableKey ? loadStripe(stripePublishableKey.trim()) : null, [stripePublishableKey]);
  const [clientSecret, setClientSecret] = useState("");

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const allowCredit = sessionUser?.allowCredit ?? false;
  const allowPickup = sessionUser?.allowPickup ?? false;

  const effectiveFreightMethods = React.useMemo(() => {
    const base =
      freightMethods && freightMethods.length > 0
        ? [...freightMethods]
        : [
            {
              id: "STANDARD_GROUND",
              name: "Standard Commercial Ground",
              description: "Regional ground parcel & carton delivery (2-5 business days)",
              cost: 1500,
            },
            {
              id: "EXPEDITED",
              name: "Expedited Commercial Priority",
              description: "Priority warehouse dispatch (1-2 business days)",
              cost: 4500,
            },
            {
              id: "FREIGHT_LTL",
              name: "Commercial LTL Pallet Freight",
              description: "Scheduled dock-to-dock pallet carrier delivery",
              cost: 6500,
            },
          ];

    if (allowPickup && !base.some((m: any) => m.id === "PICKUP")) {
      base.unshift({
        id: "PICKUP",
        name: "Warehouse Dock Will-Call Pickup",
        description: "Authorized customer dock pickup at our distribution facility",
        cost: 0,
      });
    }
    return base;
  }, [freightMethods, allowPickup]);

  const defaultAddress = savedAddresses.find((a: any) => a.isDefault) || savedAddresses[0];

  const [customer, setCustomer] = useState({
    fullName: defaultAddress?.fullName || sessionUser?.name || "",
    email: sessionUser?.email || "",
    phone: defaultAddress?.phone || "",
    company: defaultAddress?.company || "",
  });

  const [shippingAddress, setShippingAddress] = useState({
    addressLine1: defaultAddress?.addressLine1 || "",
    addressLine2: defaultAddress?.addressLine2 || "",
    city: defaultAddress?.city || "",
    state: defaultAddress?.state || "TX",
    postalCode: defaultAddress?.postalCode || "",
  });

  const [shippingMethod, setShippingMethod] = useState<string>(
    effectiveFreightMethods[0]?.id || "STANDARD_GROUND"
  );
  const [paymentMethod, setPaymentMethod] = useState<"STRIPE" | "PAYPAL" | "PO_NET30">(() => {
    if (stripePublishableKey) return "STRIPE";
    if (paypalEnabled && paypalClientId) return "PAYPAL";
    if (allowCredit) return "PO_NET30";
    return "STRIPE";
  });

  const [orderNotes, setOrderNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedFreight = effectiveFreightMethods.find((m: any) => m.id === shippingMethod);
  const shippingCost = isHydrated && ecommerceMode ? (selectedFreight ? selectedFreight.cost : 0) : (selectedFreight ? selectedFreight.cost : 0);
  const tax = ecommerceMode ? Math.round(subtotal * 0.0825) : 0;
  const total = subtotal + (ecommerceMode ? shippingCost : 0) + tax;

  const validateStep1 = () => {
    if (!customer.fullName.trim()) return "Full name is required.";
    if (!customer.email.trim() || !customer.email.includes("@")) return "A valid email is required.";
    if (!shippingAddress.addressLine1.trim()) return "Shipping address line 1 is required.";
    if (!shippingAddress.city.trim()) return "City is required.";
    if (!shippingAddress.state.trim()) return "State is required.";
    const zip = shippingAddress.postalCode.trim();
    if (!US_ZIP_REGEX.test(zip)) {
      return "Please provide a valid 5-digit US postal ZIP code (e.g. 75201 or 75201-1234).";
    }
    return null;
  };

  const validateStep2 = () => {
    if (!shippingMethod) return "Please select a freight method.";
    return null;
  };

  const handleZipCodeBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const zip = e.target.value.trim();
    if (US_ZIP_REGEX.test(zip)) {
      try {
        const res = await fetch(`https://api.zippopotam.us/us/${zip.split('-')[0]}`);
        if (res.ok) {
          const data = await res.json();
          const place = data.places[0];
          setShippingAddress(prev => ({
            ...prev,
            city: place["place name"],
            state: place["state abbreviation"]
          }));
        }
      } catch (err) {
        console.error("Zip code lookup failed", err);
      }
    }
  };

  const handleAddressSelect = (addr: any) => {
    setCustomer(prev => ({
      ...prev,
      fullName: addr.fullName,
      phone: addr.phone || "",
      company: addr.company || "",
    }));
    setShippingAddress({
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 || "",
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
    });
  };

  const handleNextStep = async () => {
    setErrorMessage("");
    if (step === 1) {
      const error = validateStep1();
      if (error) {
        setErrorMessage(error);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!ecommerceMode) {
        // Bypass Step 3 (Payment) completely for Catalog/Quote Mode
        setStep(4);
      } else {
        setStep(3);
      }
    } else if (step === 3) {
      if (paymentMethod === "STRIPE") {
        if (!stripePromise) {
          setErrorMessage("Stripe is not configured by the administrator.");
          return;
        }
        setIsSubmitting(true);
        try {
          const res = await fetch("/api/storefront/create-payment-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items, shippingMethod })
          });
          const data = await res.json();
          if (data.clientSecret) {
            setClientSecret(data.clientSecret);
            setStep(4);
          } else {
            setErrorMessage(data.error || "Failed to initialize Stripe checkout");
          }
        } catch (e) {
          setErrorMessage("Network error initializing Stripe");
        } finally {
          setIsSubmitting(false);
        }
      } else if (paymentMethod === "PAYPAL") {
        if (!paypalClientId) {
          setErrorMessage("PayPal is not configured by the administrator.");
          return;
        }
        setStep(4);
      } else {
        setStep(4);
      }
    }
  };

  const handleFinalSubmit = async (paymentIntentId?: string) => {
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const isQuote = !ecommerceMode;
      const finalPaymentMethod = isQuote ? "QUOTE" : paymentMethod;
      const finalPaymentDetails = isQuote
        ? { type: "QUOTE" }
        : paymentIntentId
        ? { paymentIntentId }
        : { poNumber: "NET30-PENDING" };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          shippingAddress,
          shippingMethod,
          paymentMethod: finalPaymentMethod,
          paymentDetails: finalPaymentDetails,
          items,
          notes: orderNotes,
          includeTax: !isQuote,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        clearCart();
        router.push(`/checkout/success?orderId=${data.orderId}`);
      } else {
        setErrorMessage(data.error || "Failed to process order. Please verify your details.");
      }
    } catch (err) {
      setErrorMessage("Network error occurred during order submission.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isHydrated && items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 shadow-xs">
        <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-900">Your Cart Is Empty</h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Add commercial packaging or janitorial supplies to your cart before proceeding to checkout.
        </p>
        <div className="pt-2">
          <Button type="button" variant="primary" size="md" onClick={() => router.push("/products")}>
            Browse Products Catalog →
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          {ecommerceMode ? (
            <div className="grid grid-cols-4 text-center text-xs font-bold">
              <div className={`pb-2 border-b-2 ${step >= 1 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>1. Address</div>
              <div className={`pb-2 border-b-2 ${step >= 2 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>2. Freight</div>
              <div className={`pb-2 border-b-2 ${step >= 3 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>3. Payment</div>
              <div className={`pb-2 border-b-2 ${step >= 4 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>4. Review</div>
            </div>
          ) : (
            <div className="grid grid-cols-3 text-center text-xs font-bold">
              <div className={`pb-2 border-b-2 ${step >= 1 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>1. Address & Contact</div>
              <div className={`pb-2 border-b-2 ${step >= 2 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>2. Freight Preference</div>
              <div className={`pb-2 border-b-2 ${step >= 4 ? "border-sky-600 text-sky-600" : "border-slate-200 text-slate-400"}`}>3. Review Quote</div>
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
            <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {step === 1 && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-lg font-bold text-slate-900">Step 1: Shipping Information</h2>
              </div>
              
              {savedAddresses && savedAddresses.length > 0 && (
                <div className="mb-6 p-4 rounded-xl border border-sky-100 bg-sky-50">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Use a Saved Address</label>
                  <select 
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                    onChange={(e) => {
                      const addr = savedAddresses.find((a: any) => a.id === e.target.value);
                      if (addr) handleAddressSelect(addr);
                    }}
                    defaultValue={defaultAddress?.id || ""}
                  >
                    <option value="" disabled>Select an address...</option>
                    {savedAddresses.map((a: any) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName} - {a.addressLine1}, {a.city}, {a.state} {a.postalCode}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Full Name" required name="fullName" value={customer.fullName} onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })} />
                  <Input label="Email Address" type="email" required name="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Phone Number" required name="phone" placeholder="(555) 555-5555" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
                  <Input label="Company Name (Optional)" name="company" placeholder="Pinnacle Logistics" value={customer.company} onChange={(e) => setCustomer({ ...customer, company: e.target.value })} />
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <Input label="Address Line 1" required name="addressLine1" placeholder="123 Industrial Way" value={shippingAddress.addressLine1} onChange={(e) => setShippingAddress({ ...shippingAddress, addressLine1: e.target.value })} />
                </div>
                <Input label="Address Line 2 (Optional)" name="addressLine2" placeholder="Suite 100, Loading Dock B" value={shippingAddress.addressLine2} onChange={(e) => setShippingAddress({ ...shippingAddress, addressLine2: e.target.value })} />
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input label="City" required name="city" value={shippingAddress.city} onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })} />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">State</label>
                    <select required className="w-full p-3 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500" value={shippingAddress.state} onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}>
                      <option value="">Select State</option>
                      {[
                        ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"],
                        ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"],
                        ["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"],
                        ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"],
                        ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"],
                        ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
                        ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"],
                        ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"],
                        ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"],
                        ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"],
                        ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"],
                        ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"],
                        ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
                      ].map(([abbr, label]) => (
                        <option key={abbr} value={abbr}>
                          {label} ({abbr})
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input label="ZIP Code" required name="postalCode" placeholder="75201" value={shippingAddress.postalCode} onChange={(e) => setShippingAddress({ ...shippingAddress, postalCode: e.target.value })} onBlur={handleZipCodeBlur} />
              </div>
            </div>
              <div className="pt-4 flex justify-end">
                <Button type="button" variant="primary" size="lg" onClick={handleNextStep}>Continue to Shipping Method →</Button>
              </div>
            </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Step 2: Select Freight Shipping Method</h2>
            </div>
              <div className="space-y-3">
                {effectiveFreightMethods.map((method: any) => (
                  <label key={method.id} className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-[border-color,box-shadow,background-color] ${shippingMethod === method.id ? "border-sky-600 bg-sky-50/50 ring-2 ring-sky-200" : "border-slate-200 hover:border-slate-300"}`}>
                    <div className="flex items-center gap-4">
                      <input type="radio" name="shipping" value={method.id} checked={shippingMethod === method.id} onChange={() => setShippingMethod(method.id)} className="text-sky-600 focus:ring-sky-500" />
                      <div>
                        <strong className="text-sm font-bold text-slate-900 block">{method.name}</strong>
                        {method.description && <span className="text-xs text-slate-500">{method.description}</span>}
                      </div>
                    </div>
                    {ecommerceMode ? (
                      <span className="text-sm font-bold text-slate-900">{formatUSD(method.cost)}</span>
                    ) : (
                      <span className="text-xs font-bold text-slate-500 uppercase bg-slate-100 px-2 py-1 rounded">Included in Quote</span>
                    )}
                  </label>
                ))}
              </div>
            <div className="pt-4 flex justify-between">
              <Button type="button" variant="outline" size="md" onClick={() => setStep(1)}>&larr; Back to Address</Button>
              <Button type="button" variant="primary" size="lg" onClick={handleNextStep}>
                {ecommerceMode ? "Continue →" : "Continue to Quote Review →"}
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Step 3: Secure Payment</h2>
            </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <button type="button" onClick={() => setPaymentMethod("STRIPE")} className={`flex-1 p-4 rounded-xl border text-left transition-[border-color,box-shadow,background-color] ${paymentMethod === "STRIPE" ? "border-sky-600 bg-sky-50/50 ring-2 ring-sky-200" : "border-slate-200 hover:border-slate-300"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <strong className="text-sm font-bold text-slate-900 block">Credit Card</strong>
                    <img src="/stripe.png" alt="Stripe" className="h-6 object-contain" />
                  </div>
                  <span className="text-[11px] text-slate-500 block">
                    {stripeTestMode ? "Sandbox Test Mode • Cards" : "Secure, encrypted card processing"}
                  </span>
                </button>
                {paypalEnabled && paypalClientId ? (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("PAYPAL")}
                    className={`flex-1 p-4 rounded-xl border text-left transition-[border-color,box-shadow,background-color] ${
                      paymentMethod === "PAYPAL"
                        ? "border-sky-600 bg-sky-50/50 ring-2 ring-sky-200"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <strong className="text-sm font-bold text-slate-900 block">PayPal</strong>
                      <img src="/paypal.png" alt="PayPal" className="h-5 object-contain" />
                    </div>
                    <span className="text-[11px] text-slate-500 block">
                      {paypalSandboxMode ? "Sandbox Test Mode • PayPal, Cards" : "PayPal, Pay Later & Cards"}
                    </span>
                  </button>
                ) : (
                  <button type="button" disabled className="flex-1 p-4 rounded-xl border border-slate-100 bg-slate-50 text-left opacity-60 cursor-not-allowed">
                    <div className="flex items-center justify-between mb-2">
                      <strong className="text-sm font-bold text-slate-400 block">PayPal</strong>
                      <img src="/paypal.png" alt="PayPal" className="h-5 object-contain grayscale opacity-60" />
                    </div>
                    <span className="text-[11px] text-slate-400 block">Disabled</span>
                  </button>
                )}
                {allowCredit && (
                  <button type="button" onClick={() => setPaymentMethod("PO_NET30")} className={`flex-1 p-4 rounded-xl border text-left transition-[border-color,box-shadow,background-color] ${paymentMethod === "PO_NET30" ? "border-sky-600 bg-sky-50/50 ring-2 ring-sky-200" : "border-slate-200 hover:border-slate-300"}`}>
                    <div className="flex items-center justify-between mb-2">
                      <strong className="text-sm font-bold text-slate-900 block">Commercial Net 30</strong>
                      <svg className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <span className="text-[11px] text-slate-500 block">Invoice payable in 30 days</span>
                  </button>
                )}
              </div>

            {paymentMethod === "STRIPE" ? (
              <div className="space-y-4 p-6 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${
                  stripeTestMode ? "bg-amber-100 border border-amber-200 text-amber-900" : "bg-emerald-100 border border-emerald-200 text-emerald-900"
                }`}>
                  {stripeTestMode ? "🟡 Stripe Test Mode Active (Sandbox)" : "🟢 Stripe Live Processing Active"}
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-2">Stripe Processing Ready</p>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Click "Review Order Details" to enter your payment information securely on the next step.
                </p>
              </div>
            ) : paymentMethod === "PAYPAL" ? (
              <div className="space-y-4 p-6 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 border border-amber-200 rounded-full text-xs font-bold text-amber-900">
                  {paypalSandboxMode ? "🟡 PayPal Sandbox Test Active" : "🟢 PayPal Live Processing Active"}
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-2">PayPal Checkout Ready</p>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Click "Review Order Details" to complete payment via PayPal on the final review step.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                <p className="font-semibold text-slate-900">Commercial Net 30 Terms Verification</p>
                <p>Your company account will be billed upon freight dispatch.</p>
              </div>
            )}

            <div className="pt-4 flex justify-between">
              <Button type="button" variant="outline" size="md" onClick={() => setStep(2)}>← Back to Freight</Button>
              <Button type="button" variant="primary" size="lg" isLoading={isSubmitting} onClick={handleNextStep}>Review Order Details &rarr;</Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {ecommerceMode ? "Step 4: Final Review & Confirmation" : "Step 3: Review & Submit Quote Request"}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <strong className="text-slate-900 font-bold uppercase tracking-wider block mb-2">Delivery Destination</strong>
                <p className="text-slate-800 font-medium">{customer.fullName}</p>
                {customer.company && <p className="text-slate-600">{customer.company}</p>}
                <p className="text-slate-600">{shippingAddress.addressLine1}</p>
                {shippingAddress.addressLine2 && <p className="text-slate-600">{shippingAddress.addressLine2}</p>}
                <p className="text-slate-600">{shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <strong className="text-slate-900 font-bold uppercase tracking-wider block mb-2">Method & Billing</strong>
                <p className="text-slate-800"><span className="font-medium">Freight:</span> {selectedFreight?.name}</p>
                <p className="text-slate-800 mt-1">
                  <span className="font-medium">{ecommerceMode ? "Payment:" : "Terms:"}</span>{" "}
                  {ecommerceMode ? paymentMethod : "Commercial Wholesale Quote"}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Special Delivery Notes</label>
              <textarea rows={2} value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} className="w-full p-3 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-sky-500" />
            </div>

            {ecommerceMode && paymentMethod === "STRIPE" && clientSecret && stripePromise ? (
              <Elements stripe={stripePromise} options={{ clientSecret }}>
                <StripeReviewForm 
                  total={total}
                  stripeTestMode={stripeTestMode}
                  onBack={() => setStep(3)}
                  onSuccess={(paymentIntentId) => handleFinalSubmit(paymentIntentId)}
                  onError={(msg) => setErrorMessage(msg)}
                  isSubmitting={isSubmitting}
                  setIsSubmitting={setIsSubmitting}
                />
              </Elements>
            ) : ecommerceMode && paymentMethod === "PAYPAL" && paypalClientId ? (
              <PayPalReviewForm
                total={total}
                paypalClientId={paypalClientId}
                paypalSandboxMode={paypalSandboxMode}
                items={items}
                shippingMethod={shippingMethod}
                customer={customer}
                shippingAddress={shippingAddress}
                orderNotes={orderNotes}
                onBack={() => setStep(3)}
                onSuccess={(orderId) => {
                  clearCart();
                  router.push(`/checkout/success?orderId=${orderId}`);
                }}
                onError={(msg) => setErrorMessage(msg)}
                isSubmitting={isSubmitting}
                setIsSubmitting={setIsSubmitting}
              />
            ) : (
              <div className="pt-4 flex justify-between items-center">
                <Button type="button" variant="outline" size="md" onClick={() => setStep(ecommerceMode ? 3 : 2)}>
                  {ecommerceMode ? "← Back to Payment" : "← Back to Freight"}
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  size="lg"
                  isLoading={isSubmitting}
                  onClick={() => handleFinalSubmit()}
                >
                  {ecommerceMode ? `Place Commercial Order (${formatUSD(total)})` : "Submit Quote Request"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="lg:col-span-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4 sticky top-24">
          <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">
            {ecommerceMode ? `Order Review (${totalItems} items)` : `Quote Review (${totalItems} items)`}
          </h3>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.variantId ? `${item.productId}::${item.variantId}` : item.productId} className="py-3 flex justify-between text-xs gap-3">
                <div className="min-w-0">
                  <strong className="text-slate-900 block truncate">{item.name}</strong>
                  {item.variantLabel && (
                    <span className="text-[11px] font-semibold text-sky-700 block truncate">
                      {item.variantLabel}
                    </span>
                  )}
                  <span className="text-slate-400">
                    Qty: {item.quantity}{ecommerceMode ? ` × ${formatUSD(item.price)}` : ""}
                  </span>
                </div>
                {ecommerceMode && (
                  <span className="font-bold text-slate-900 shrink-0">{formatUSD(item.price * item.quantity)}</span>
                )}
              </div>
            ))}
          </div>
          {ecommerceMode ? (
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600"><span>Items Subtotal:</span><span className="font-semibold text-slate-900">{formatUSD(subtotal)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Freight Shipping:</span><span className="font-semibold text-slate-900">{formatUSD(shippingCost)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Estimated Tax:</span><span className="font-semibold text-slate-900">{formatUSD(tax)}</span></div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-extrabold text-slate-900"><span>Total:</span><span className="text-xl text-slate-900">{formatUSD(total)}</span></div>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Total Items in Quote:</span>
                <span className="font-semibold text-slate-900">{totalItems} units</span>
              </div>
              <div className="p-3 bg-sky-50 border border-sky-100 rounded-lg text-xs text-slate-600 space-y-1 mt-2">
                <p className="font-bold text-slate-900">No Payment Due Today</p>
                <p className="text-slate-500 leading-relaxed">
                  Our commercial sales team will review your quantities and contact you with a formal quote including freight and volume discounts.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
