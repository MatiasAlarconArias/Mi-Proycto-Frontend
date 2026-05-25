import { ClipboardEvent, FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./FormLogin.css";
import Logo from "../../img/logo.webp";

const CODE_LENGTH = 6;

function getToken() {
  return localStorage.getItem("token") ?? sessionStorage.getItem("token") ?? "";
}

export default function ResetPasswordCode() {
  const navigate = useNavigate();
  const location = useLocation();
  const isPasswordChange = location.pathname === "/cambiar-contrasenha/codigo";
  const [email, setEmail] = useState("");
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const autoRequestDone = useRef(false);

  const codeValue = code.join("");

  function focusInput(index: number) {
    inputRefs.current[index]?.focus();
  }

  function updateDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);

    setCode((currentCode) => {
      const nextCode = [...currentCode];
      nextCode[index] = digit;
      return nextCode;
    });

    setError("");
    setNotice("");

    if (digit && index < CODE_LENGTH - 1) {
      focusInput(index + 1);
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !code[index] && index > 0) {
      focusInput(index - 1);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pastedCode = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);

    if (!pastedCode) return;

    const nextCode = Array(CODE_LENGTH).fill("");
    pastedCode.split("").forEach((digit, index) => {
      nextCode[index] = digit;
    });

    setCode(nextCode);
    setError("");
    setNotice("");
    focusInput(Math.min(pastedCode.length, CODE_LENGTH) - 1);
  }

  const requestCode = useCallback(async () => {
    setError("");
    setNotice("");

    if (!isPasswordChange && !email.trim()) {
      setError("Ingresa tu correo.");
      return;
    }

    setLoading(true);
    try {
      const res = isPasswordChange
        ? await fetch(`${import.meta.env.VITE_API_URL}/api/auth/request-password-change-code`, {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
        })
        : await fetch(`${import.meta.env.VITE_API_URL}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "No se pudo enviar el codigo.");
        return;
      }

      setCodeSent(true);
      setNotice(data.data?.message || (isPasswordChange
        ? "Codigo enviado a tu correo."
        : "Si el correo existe, enviaremos un codigo."));
    } catch {
      setError("No se pudo conectar al servidor.");
    } finally {
      setLoading(false);
    }
  }, [email, isPasswordChange]);

  useEffect(() => {
    if (isPasswordChange && !codeSent && !loading && !autoRequestDone.current) {
      autoRequestDone.current = true;
      void requestCode();
    }
  }, [codeSent, isPasswordChange, loading, requestCode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!codeSent) {
      await requestCode();
      return;
    }

    if (codeValue.length !== CODE_LENGTH) {
      setError("Ingresa el codigo de 6 digitos.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/verify-password-code`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(isPasswordChange ? { Authorization: `Bearer ${getToken()}` } : {}),
        },
        body: JSON.stringify(isPasswordChange
          ? {
            code: codeValue,
            purpose: "password_change",
          }
          : {
            email: email.trim(),
            code: codeValue,
            purpose: "password_reset",
          }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Codigo invalido o expirado.");
        return;
      }

      const resetToken = data.data?.resetToken;
      if (!resetToken) {
        setError("No se pudo generar el token de cambio.");
        return;
      }

      navigate(`/cambiar-contrasenha?token=${encodeURIComponent(resetToken)}`);
    } catch {
      setError("No se pudo conectar al servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-root">
      <form className="login-card reset-code-card" onSubmit={handleSubmit}>
        <div className="logo-row">
          <img src={Logo} alt="SelfHR" className="login-logo" />
          <div className="logo-divider" />
          <span className="logo-label">Portal RRHH</span>
        </div>

        <h1>{codeSent ? "Ingresa el codigo" : isPasswordChange ? "Cambiar contrasena" : "Recupera tu contrasena"}</h1>
        <p className="login-subtitle">
          {codeSent
            ? "Escribe el codigo de 6 digitos que enviamos a tu correo."
            : isPasswordChange
              ? "Te enviaremos un codigo de verificacion para confirmar el cambio."
            : "Ingresa tu correo y te enviaremos un codigo de verificacion."}
        </p>

        {!isPasswordChange && (
          <div className="login-fields">
            <div className="login-field">
              <label htmlFor="recovery-email">Correo</label>
              <input
                id="recovery-email"
                type="email"
                placeholder="nombre@empresa.cl"
                value={email}
                disabled={loading || codeSent}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setNotice("");
                }}
              />
            </div>
          </div>
        )}

        {codeSent && (
          <div className="reset-code-group" aria-label="Codigo de recuperacion">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                className="reset-code-input"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={digit}
                aria-label={`Digito ${index + 1}`}
                onChange={(event) => updateDigit(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onPaste={handlePaste}
              />
            ))}
          </div>
        )}

        {error && <p className="login-error">{error}</p>}
        {notice && <p className="login-success">{notice}</p>}

        <button className="btn-login" type="submit" disabled={loading}>
          {loading ? "Procesando..." : codeSent ? "Continuar" : "Enviar codigo"}
        </button>

        <div className="reset-code-actions">
          {codeSent && (
            <button className="link-button" type="button" onClick={requestCode} disabled={loading}>
              Reenviar codigo
            </button>
          )}
          <Link to={isPasswordChange ? "/dashboard/mi-perfil" : "/"} className="forgot-link">
            {isPasswordChange ? "Volver al dashboard" : "Volver al inicio"}
          </Link>
        </div>
      </form>
    </div>
  );
}
