
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabaseClient";
import { isAdministrator } from "../lib/admin-role";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(loginError.message);
        return;
      }

      if (!isAdministrator(data.user?.id)) {
        await supabase.auth.signOut();
        setError("This account is not authorized for administration.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%",
    height: "52px",
    padding: "0 15px",
    border: "2px solid #a7b8af",
    borderRadius: "10px",
    backgroundColor: "#ffffff",
    color: "#183b2c",
    fontSize: "15px",
    fontFamily: "inherit",
    outline: "none",
    boxSizing: "border-box" as const,
    transition: "border-color 0.2s, box-shadow 0.2s",
  };

  return (
    <main className="rani-login-page">
      <style>{`
        .rani-login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: linear-gradient(
            135deg,
            #edf4ed 0%,
            #f7f8f3 55%,
            #e1eee5 100%
          );
          font-family: Arial, Helvetica, sans-serif;
          box-sizing: border-box;
        }

        .rani-login-page * {
          box-sizing: border-box;
        }

        .rani-login-card {
          width: 100%;
          max-width: 440px;
          background: #ffffff;
          border: 1px solid #dce7de;
          border-radius: 20px;
          padding: 38px 32px;
          box-shadow: 0 15px 45px rgba(20, 70, 42, 0.12);
        }

        .rani-brand {
          text-align: center;
          color: #174c36;
          font-size: 19px;
          font-weight: 800;
          letter-spacing: 1px;
          margin: 0 0 10px;
        }

        .rani-heading {
          text-align: center;
          color: #193e2e;
          font-size: 30px;
          font-weight: 800;
          margin: 0;
        }

        .rani-subtitle {
          text-align: center;
          color: #73847a;
          font-size: 14px;
          margin: 12px 0 30px;
        }

        .rani-field {
          margin-bottom: 22px;
        }

        .rani-label {
          display: block;
          color: #274637;
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 9px;
        }

        .rani-input:focus {
          border-color: #18814c !important;
          box-shadow: 0 0 0 4px rgba(24, 129, 76, 0.12);
        }

        .rani-input::placeholder {
          color: #9aa9a0;
        }

        .rani-password-wrap {
          position: relative;
        }

        .rani-password-input {
          padding-right: 80px !important;
        }

        .rani-show-password {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: transparent;
          border: 0;
          color: #176b43;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          padding: 8px;
        }

        .rani-login-button {
          width: 100%;
          height: 52px;
          background: #174c36;
          color: #ffffff;
          border: none;
          border-radius: 10px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s;
        }

        .rani-login-button:hover {
          background: #216c4a;
        }

        .rani-login-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .rani-error {
          color: #b42318;
          background: #fff0ed;
          border: 1px solid #ffc9c1;
          padding: 12px;
          border-radius: 9px;
          font-size: 13px;
          margin-bottom: 18px;
        }

        .rani-footer {
          margin-top: 26px;
          text-align: center;
          color: #8b9b91;
          font-size: 12px;
        }

        @media (max-width: 480px) {
          .rani-login-card {
            padding: 30px 22px;
          }

          .rani-heading {
            font-size: 26px;
          }
        }
      `}</style>

      <div className="rani-login-card">
        <p className="rani-brand">RANI LOGISTICS</p>

        <h1 className="rani-heading">Admin Login</h1>

        <p className="rani-subtitle">
          Secure access to your management dashboard
        </p>

        <form onSubmit={handleLogin}>
          <div className="rani-field">
            <label className="rani-label" htmlFor="rani-email">
              Email Address
            </label>

            <input
              id="rani-email"
              className="rani-input"
              type="email"
              placeholder="Enter your email address"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
              required
            />
          </div>

          <div className="rani-field">
            <label className="rani-label" htmlFor="rani-password">
              Password
            </label>

            <div className="rani-password-wrap">
              <input
                id="rani-password"
                className="rani-input rani-password-input"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
                required
              />

              <button
                type="button"
                className="rani-show-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <div className="rani-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="rani-login-button"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Login to Dashboard"}
          </button>
        </form>

        <p className="rani-footer">
          RANI Logistics Management System
        </p>
      </div>
    </main>
  );
}
