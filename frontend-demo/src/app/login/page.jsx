// "use client";

// import { useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import Image from "next/image";
// import {
//   Eye,
//   EyeOff,
//   LockKeyhole,
//   UserRound,
//   ShieldCheck,
//   ArrowRight,
// } from "lucide-react";
// import { useAuth } from "@/context/AuthContext";

// export default function LoginPage() {
//   const router = useRouter();
//   const { login, user, loading } = useAuth();

//   const [username, setUsername] = useState("");
//   const [password, setPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);
//   const [error, setError] = useState("");
//   const [submitting, setSubmitting] = useState(false);

//   useEffect(() => {
//     if (!loading && user) router.replace("/dashboard");
//   }, [loading, user, router]);

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     setError("");
//     setSubmitting(true);

//     try {
//       await login(username.trim().toLowerCase(), password);
//       router.replace("/dashboard");
//     } catch (err) {
//       setError(err.message || "Unable to sign in. Please try again.");
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   if (loading || user) {
//     return (
//       <main className="login-loading">
//         <div className="login-loader" />
//         <p>{loading ? "Restoring your session..." : "Opening your workspace..."}</p>
//       </main>
//     );
//   }

//   return (
//     <main className="premium-login">
//       <div className="login-shell">
//     <section className="login-visual" aria-label="Woyinetibeb Pharmacy">
//   <div className="login-visual-shade" />

//   <div className="visual-brand-content">
//     <span className="visual-eyebrow">YOUR HEALTH, OUR PURPOSE</span>

//     <h1>
//       Woyinetibeb
//       <span>Pharmacy</span>
//     </h1>

//     <div className="visual-brand-line" />

//     <h2>Wellness. Care. Knowledge.</h2>

//     <p>
//       Your trusted partner in better health and a healthier tomorrow.
//     </p>
//   </div>
// </section>

//         <section className="login-panel">
//           <div className="login-panel-top">
//             <span className="panel-indicator" />
//             <span>STAFF PORTAL</span>
//           </div>

//           <div className="panel-heading">
//             <div className="login-logo-wrap">
//               <Image
//                 src="/images/logo.jpg"
//                 alt="Woyinetibeb Pharmacy logo"
//                 width={100}
//                 height={100}
//                 priority
//                 className="login-logo-image"
//               />
//             </div>

//             <span className="panel-eyebrow">WELCOME BACK</span>
//             <h2>Sign in to your account</h2>
//             <p>Enter your credentials to access your pharmacy workspace.</p>
//           </div>

//           <form onSubmit={handleSubmit} className="premium-form">
//             <label className="premium-label">
//               Username
//               <div className="premium-input">
//                 <UserRound size={19} />
//                 <input
//                   value={username}
//                   onChange={(event) => setUsername(event.target.value)}
//                   placeholder="Enter your username"
//                   autoComplete="username"
//                   required
//                 />
//               </div>
//             </label>

//             <label className="premium-label">
//               Password
//               <div className="premium-input">
//                 <LockKeyhole size={19} />
//                 <input
//                   type={showPassword ? "text" : "password"}
//                   value={password}
//                   onChange={(event) => setPassword(event.target.value)}
//                   placeholder="Enter your password"
//                   autoComplete="current-password"
//                   required
//                 />
//                 <button
//                   type="button"
//                   className="password-toggle"
//                   onClick={() => setShowPassword((current) => !current)}
//                   aria-label={showPassword ? "Hide password" : "Show password"}
//                 >
//                   {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
//                 </button>
//               </div>
//             </label>

//             {error && <div className="premium-error">{error}</div>}

//             <button
//               type="submit"
//               className="premium-submit"
//               disabled={submitting}
//             >
//               <span>{submitting ? "Signing in..." : "Sign in securely"}</span>
//               {!submitting && <ArrowRight size={19} />}
//             </button>
//           </form>

         

//           <div className="panel-footer">
//             © {new Date().getFullYear()} Woyinetibeb Pharmacy
//           </div>
//         </section>
//       </div>
//     </main>
//   );
// }

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, loading } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      await login(username.trim().toLowerCase(), password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || user) {
    return (
      <main className="login-loading">
        <div className="login-loader" />
        <p>
          {loading
            ? "Restoring your session..."
            : "Opening your workspace..."}
        </p>
      </main>
    );
  }

  return (
    <main className="premium-login">
      <div className="login-shell">

        {/* LEFT SIDE - PHARMACY BRANDING */}
        <section
          className="login-visual"
          aria-label="Woyinetibeb Pharmacy"
        >
          <div className="login-visual-shade" />

          <div className="visual-brand-content">
            <span className="visual-eyebrow">
              YOUR HEALTH, OUR PURPOSE
            </span>

            <h1>
              Woyinetibeb
              <span>Pharmacy</span>
            </h1>

            <div className="visual-brand-line" />

            <h2>Wellness. Care. Knowledge.</h2>

            <p>
              Your trusted partner in better health and a healthier
              tomorrow.
            </p>
          </div>
        </section>

        {/* RIGHT SIDE - LOGIN FORM */}
        <section className="login-panel">

          <div className="login-panel-top">
            <span className="panel-indicator" />
            <span>STAFF PORTAL</span>
          </div>

          <div className="panel-heading">

            <div className="login-logo-wrap">
              <Image
                src="/images/logo.jpg"
                alt="Woyinetibeb Pharmacy logo"
                width={100}
                height={100}
                priority
                className="login-logo-image"
              />
            </div>

            <span className="panel-eyebrow">
              WELCOME BACK
            </span>

            <h2>Sign in to your account</h2>

            <p>
              Enter your credentials to access your pharmacy workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="premium-form">

            {/* USERNAME */}
            <label className="premium-label">
              Username

              <div className="premium-input">
                <UserRound size={19} />

                <input
                  type="text"
                  value={username}
                  onChange={(event) =>
                    setUsername(event.target.value)
                  }
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                />
              </div>
            </label>

            {/* PASSWORD */}
            <label className="premium-label">
              Password

              <div className="premium-input">
                <LockKeyhole size={19} />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword((current) => !current)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </label>

            {/* ERROR MESSAGE */}
            {error && (
              <div className="premium-error" role="alert">
                {error}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              className="premium-submit"
              disabled={submitting}
            >
              <span>
                {submitting ? "Signing in..." : "Sign in securely"}
              </span>

              {!submitting && <ArrowRight size={19} />}
            </button>

          </form>

          <div className="panel-footer">
            © {new Date().getFullYear()} Woyinetibeb Pharmacy
          </div>

        </section>
      </div>
    </main>
  );
}
