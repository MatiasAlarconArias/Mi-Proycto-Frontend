import { FormEvent, KeyboardEvent, ClipboardEvent, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./FormLogin.css";
import Logo from "../../img/logo.webp";

const CODE_LENGTH = 6;

export default function ResetPasswordCode() {
  const navigate = useNavigate();
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (codeValue.length !== CODE_LENGTH) {
      setError("Ingresa el codigo de 6 digitos.");
      return;
    }

    navigate("/recuperar-contrasena/nueva");
  }

  function handleResend() {
    setError("");
    setNotice("Si el correo existe, enviaremos un nuevo codigo.");
  }

  return (
    <div className="login-root">
      <form className="login-card reset-code-card" onSubmit={handleSubmit}>
        <div className="logo-row">
          <img src={Logo} alt="SelfHR" className="login-logo" />
          <div className="logo-divider" />
          <span className="logo-label">Portal RRHH</span>
        </div>

        <h1>Ingresa el codigo</h1>
        <p className="login-subtitle">
          Escribe el codigo de 6 digitos que enviamos para cambiar tu contrasena.
        </p>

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

        {error && <p className="login-error">{error}</p>}
        {notice && <p className="login-success">{notice}</p>}

        <button className="btn-login" type="submit">
          Continuar
        </button>

        <div className="reset-code-actions">
          <button className="link-button" type="button" onClick={handleResend}>
            Reenviar codigo
          </button>
          <Link to="/" className="forgot-link">
            Volver al inicio
          </Link>
        </div>
      </form>
    </div>
  );
}
